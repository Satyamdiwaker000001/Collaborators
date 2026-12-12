import { prisma } from '../../../infrastructure/database/prisma.service.js';
import type { provisioning_status } from '@prisma/client';
import { AppError } from '../../../utils/app-error.js';

export interface RecoveryOptions {
  batchSize?: number;
}

export interface ProvisioningRecoveryReport {
  recoveredCount: number;
  failedCount: number;
  unrecoverableCount: number;
  records: Array<{
    recordId: string;
    previousStatus: provisioning_status;
    newStatus: provisioning_status;
    actionTaken: string;
    error?: string;
  }>;
}

/**
 * Durable, retry-safe provisioning state recovery service.
 * Handles recovery after API server crashes or network partitions during provisioning.
 */
export class ProvisioningRecoveryService {
  private readonly prisma = prisma;

  /**
   * Scans for incomplete/interrupted provisioning records (PENDING, AUTH_CREATED, FAILED).
   * Safe to call on system startup, periodic background job, or manual Admin retry.
   */
  async scanAndRecoverIncompleteProvisioning(options?: RecoveryOptions): Promise<ProvisioningRecoveryReport> {
    const limit = options?.batchSize || 50;

    // Fetch records stuck in transient or retryable states
    const incompleteRecords = await this.prisma.provisioning_records.findMany({
      where: {
        status: { in: ['PENDING', 'AUTH_CREATED', 'FAILED'] },
      },
      take: limit,
      include: {
        selections: {
          include: {
            applications: {
              include: {
                candidates: true,
              },
            },
          },
        },
      },
      orderBy: { initiated_at: 'asc' },
    });

    const report: ProvisioningRecoveryReport = {
      recoveredCount: 0,
      failedCount: 0,
      unrecoverableCount: 0,
      records: [],
    };

    for (const record of incompleteRecords) {
      try {
        const recoveryResult = await this.recoverSingleRecord(record.id);
        report.records.push(recoveryResult);
        if (recoveryResult.newStatus === 'INTERNAL_LINKED') {
          report.recoveredCount++;
        } else if (recoveryResult.newStatus === 'FAILED') {
          report.failedCount++;
        }
      } catch (err: any) {
        report.unrecoverableCount++;
        report.records.push({
          recordId: record.id,
          previousStatus: record.status,
          newStatus: record.status,
          actionTaken: 'RECOVERY_ERROR',
          error: err.message || 'Unknown recovery exception',
        });
      }
    }

    return report;
  }

  /**
   * Idempotently reconciles and advances a single provisioning record.
   */
  async recoverSingleRecord(recordId: string): Promise<{
    recordId: string;
    previousStatus: provisioning_status;
    newStatus: provisioning_status;
    actionTaken: string;
  }> {
    const record = await this.prisma.provisioning_records.findUnique({
      where: { id: recordId },
      include: {
        selections: {
          include: {
            applications: {
              include: {
                candidates: true,
              },
            },
          },
        },
      },
    });

    if (!record) {
      throw new AppError(404, `Provisioning record ${recordId} not found`);
    }

    const previousStatus = record.status;

    // Already completed: fully idempotent no-op
    if (record.status === 'INTERNAL_LINKED') {
      return {
        recordId,
        previousStatus,
        newStatus: 'INTERNAL_LINKED',
        actionTaken: 'ALREADY_COMPLETED',
      };
    }

    // Check if the candidate's selection is actually confirmed
    if (record.selections.status !== 'CONFIRMED') {
      await this.prisma.provisioning_records.update({
        where: { id: recordId },
        data: {
          status: 'FAILED',
          failure_code: 'SELECTION_UNCONFIRMED',
          failure_detail: 'Cannot complete developer provisioning: Candidate selection is not confirmed by Admin.',
        },
      });
      return {
        recordId,
        previousStatus,
        newStatus: 'FAILED',
        actionTaken: 'HALTED_UNCONFIRMED_SELECTION',
      };
    }

    const candidate = record.selections.applications.candidates;
    const targetEmail = record.official_email;

    // Reconcile PostgreSQL transaction: check if public_users already has this official_email
    const existingInternal = await this.prisma.public_users.findFirst({
      where: { email: targetEmail },
    });

    let internalUserId = record.internal_user_id || existingInternal?.id;
    let authUserId = record.supabase_auth_user_id || existingInternal?.auth_user_id;

    // Case A: Internal user exists, but provisioning record was not marked INTERNAL_LINKED
    if (existingInternal) {
      await this.prisma.provisioning_records.update({
        where: { id: recordId },
        data: {
          internal_user_id: existingInternal.id,
          supabase_auth_user_id: existingInternal.auth_user_id,
          status: 'INTERNAL_LINKED',
          completed_at: record.completed_at || new Date(),
        },
      });
      return {
        recordId,
        previousStatus,
        newStatus: 'INTERNAL_LINKED',
        actionTaken: 'RECONCILED_EXISTING_INTERNAL_USER',
      };
    }

    // Case B: Incomplete state where Auth was not linked
    // We execute an atomic reconciliation transaction
    await this.prisma.$transaction(async (tx) => {
      // Find or create auth.users shadow/auth reference if absent
      if (!authUserId) {
        const existingAuth = await tx.$queryRaw<Array<{ id: string }>>`
          SELECT id FROM auth.users WHERE email = ${targetEmail} LIMIT 1;
        `;

        if (existingAuth.length > 0) {
          authUserId = existingAuth[0]!.id;
        } else {
          const tempPassword = `${crypto.randomUUID()}-${crypto.randomUUID()}`;
          const createdAuth = await tx.$queryRaw<[{ id: string }]>`
            INSERT INTO auth.users (id, email, raw_user_meta_data, encrypted_password)
            VALUES (gen_random_uuid(), ${targetEmail}, '{"role": "DEVELOPER"}'::jsonb, crypt(${tempPassword}, gen_salt('bf')))
            RETURNING id;
          `;
          authUserId = createdAuth[0]!.id;
        }

        // Transition state to AUTH_CREATED
        await tx.provisioning_records.update({
          where: { id: recordId },
          data: {
            supabase_auth_user_id: authUserId,
            status: 'AUTH_CREATED',
          },
        });
      }

      // Create internal public_users record
      const newPublicUser = await tx.public_users.create({
        data: {
          auth_user_id: authUserId,
          developer_code: record.developer_code || `DEV-${Date.now().toString().slice(-6)}`,
          email: targetEmail,
          full_name: candidate.full_name || 'Provisioned Developer',
          role: 'DEVELOPER',
          membership_status: 'ACTIVE',
        },
      });

      internalUserId = newPublicUser.id;

      // Finalize provisioning record state to INTERNAL_LINKED
      await tx.provisioning_records.update({
        where: { id: recordId },
        data: {
          internal_user_id: internalUserId,
          supabase_auth_user_id: authUserId,
          status: 'INTERNAL_LINKED',
          completed_at: new Date(),
          failure_code: null,
          failure_detail: null,
        },
      });
    });

    return {
      recordId,
      previousStatus,
      newStatus: 'INTERNAL_LINKED',
      actionTaken: 'PROVISIONING_TRANSACTIONALLY_RECOVERED',
    };
  }
}

export const provisioningRecoveryService = new ProvisioningRecoveryService();
