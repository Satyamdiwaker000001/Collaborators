import React, { useEffect, useRef, useState } from 'react';
import { assessmentService } from '@/services/api/assessmentService';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { VideoOff, RefreshCw } from 'lucide-react';

interface RemoteCandidateVideoFeedProps {
  assignmentId: string;
  candidateEmail: string;
  cameraStatus: string;
}

export const RemoteCandidateVideoFeed: React.FC<RemoteCandidateVideoFeedProps> = ({
  assignmentId,
  candidateEmail,
  cameraStatus,
}) => {
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  const [connectionState, setConnectionState] = useState<string>('INIT');
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);

  const examinerPeerId = useRef(`examiner_${Math.random().toString(36).slice(2, 9)}`);

  const startStreaming = async () => {
    setConnectionState('CONNECTING');
    setHasRemoteVideo(false);

    try {
      // 1. Fetch ICE config
      const iceRes = await assessmentService.getIceConfig();
      const iceServers = iceRes.data?.iceServers || [{ urls: ['stun:stun.l.google.com:19302'] }];

      // 2. Initialize Examiner PeerConnection
      const pc = new RTCPeerConnection({ iceServers });
      pcRef.current = pc;

      // 3. Receive Remote Track from candidate
      pc.ontrack = (event) => {
        if (event.streams && event.streams[0]) {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.srcObject = event.streams[0];
            setHasRemoteVideo(true);
            setConnectionState('CONNECTED');
          }
        }
      };

      // 4. Handle ICE candidates generated locally
      pc.onicecandidate = (event) => {
        if (event.candidate) {
          assessmentService.postSignalingMessage(assignmentId, {
            senderType: 'EXAMINER',
            senderId: examinerPeerId.current,
            type: 'ICE_CANDIDATE',
            payload: event.candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        setConnectionState(pc.connectionState);
      };

      // 5. Join signaling room
      await assessmentService.joinSignaling(assignmentId, {
        peerType: 'EXAMINER',
        peerId: examinerPeerId.current,
      });

      // 6. Notify candidate that examiner joined
      await assessmentService.postSignalingMessage(assignmentId, {
        senderType: 'EXAMINER',
        senderId: examinerPeerId.current,
        type: 'EXAMINER_JOIN',
      });

      // 7. Poll for candidate OFFER or ICE candidates
      let lastTimestamp = Date.now() - 30000;
      const pollTimer = setInterval(async () => {
        if (!pcRef.current) {
          clearInterval(pollTimer);
          return;
        }

        try {
          const res = await assessmentService.pollSignalingMessages(assignmentId, {
            recipientType: 'EXAMINER',
            since: lastTimestamp,
          });

          const messages = res.data || [];
          for (const msg of messages) {
            lastTimestamp = Math.max(lastTimestamp, new Date(msg.createdAt).getTime());

            if (msg.type === 'OFFER' && msg.payload) {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.payload));
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);

              await assessmentService.postSignalingMessage(assignmentId, {
                senderType: 'EXAMINER',
                senderId: examinerPeerId.current,
                type: 'ANSWER',
                payload: answer,
              });
            } else if (msg.type === 'ICE_CANDIDATE' && msg.payload) {
              await pc.addIceCandidate(new RTCIceCandidate(msg.payload));
            } else if (msg.type === 'CANDIDATE_DISCONNECT') {
              setHasRemoteVideo(false);
              setConnectionState('CANDIDATE_DISCONNECTED');
            }
          }
        } catch {
          // ignore transient poll error
        }
      }, 2000);
    } catch (err) {
      console.error('WebRTC examiner connection error:', err);
      setConnectionState('FAILED');
    }
  };

  useEffect(() => {
    startStreaming();

    return () => {
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
    };
  }, [assignmentId]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs flex flex-col">
      {/* Video Viewport */}
      <div className="relative w-full h-44 bg-slate-950 flex items-center justify-center">
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${hasRemoteVideo ? 'block' : 'hidden'}`}
        />

        {!hasRemoteVideo && (
          <div className="flex flex-col items-center justify-center text-slate-400 p-4 text-center">
            {connectionState === 'CONNECTING' ? (
              <>
                <RefreshCw className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
                <span className="text-xs font-medium">Negotiating WebRTC stream...</span>
                <span className="text-[10px] text-slate-500 mt-1">Connecting to candidate's browser</span>
              </>
            ) : (
              <>
                <VideoOff className="w-6 h-6 text-slate-500 mb-1" />
                <span className="text-xs text-slate-300 font-medium">Remote Camera Feed Inactive</span>
                <span className="text-[10px] text-slate-500 mt-1">Awaiting candidate live stream</span>
              </>
            )}
          </div>
        )}

        {/* Live overlay tag */}
        {hasRemoteVideo && (
          <div className="absolute top-2 left-2 flex items-center gap-1.5 px-2 py-0.5 rounded bg-emerald-600/90 text-white text-[10px] font-semibold tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>WebRTC Live Video</span>
          </div>
        )}
      </div>

      {/* Meta & Connection Controls */}
      <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
        <div>
          <div className="font-semibold text-slate-900 truncate max-w-[180px]">{candidateEmail}</div>
          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
            <span>Camera:</span>
            <Badge
              variant={
                cameraStatus === 'GRANTED' ? 'success' : cameraStatus === 'DISCONNECTED' ? 'warning' : 'danger'
              }
            >
              {cameraStatus}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={startStreaming}
            title="Reconnect WebRTC stream"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};
