import { prisma } from '../../../infrastructure/database/prisma.service.js';
import type { selection_status, provisioning_status } from '@prisma/client';

export class PostgresProvisioningRepository {
  private prisma = prisma;

  // --- Candidate Selection ---
  async proposeSelection(data: {
    applicationId: string;
    proposedBy: string;
    meritRank?: number;
    notes?: string;
  }) {
    return this.prisma.selections.create({
      data: {
        application_id: data.applicationId,
        proposed_by: data.proposedBy,
        merit_rank: data.meritRank ?? null,
        selection_notes: data.notes ?? null,
        status: 'PROPOSED',
        proposed_at: new Date(),
      },
    });
  }

  async confirmSelection(selectionId: string, confirmedBy: string) {
    return this.prisma.selections.update({
      where: { id: selectionId },
      data: {
        status: 'CONFIRMED',
        confirmed_by: confirmedBy,
        confirmed_at: new Date(),
      },
    });
  }

  // --- Developer Provisioning ---
  async initiateProvisioning(data: {
    selectionId: string;
    officialEmail: string;
    developerCode: string;
    idempotencyKey: string;
    createdBy: string;
  }) {
    return this.prisma.provisioning_records.create({
      data: {
        selection_id: data.selectionId,
        official_email: data.officialEmail,
        developer_code: data.developerCode,
        idempotency_key: data.idempotencyKey,
        created_by: data.createdBy,
        status: 'PENDING',
      },
    });
  }

  async linkInternalProvisionedUser(data: {
    provisioningRecordId: string;
    internalUserId: string;
    supabaseAuthUserId: string;
    status?: provisioning_status;
  }) {
    return this.prisma.provisioning_records.update({
      where: { id: data.provisioningRecordId },
      data: {
        internal_user_id: data.internalUserId,
        supabase_auth_user_id: data.supabaseAuthUserId,
        status: data.status ?? 'INTERNAL_LINKED',
        completed_at: new Date(),
      },
    });
  }

  async getProvisioningBySelection(selectionId: string) {
    return this.prisma.provisioning_records.findUnique({
      where: { selection_id: selectionId },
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
  }
}

export const postgresProvisioningRepository = new PostgresProvisioningRepository();
