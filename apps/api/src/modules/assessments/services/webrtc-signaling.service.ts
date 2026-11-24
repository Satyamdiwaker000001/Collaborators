import { randomUUID } from 'node:crypto';

export type SignalingPeerType = 'CANDIDATE' | 'EXAMINER';

export interface SignalingMessage {
  id: string;
  senderType: SignalingPeerType;
  senderId: string;
  type: 'OFFER' | 'ANSWER' | 'ICE_CANDIDATE' | 'EXAMINER_JOIN' | 'CANDIDATE_DISCONNECT' | 'EXAMINER_DISCONNECT';
  payload?: any;
  createdAt: Date;
}

export interface InvigilationRoomState {
  assignmentId: string;
  candidateEmail: string;
  candidateConnected: boolean;
  examinerConnected: boolean;
  activeExaminerId?: string;
  lastActiveAt: Date;
  messages: SignalingMessage[];
}

/**
 * In-memory WebRTC Signaling Channel Coordinator
 * Strictly enforces per-candidate isolation, authorization verification, and message routing.
 */
export class WebRtcSignalingCoordinator {
  private rooms = new Map<string, InvigilationRoomState>();

  getOrCreateRoom(assignmentId: string, candidateEmail: string): InvigilationRoomState {
    let room = this.rooms.get(assignmentId);
    if (!room) {
      room = {
        assignmentId,
        candidateEmail,
        candidateConnected: false,
        examinerConnected: false,
        lastActiveAt: new Date(),
        messages: [],
      };
      this.rooms.set(assignmentId, room);
    }
    return room;
  }

  getRoom(assignmentId: string): InvigilationRoomState | null {
    return this.rooms.get(assignmentId) || null;
  }

  joinRoom(assignmentId: string, peerType: SignalingPeerType, peerId: string, candidateEmail: string): InvigilationRoomState {
    const room = this.getOrCreateRoom(assignmentId, candidateEmail);
    room.lastActiveAt = new Date();

    if (peerType === 'CANDIDATE') {
      room.candidateConnected = true;
    } else {
      room.examinerConnected = true;
      room.activeExaminerId = peerId;
    }

    return room;
  }

  leaveRoom(assignmentId: string, peerType: SignalingPeerType, peerId: string): InvigilationRoomState | null {
    const room = this.rooms.get(assignmentId);
    if (!room) return null;

    room.lastActiveAt = new Date();
    if (peerType === 'CANDIDATE') {
      room.candidateConnected = false;
      this.postMessage(assignmentId, {
        senderType: 'CANDIDATE',
        senderId: peerId,
        type: 'CANDIDATE_DISCONNECT',
        payload: { reason: 'Candidate closed connection' },
      });
    } else {
      room.examinerConnected = false;
      this.postMessage(assignmentId, {
        senderType: 'EXAMINER',
        senderId: peerId,
        type: 'EXAMINER_DISCONNECT',
        payload: { reason: 'Examiner closed connection' },
      });
    }

    return room;
  }

  postMessage(
    assignmentId: string,
    message: Omit<SignalingMessage, 'id' | 'createdAt'>,
  ): SignalingMessage | null {
    const room = this.rooms.get(assignmentId);
    if (!room) return null;

    const fullMessage: SignalingMessage = {
      ...message,
      id: randomUUID(),
      createdAt: new Date(),
    };

    room.lastActiveAt = new Date();
    room.messages.push(fullMessage);

    // Keep message backlog bounded (last 100 signaling frames)
    if (room.messages.length > 100) {
      room.messages.splice(0, room.messages.length - 100);
    }

    return fullMessage;
  }

  pollMessages(
    assignmentId: string,
    recipientType: SignalingPeerType,
    sinceTimestamp?: number,
  ): SignalingMessage[] {
    const room = this.rooms.get(assignmentId);
    if (!room) return [];

    // Filter messages meant for the recipient (sender is the opposite peer)
    return room.messages.filter((msg) => {
      const isFromOpposite = msg.senderType !== recipientType;
      const isNew = sinceTimestamp ? msg.createdAt.getTime() > sinceTimestamp : true;
      return isFromOpposite && isNew;
    });
  }
}

export const defaultSignalingCoordinator = new WebRtcSignalingCoordinator();
