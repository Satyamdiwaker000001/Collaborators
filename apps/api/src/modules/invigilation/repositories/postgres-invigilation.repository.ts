import { prisma } from '../../../infrastructure/database/prisma.service.js';
import type { violation_class } from '@prisma/client';
import { Prisma } from '@prisma/client';

export type CameraStatus = 'UNKNOWN' | 'GRANTED' | 'DENIED' | 'DISCONNECTED';
export type ConnectionStatus = 'NEW' | 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED' | 'FAILED' | 'CLOSED';
export type ViolationSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export class PostgresInvigilationRepository {
  private prisma = prisma;

  async startOrUpdateSession(data: {
    attemptId: string;
    cameraStatus?: CameraStatus;
    connectionStatus?: ConnectionStatus;
    examinerUserId?: string;
  }) {
    const updateData: Record<string, any> = {
      last_heartbeat_at: new Date(),
    };
    if (data.cameraStatus) updateData.camera_status = data.cameraStatus;
    if (data.connectionStatus) updateData.connection_status = data.connectionStatus;
    if (data.examinerUserId) updateData.examiner_user_id = data.examinerUserId;

    return this.prisma.invigilation_sessions.upsert({
      where: { attempt_id: data.attemptId },
      update: updateData,
      create: {
        attempt_id: data.attemptId,
        camera_status: data.cameraStatus ?? 'UNKNOWN',
        connection_status: data.connectionStatus ?? 'NEW',
        examiner_user_id: data.examinerUserId ?? null,
        started_at: new Date(),
        last_heartbeat_at: new Date(),
      },
    });
  }

  async recordViolation(data: {
    attemptId: string;
    idempotencyKey: string;
    eventType: string;
    classification: violation_class;
    severity: ViolationSeverity;
    eventPayload?: any;
    countedForThreshold?: boolean;
  }) {
    return this.prisma.violation_events.create({
      data: {
        attempt_id: data.attemptId,
        idempotency_key: data.idempotencyKey,
        event_type: data.eventType,
        classification: data.classification,
        severity: data.severity,
        event_payload: data.eventPayload ?? Prisma.JsonNull,
        counted_for_threshold: data.countedForThreshold ?? true,
      },
    });
  }

  async getAttemptViolations(attemptId: string) {
    return this.prisma.violation_events.findMany({
      where: { attempt_id: attemptId },
      orderBy: { received_at: 'asc' },
    });
  }

  async disqualifyAttempt(data: {
    attemptId: string;
    reason: string;
    triggeringViolationId?: string;
  }) {
    return this.prisma.assessment_attempts.update({
      where: { id: data.attemptId },
      data: {
        status: 'DISQUALIFIED',
        disqualified_at: new Date(),
        disqualification_reason: data.reason,
        triggering_violation_event_id: data.triggeringViolationId ?? null,
      },
    });
  }
}

export const postgresInvigilationRepository = new PostgresInvigilationRepository();
