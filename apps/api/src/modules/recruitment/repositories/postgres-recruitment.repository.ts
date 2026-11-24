import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';
import type { drive_status, application_status } from '@prisma/client';

export class PostgresRecruitmentRepository {
  private prisma = prisma;

  // --- Recruitment Drives ---
  async createDrive(data: { name: string; description?: string; status?: drive_status; opensAt?: Date; closesAt?: Date; createdBy: string }) {
    return this.prisma.recruitment_drives.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        status: data.status ?? 'OPEN',
        opens_at: data.opensAt ?? null,
        closes_at: data.closesAt ?? null,
        created_by: data.createdBy,
      },
    });
  }

  async updateDriveStatus(driveId: string, status: drive_status) {
    return this.prisma.recruitment_drives.update({
      where: { id: driveId },
      data: { status, updated_at: new Date() },
    });
  }

  async listDrives() {
    return this.prisma.recruitment_drives.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        _count: {
          select: { applications: true },
        },
      },
    });
  }

  // --- Candidates ---
  async upsertCandidate(data: { email: string; fullName: string; phone?: string }) {
    return this.prisma.candidates.upsert({
      where: { email: data.email },
      update: {
        full_name: data.fullName,
        phone: data.phone ?? null,
        updated_at: new Date(),
      },
      create: {
        email: data.email,
        full_name: data.fullName,
        phone: data.phone ?? null,
      },
    });
  }

  async addCandidateSkill(candidateId: string, skillName: string, proficiency: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' = 'INTERMEDIATE') {
    const skill = await this.prisma.skills.upsert({
      where: { name: skillName },
      update: {},
      create: { name: skillName },
    });

    return this.prisma.candidate_skills.upsert({
      where: {
        candidate_id_skill_id: {
          candidate_id: candidateId,
          skill_id: skill.id,
        },
      },
      update: { proficiency },
      create: {
        candidate_id: candidateId,
        skill_id: skill.id,
        proficiency,
      },
    });
  }

  async uploadCandidateResume(candidateId: string, filename: string, content: Buffer, mimeType: string) {
    const bucket = 'candidate-private';
    const storagePath = `${candidateId}/resume-${Date.now()}-${filename}`;

    const uploaded = await defaultStorageService.upload(
      bucket,
      storagePath,
      content,
      {
        mimeType,
        sizeBytes: content.length,
        originalFilename: filename,
      },
    );

    return this.prisma.candidate_files.create({
      data: {
        candidate_id: candidateId,
        file_kind: 'RESUME',
        storage_bucket: bucket,
        storage_path: uploaded.key,
        original_filename: filename,
        mime_type: mimeType,
        size_bytes: BigInt(content.length),
      },
    });
  }

  // --- Applications ---
  async applyToDrive(data: { driveId: string; candidateId: string; coverLetter?: string }) {
    return this.prisma.applications.create({
      data: {
        drive_id: data.driveId,
        candidate_id: data.candidateId,
        cover_letter: data.coverLetter ?? null,
        status: 'SUBMITTED',
      },
    });
  }

  async updateApplicationStatus(applicationId: string, status: application_status, reviewedBy: string, notes?: string) {
    return this.prisma.applications.update({
      where: { id: applicationId },
      data: {
        status,
        reviewed_by: reviewedBy,
        reviewed_at: new Date(),
        review_notes: notes ?? null,
        updated_at: new Date(),
      },
    });
  }

  async listDriveApplications(driveId: string) {
    return this.prisma.applications.findMany({
      where: { drive_id: driveId },
      include: {
        candidates: {
          include: {
            candidate_skills: true,
            candidate_files: true,
          },
        },
      },
      orderBy: { submitted_at: 'desc' },
    });
  }
}

export const postgresRecruitmentRepository = new PostgresRecruitmentRepository();
