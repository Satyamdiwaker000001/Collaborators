import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import { postgresRecruitmentRepository } from '../repositories/postgres-recruitment.repository.js';
import { requireAuth, requirePermission, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';
import { Roles } from '../../../common/auth/roles.js';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';
import { extractDocumentText } from '../services/resume-validator.service.js';
import { evaluateRealWorldATS } from '../services/ats-scorer.service.js';
import { z } from 'zod';

const createDriveSchema = z.object({
  name: z.string().min(3).max(150),
  description: z.string().optional(),
  status: z.enum(['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED']).optional(),
  opensAt: z.string().datetime().optional(),
  closesAt: z.string().datetime().optional(),
});

const updateDriveSchema = z.object({
  name: z.string().min(3).max(150).optional(),
  description: z.string().optional(),
  status: z.enum(['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED']).optional(),
  opensAt: z.string().datetime().optional().nullable(),
  closesAt: z.string().datetime().optional().nullable(),
});

const applyDriveSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(2),
  phone: z.string().optional(),
  coverLetter: z.string().optional(),
  skills: z.array(z.object({
    name: z.string(),
    proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).optional(),
  })).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum([
    'SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED', 'REJECTED', 'WITHDRAWN',
    'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED', 'SELECTED', 'NOT_SELECTED'
  ]),
  notes: z.string().optional(),
});

export function createRecruitmentRouter(): Router {
  const router = Router();

  // 1. Overview Statistics (Authenticated Admin & Mentor)
  router.get('/overview/stats', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [totalApplications, underScreening, assessmentStage, selectedCandidates, activeDrives] = await Promise.all([
        prisma.applications.count(),
        prisma.applications.count({
          where: { status: { in: ['SUBMITTED', 'UNDER_REVIEW', 'SHORTLISTED'] } },
        }),
        prisma.applications.count({
          where: { status: { in: ['ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'] } },
        }),
        prisma.applications.count({
          where: { status: 'SELECTED' },
        }),
        prisma.recruitment_drives.count({
          where: { status: 'OPEN' },
        }),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          totalApplications,
          underScreening,
          assessmentStage,
          selectedCandidates,
          activeDrives,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // 2. List Drives (Auto-closes any OPEN drives past their closes_at deadline)
  router.get('/drives', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const now = new Date();
      await prisma.recruitment_drives.updateMany({
        where: {
          status: 'OPEN',
          closes_at: { lte: now },
        },
        data: {
          status: 'CLOSED',
          updated_at: now,
        },
      });

      const status = req.query.status as string | undefined;
      const search = req.query.search as string | undefined;

      const where: any = {};
      if (status && status !== 'ALL') {
        where.status = status;
      }
      if (search) {
        where.name = { contains: search, mode: 'insensitive' };
      }

      const drives = await prisma.recruitment_drives.findMany({
        where,
        orderBy: { created_at: 'desc' },
        include: {
          _count: {
            select: { applications: true },
          },
        },
      });

      return res.status(200).json({ success: true, data: drives });
    } catch (err) {
      return next(err);
    }
  });

  // 3. Create Drive (Admin, Mentor)
  router.post('/drives', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createDriveSchema.parse(req.body);
      const drive = await postgresRecruitmentRepository.createDrive({
        name: parsed.name,
        ...(parsed.description !== undefined ? { description: parsed.description } : {}),
        ...(parsed.status ? { status: parsed.status } : {}),
        ...(parsed.opensAt ? { opensAt: new Date(parsed.opensAt) } : {}),
        ...(parsed.closesAt ? { closesAt: new Date(parsed.closesAt) } : {}),
        createdBy: req.user!.id,
      });
      return res.status(201).json({ success: true, data: drive });
    } catch (err) {
      return next(err);
    }
  });

  // 4. Update Drive (Admin) - Closed/expired drives cannot be re-opened or reassigned
  router.patch('/drives/:driveId', requireAuth(), requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const driveId = req.params.driveId as string;
      const existing = await prisma.recruitment_drives.findUnique({ where: { id: driveId } });
      if (!existing) {
        return res.status(404).json({ success: false, error: { message: 'Recruitment drive not found' } });
      }

      const now = new Date();
      const isExpired = Boolean(existing.closes_at && existing.closes_at <= now);
      const isClosedOrArchived = existing.status === 'CLOSED' || existing.status === 'ARCHIVED' || isExpired;

      const parsed = updateDriveSchema.parse(req.body);
      if (isClosedOrArchived && (parsed.status === 'OPEN' || parsed.status === 'DRAFT' || parsed.closesAt !== undefined)) {
        return res.status(400).json({
          success: false,
          error: {
            message: 'Closed or expired recruitment drives cannot be re-opened or reassigned. They remain in History.',
          },
        });
      }

      const updateData: any = { updated_at: now };
      if (parsed.name) updateData.name = parsed.name;
      if (parsed.description !== undefined) updateData.description = parsed.description;
      if (parsed.status) updateData.status = parsed.status;
      if (parsed.opensAt !== undefined) updateData.opens_at = parsed.opensAt ? new Date(parsed.opensAt) : null;
      if (parsed.closesAt !== undefined) updateData.closes_at = parsed.closesAt ? new Date(parsed.closesAt) : null;

      const drive = await prisma.recruitment_drives.update({
        where: { id: driveId },
        data: updateData,
      });
      return res.status(200).json({ success: true, data: drive });
    } catch (err) {
      return next(err);
    }
  });

  // 5. Global Applications List (Admin, Mentor with filters & search)
  router.get('/applications', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const driveId = req.query.driveId as string | undefined;
      const status = req.query.status as string | undefined;
      const search = req.query.search as string | undefined;

      const where: any = {};
      if (driveId && driveId !== 'ALL') {
        where.drive_id = driveId;
      }
      if (status && status !== 'ALL') {
        where.status = status;
      }
      if (search) {
        where.candidates = {
          OR: [
            { full_name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        };
      }

      const apps = await prisma.applications.findMany({
        where,
        include: {
          candidates: {
            include: {
              candidate_skills: {
                include: { skills: true },
              },
              candidate_files: true,
            },
          },
          recruitment_drives: true,
          assessment_assignments: {
            include: {
              assessments: true,
              assessment_attempts: {
                include: {
                  assessment_results: true,
                },
              },
            },
          },
          selections: {
            include: {
              provisioning_records: true,
            },
          },
          interviews: {
            include: {
              interview_feedback: true,
            },
          },
        },
        orderBy: { submitted_at: 'desc' },
      });

      const safeApps = apps.map((app) => ({
        ...app,
        candidates: app.candidates
          ? {
              ...app.candidates,
              candidate_files: app.candidates.candidate_files?.map((f) => ({
                ...f,
                size_bytes: Number(f.size_bytes),
              })) || [],
            }
          : app.candidates,
      }));

      return res.status(200).json({ success: true, data: safeApps });
    } catch (err) {
      return next(err);
    }
  });

  // 6. Application Details
  router.get('/applications/:id', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const app = await prisma.applications.findUnique({
        where: { id: req.params.id as string },
        include: {
          candidates: {
            include: {
              candidate_skills: {
                include: { skills: true },
              },
              candidate_files: true,
            },
          },
          recruitment_drives: true,
          application_status_history: {
            orderBy: { changed_at: 'desc' },
          },
          assessment_assignments: {
            include: {
              assessments: true,
              assessment_attempts: {
                include: {
                  assessment_results: true,
                },
              },
            },
          },
          selections: {
            include: {
              provisioning_records: true,
            },
          },
          interviews: {
            include: {
              interview_feedback: true,
            },
          },
        },
      });

      if (!app) {
        return res.status(404).json({ success: false, error: 'Application not found' });
      }

      const safeApp = {
        ...app,
        candidates: app.candidates
          ? {
              ...app.candidates,
              candidate_files: app.candidates.candidate_files?.map((f) => ({
                ...f,
                size_bytes: Number(f.size_bytes),
              })) || [],
            }
          : app.candidates,
      };

      return res.status(200).json({ success: true, data: safeApp });
    } catch (err) {
      return next(err);
    }
  });

  // 7. Update Application Status (Screening/Workflow)
  router.patch('/applications/:id/status', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = updateStatusSchema.parse(req.body);
      const updated = await postgresRecruitmentRepository.updateApplicationStatus(
        req.params.id as string,
        parsed.status,
        req.user!.id,
        parsed.notes,
      );
      return res.status(200).json({ success: true, data: updated });
    } catch (err) {
      return next(err);
    }
  });

  // 8. Public: Apply to drive
  router.post('/drives/:driveId/apply', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = applyDriveSchema.parse(req.body);
      const candidate = await postgresRecruitmentRepository.upsertCandidate({
        email: parsed.email,
        fullName: parsed.fullName,
        ...(parsed.phone !== undefined ? { phone: parsed.phone } : {}),
      });

      if (parsed.skills && parsed.skills.length > 0) {
        for (const s of parsed.skills) {
          await postgresRecruitmentRepository.addCandidateSkill(candidate.id, s.name, s.proficiency ?? 'INTERMEDIATE');
        }
      }

      const application = await postgresRecruitmentRepository.applyToDrive({
        driveId: req.params.driveId as string,
        candidateId: candidate.id,
        ...(parsed.coverLetter !== undefined ? { coverLetter: parsed.coverLetter } : {}),
      });

      return res.status(201).json({ success: true, data: { candidate, application } });
    } catch (err) {
      return next(err);
    }
  });

  // 9. Download Candidate Resume File (Authenticated users with DOCUMENTS_CANDIDATE_RESUME_VIEW)
  router.get(
    '/applications/:id/resume/download',
    requireAuth(),
    requirePermission({ permission: Permissions.DOCUMENTS_CANDIDATE_RESUME_VIEW }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const app = await prisma.applications.findUnique({
          where: { id: req.params.id as string },
          include: {
            candidates: {
              include: { candidate_files: true },
            },
          },
        });

        if (!app || !app.candidates) {
          return res.status(404).json({ success: false, error: 'Application not found' });
        }

        const resumeFile = app.candidates.candidate_files?.find((f) => f.file_kind === 'RESUME');
        if (!resumeFile) {
          return res.status(404).json({ success: false, error: 'No resume attached to this application' });
        }

        const fileObj = await defaultStorageService.downloadForUser(
          'candidate-private',
          resumeFile.storage_path,
          req.user!,
        );
        if (!fileObj) {
          return res.status(404).json({ success: false, error: 'Resume file not found in storage' });
        }

        const safeName = resumeFile.original_filename.replace(/["\r\n]/g, '_');
        res.setHeader('Content-Type', resumeFile.mime_type || 'application/pdf');
        res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        return res.send(fileObj.buffer);
      } catch (err) {
        return next(err);
      }
    },
  );

  // 10. Real-World ATS Analysis & Screening Report (Authenticated users with DOCUMENTS_CANDIDATE_RESUME_VIEW)
  router.get(
    '/applications/:id/ats-evaluation',
    requireAuth(),
    requirePermission({ permission: Permissions.DOCUMENTS_CANDIDATE_RESUME_VIEW }),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const app = await prisma.applications.findUnique({
          where: { id: req.params.id as string },
          include: {
            recruitment_drives: true,
            candidates: {
              include: {
                candidate_skills: {
                  include: { skills: true },
                },
                candidate_files: true,
                candidate_educations: true,
              },
            },
          },
        });

        if (!app || !app.candidates) {
          return res.status(404).json({ success: false, error: 'Application not found' });
        }

        const candidate = app.candidates;
        const resumeFile = candidate.candidate_files?.find((f) => f.file_kind === 'RESUME');

        let parsedResumeText = '';
        if (resumeFile) {
          try {
            const fileObj = await defaultStorageService.downloadForUser(
              'candidate-private',
              resumeFile.storage_path,
              req.user!,
            );
          if (fileObj?.buffer) {
            const extracted = await extractDocumentText(fileObj.buffer, resumeFile.original_filename, resumeFile.mime_type);
            parsedResumeText = extracted.text || '';
          }
        } catch (parseErr) {
          console.warn('Failed to extract resume text for ATS evaluation:', parseErr);
        }
      }

      const declaredSkills = candidate.candidate_skills?.map((cs) => cs.skills?.name).filter(Boolean) as string[];

      const atsReport = evaluateRealWorldATS({
        resumeText: parsedResumeText,
        driveTitle: app.recruitment_drives?.name,
        driveDescription: app.recruitment_drives?.description || '',
        declaredSkills,
        coverLetter: app.cover_letter || '',
        candidateName: candidate.full_name,
        candidateEmail: candidate.email,
        candidatePhone: candidate.phone || '',
      });

      return res.json({
        success: true,
        data: {
          applicationId: app.id,
          candidateName: candidate.full_name,
          hasResume: Boolean(resumeFile),
          resumeFilename: resumeFile?.original_filename || null,
          hasParsedText: parsedResumeText.length > 50,
          ats: atsReport,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // 11. Get Shortlisted Candidates for a specific Recruitment Drive (for Assessment Exam Assignment)
  router.get('/drives/:driveId/shortlisted-candidates', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { driveId } = req.params;
      const drive = await prisma.recruitment_drives.findUnique({
        where: { id: String(driveId) },
        select: { id: true, name: true, status: true },
      });

      if (!drive) {
        return res.status(404).json({ success: false, error: 'Recruitment drive not found' });
      }

      const applications = await prisma.applications.findMany({
        where: {
          drive_id: String(driveId),
          status: { in: ['SHORTLISTED', 'ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'] },
        },
        include: {
          candidates: {
            include: {
              candidate_skills: { include: { skills: true } },
              candidate_files: true,
            },
          },
          assessment_assignments: {
            include: { assessments: true },
          },
        },
        orderBy: { submitted_at: 'desc' },
      });

      return res.json({
        success: true,
        data: {
          drive,
          totalShortlisted: applications.length,
          candidates: applications.map((app) => ({
            applicationId: app.id,
            candidateId: app.candidates.id,
            fullName: app.candidates.full_name,
            email: app.candidates.email,
            phone: app.candidates.phone,
            status: app.status,
            submittedAt: app.submitted_at,
            hasResume: app.candidates.candidate_files?.some((f) => f.file_kind === 'RESUME') ?? false,
            assignedAssessments: app.assessment_assignments.map((asm) => ({
              id: asm.id,
              assessmentId: asm.assessment_id,
              assessmentTitle: asm.assessments?.title,
              status: asm.status,
              accessPasscode: (asm as any).access_passcode_hash || null,
            })),
          })),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // 12. Schedule Candidate Interview (Admin & Mentor)
  router.post('/applications/:id/interviews', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { scheduledAt, durationMinutes, mode, locationOrUrl } = req.body;
      const interview = await prisma.interviews.create({
        data: {
          application_id: req.params.id as string,
          scheduled_at: scheduledAt ? new Date(scheduledAt) : null,
          duration_minutes: durationMinutes ? Number(durationMinutes) : 45,
          mode: mode || 'VIRTUAL',
          location_or_url: locationOrUrl || null,
          status: 'SCHEDULED',
          created_by: req.user!.id,
        },
        include: {
          interview_feedback: true,
        },
      });
      return res.status(201).json({ success: true, data: interview });
    } catch (err) {
      return next(err);
    }
  });

  // 13. Record Interview Marking & Feedback (Admin & Mentor)
  router.post('/interviews/:interviewId/marks', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { rating, recommendation, feedback } = req.body;
      const record = await prisma.interview_feedback.upsert({
        where: {
          interview_id_interviewer_user_id: {
            interview_id: req.params.interviewId as string,
            interviewer_user_id: req.user!.id,
          },
        },
        create: {
          interview_id: req.params.interviewId as string,
          interviewer_user_id: req.user!.id,
          rating: rating !== undefined && rating !== null ? Number(rating) : null,
          recommendation: recommendation || 'RECOMMENDED',
          feedback: feedback || null,
        },
        update: {
          rating: rating !== undefined && rating !== null ? Number(rating) : null,
          recommendation: recommendation || 'RECOMMENDED',
          feedback: feedback || null,
          submitted_at: new Date(),
        },
      });

      await prisma.interviews.update({
        where: { id: req.params.interviewId as string },
        data: { status: 'COMPLETED' },
      });

      return res.status(200).json({ success: true, data: record });
    } catch (err) {
      return next(err);
    }
  });

  // 14. Configure & Apply Merit Qualification Rule for a Drive (Admin Only)
  router.post('/drives/:driveId/merit-qualification', requireAuth(), requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { cutoffType, cutoffValue } = req.body;
      if (!cutoffType || cutoffValue === undefined || cutoffValue === null) {
        return res.status(400).json({ success: false, error: 'cutoffType and cutoffValue are required' });
      }

      const log = await prisma.audit_logs.create({
        data: {
          actor_user_id: req.user!.id,
          action: 'MERIT_QUALIFICATION_RULE',
          entity_type: 'RECRUITMENT_DRIVE',
          entity_id: req.params.driveId as string,
          after_data: {
            cutoffType,
            cutoffValue: Number(cutoffValue),
            appliedAt: new Date().toISOString(),
            appliedByEmail: req.user!.email,
          },
        },
      });

      return res.status(200).json({ success: true, data: log.after_data });
    } catch (err) {
      return next(err);
    }
  });

  // 15. Get Merit Qualification Rule & History for a Drive
  router.get('/drives/:driveId/merit-qualification', requireAuth(), requireRoles(Roles.ADMIN, Roles.MENTOR), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const logs = await prisma.audit_logs.findMany({
        where: {
          entity_type: 'RECRUITMENT_DRIVE',
          entity_id: req.params.driveId as string,
          action: 'MERIT_QUALIFICATION_RULE',
        },
        orderBy: { occurred_at: 'desc' },
        take: 10,
      });

      const activeRule = logs[0]?.after_data || null;
      return res.status(200).json({
        success: true,
        data: {
          activeRule,
          history: logs.map((l) => ({
            id: l.id,
            appliedAt: l.occurred_at,
            config: l.after_data,
          })),
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  // 16. Batch Final Recruit & Provision Developer Accounts (Admin Only)
  router.post('/drives/:driveId/recruit-candidates', requireAuth(), requireRoles(Roles.ADMIN), async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { applicationIds } = req.body;
      if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
        return res.status(400).json({ success: false, error: 'applicationIds array is required' });
      }

      const orgDomain = process.env.ORGANIZATION_EMAIL_DOMAIN?.trim() || 'collaborators.org';
      const recruited: any[] = [];

      for (const appId of applicationIds) {
        const app = await prisma.applications.findUnique({
          where: { id: appId },
          include: {
            candidates: true,
            selections: {
              include: { provisioning_records: true },
            },
          },
        });

        if (!app || !app.candidates) continue;

        const candidate = app.candidates;
        const now = new Date();

        // 1. Advance application status to SELECTED
        await prisma.applications.update({
          where: { id: appId },
          data: {
            status: 'SELECTED',
            reviewed_by: req.user!.id,
            reviewed_at: now,
            review_notes: 'Final recruitment confirmed by Admin merit qualification.',
            updated_at: now,
          },
        });

        // 2. Ensure selection record exists
        let selection = app.selections;
        if (!selection) {
          selection = await prisma.selections.create({
            data: {
              application_id: appId,
              status: 'CONFIRMED',
              proposed_by: req.user!.id,
              confirmed_by: req.user!.id,
              confirmed_at: now,
            },
            include: { provisioning_records: true },
          });
        }

        // 3. Provision developer account in public_users
        const cleanName = candidate.full_name.toLowerCase().replace(/[^a-z0-9]/g, '');
        const suffix = crypto.randomBytes(2).toString('hex');
        const officialEmail = `${cleanName || 'dev'}.${suffix}@${orgDomain}`;

        // Check if user already exists
        let existingUser = await prisma.public_users.findFirst({
          where: {
            OR: [
              { email: officialEmail },
              { email: candidate.email },
            ],
          },
        });

        let internalUserId = existingUser?.id;

        if (!existingUser) {
          const newUser = await prisma.public_users.create({
            data: {
              auth_user_id: crypto.randomUUID(),
              email: officialEmail,
              full_name: candidate.full_name,
              role: 'DEVELOPER',
              account_status: 'ACTIVE',
              phone: candidate.phone,
            },
          });
          internalUserId = newUser.id;

          // Create default profile
          await prisma.user_profiles.create({
            data: {
              user_id: newUser.id,
              department: 'Engineering',
              title: 'Junior Software Engineer',
              bio: `Recruited via drive: ${req.params.driveId}`,
            },
          });
        }

        // 4. Record provisioning
        if (selection && !selection.provisioning_records && internalUserId) {
          await prisma.provisioning_records.create({
            data: {
              selection_id: selection.id,
              internal_user_id: internalUserId,
              official_email: officialEmail,
              developer_code: `DEV-${suffix.toUpperCase()}`,
              status: 'INTERNAL_LINKED',
              idempotency_key: `prov_${appId}_${Date.now()}`,
              created_by: req.user!.id,
              completed_at: now,
            },
          });
        }

        recruited.push({
          applicationId: appId,
          candidateName: candidate.full_name,
          officialEmail,
          developerId: internalUserId,
          status: 'PROVISIONED',
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          recruitedCount: recruited.length,
          recruited,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

export const defaultRecruitmentRouter = createRecruitmentRouter();
