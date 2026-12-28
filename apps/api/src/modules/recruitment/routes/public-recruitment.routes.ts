import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { prisma } from '../../../infrastructure/database/prisma.service.js';
import { defaultStorageService } from '../../../infrastructure/storage/storage.service.js';
import { validateResumeContent } from '../services/resume-validator.service.js';
import { z } from 'zod';

const publicApplicationSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(6, 'Valid phone number is required').max(20).optional().nullable(),
  coverLetter: z.string().max(2000).optional().nullable(),
  education: z
    .object({
      institution: z.string().min(2, 'Institution is required'),
      qualification: z.string().optional().nullable(),
      fieldOfStudy: z.string().optional().nullable(),
      startYear: z.number().int().optional().nullable(),
      endYear: z.number().int().optional().nullable(),
      gradeText: z.string().optional().nullable(),
    })
    .optional()
    .nullable(),
  skills: z.array(z.string()).optional().default([]),
  resume: z
    .object({
      filename: z.string(),
      mimeType: z.string(),
      base64Data: z.string(),
    })
    .optional()
    .nullable(),
});

export function createPublicRecruitmentRouter(): Router {
  const router = Router();

  const SCREENING_STATUSES = ['UNDER_REVIEW', 'SHORTLISTED'] as const;
  const ASSESSMENT_STATUSES = ['ASSESSMENT_PENDING', 'ASSESSMENT_COMPLETED'] as const;

  async function computeLiveDrivesWithPhase() {
    const now = new Date();
    const [openDrives, scheduledExamsCount] = await Promise.all([
      prisma.recruitment_drives.findMany({
        where: {
          status: 'OPEN',
          OR: [{ opens_at: null }, { opens_at: { lte: now } }],
        },
        orderBy: { created_at: 'desc' },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          opens_at: true,
          closes_at: true,
          created_at: true,
          _count: {
            select: { applications: true },
          },
          applications: {
            select: { status: true },
          },
        },
      }),
      prisma.assessments.count({
        where: {
          status: 'PUBLISHED',
          OR: [{ closes_at: null }, { closes_at: { gte: now } }],
        },
      }),
    ]);

    const hasPublishedExam = scheduledExamsCount > 0;

    const drives = openDrives.map(({ applications, ...drive }) => {
      const hasAssessmentApp = applications.some((a) =>
        (ASSESSMENT_STATUSES as readonly string[]).includes(a.status),
      );
      const hasScreeningApp = applications.some((a) =>
        (SCREENING_STATUSES as readonly string[]).includes(a.status),
      );
      const isPastDeadline = Boolean(drive.closes_at && drive.closes_at < now);

      let phase: 'INTAKE_OPEN' | 'SCREENING' | 'ASSESSMENT' = 'INTAKE_OPEN';
      if (hasPublishedExam || hasAssessmentApp) {
        phase = 'ASSESSMENT';
      } else if (hasScreeningApp || isPastDeadline) {
        phase = 'SCREENING';
      }

      return {
        ...drive,
        phase,
        canApply: phase === 'INTAKE_OPEN',
        hasScheduledExam: phase === 'ASSESSMENT',
      };
    });

    return {
      drives,
      scheduledExamsCount,
      liveDrivesCount: drives.filter((d) => d.canApply).length,
      hasLiveDrive: drives.some((d) => d.canApply),
      hasScheduledExam: hasPublishedExam || drives.some((d) => d.hasScheduledExam),
    };
  }

  /**
   * GET /api/v1/public/recruitment/portal-status
   * Public availability flags controlling candidate Apply and Exam Portal access.
   */
  router.get('/portal-status', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await computeLiveDrivesWithPhase();
      return res.status(200).json({
        success: true,
        data: {
          hasLiveDrive: status.hasLiveDrive,
          hasScheduledExam: status.hasScheduledExam,
          liveDrivesCount: status.liveDrivesCount,
          scheduledExamsCount: status.scheduledExamsCount,
        },
      });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/v1/public/recruitment/drives
   * Returns list of currently OPEN recruitment drives with their current phase.
   */
  router.get('/drives', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const { drives } = await computeLiveDrivesWithPhase();
      return res.status(200).json({
        success: true,
        data: drives,
      });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * GET /api/v1/public/recruitment/drives/:driveId
   * Returns details of a specific open drive.
   */
  router.get('/drives/:driveId', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { driveId } = req.params;
      const drive = await prisma.recruitment_drives.findUnique({
        where: { id: String(driveId) },
        select: {
          id: true,
          name: true,
          description: true,
          status: true,
          opens_at: true,
          closes_at: true,
          created_at: true,
        },
      });

      if (!drive || drive.status !== 'OPEN') {
        return res.status(404).json({
          success: false,
          error: { message: 'Recruitment drive is not available or closed.' },
        });
      }

      const now = new Date();
      if (drive.closes_at && drive.closes_at < now) {
        return res.status(400).json({
          success: false,
          error: { message: 'Applications for this recruitment drive have ended.' },
        });
      }

      return res.status(200).json({
        success: true,
        data: drive,
      });
    } catch (err) {
      return next(err);
    }
  });

  /**
   * POST /api/v1/public/recruitment/drives/:driveId/applications
   * Public submission of a candidate application with resume upload.
   */
  router.post('/drives/:driveId/applications', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { driveId } = req.params;
      const parsed = publicApplicationSchema.parse(req.body);

      // 1. Verify that drive exists, is OPEN, and is still in INTAKE_OPEN phase
      const { drives: liveDrives } = await computeLiveDrivesWithPhase();
      const driveState = liveDrives.find((d) => d.id === String(driveId));

      const drive = await prisma.recruitment_drives.findUnique({
        where: { id: String(driveId) },
      });

      if (!drive) {
        return res.status(404).json({
          success: false,
          error: { message: 'Recruitment drive not found.' },
        });
      }

      if (driveState && !driveState.canApply) {
        const msg =
          driveState.phase === 'ASSESSMENT'
            ? 'This drive is currently in the Assessment Phase. Applications are closed.'
            : 'Applications are closed because this drive has entered the screening phase.';
        return res.status(403).json({
          success: false,
          error: { message: msg },
        });
      }

      if (drive.status !== 'OPEN') {
        return res.status(400).json({
          success: false,
          error: { message: 'This recruitment drive is not currently accepting applications.' },
        });
      }

      const now = new Date();
      if (drive.opens_at && drive.opens_at > now) {
        return res.status(400).json({
          success: false,
          error: { message: 'This recruitment drive has not opened yet.' },
        });
      }
      if (drive.closes_at && drive.closes_at < now) {
        return res.status(400).json({
          success: false,
          error: { message: 'The deadline for this recruitment drive has passed.' },
        });
      }

      // 2. Strict Resume Content & Format Validation
      let resumeBuffer: Buffer | null = null;
      let resumeValidation = null;

      if (parsed.resume && parsed.resume.base64Data) {
        try {
          const base64Clean = parsed.resume.base64Data.replace(/^data:.*?;base64,/, '');
          resumeBuffer = Buffer.from(base64Clean, 'base64');
          resumeValidation = await validateResumeContent(
            resumeBuffer,
            parsed.resume.filename,
            parsed.resume.mimeType || 'application/pdf'
          );

          if (!resumeValidation.isValid) {
            return res.status(422).json({
              success: false,
              error: {
                message: resumeValidation.error || 'The uploaded file is not a valid candidate resume or CV.',
              },
            });
          }
        } catch (valErr: any) {
          return res.status(422).json({
            success: false,
            error: {
              message: `Resume document verification failed: ${valErr.message || 'Corrupt or unreadable file'}`,
            },
          });
        }
      }

      const normalizedEmail = parsed.email.trim().toLowerCase();

      // 3. Candidate find or create
      let candidate = await prisma.candidates.findUnique({
        where: { email: normalizedEmail },
      });

      if (!candidate) {
        candidate = await prisma.candidates.create({
          data: {
            email: normalizedEmail,
            full_name: parsed.fullName.trim(),
            phone: parsed.phone?.trim() || null,
          },
        });
      } else {
        candidate = await prisma.candidates.update({
          where: { id: candidate.id },
          data: {
            full_name: parsed.fullName.trim(),
            phone: parsed.phone?.trim() || candidate.phone,
            updated_at: new Date(),
          },
        });
      }

      // 3. Prevent duplicate application for the same drive
      const existingApp = await prisma.applications.findUnique({
        where: {
          drive_id_candidate_id: {
            drive_id: drive.id,
            candidate_id: candidate.id,
          },
        },
      });

      if (existingApp) {
        return res.status(409).json({
          success: false,
          error: { message: 'You have already submitted an application for this recruitment drive.' },
        });
      }

      // 4. Create the application
      const newApp = await prisma.applications.create({
        data: {
          drive_id: drive.id,
          candidate_id: candidate.id,
          status: 'SUBMITTED',
          cover_letter: parsed.coverLetter?.trim() || null,
          submitted_at: new Date(),
        },
        include: {
          recruitment_drives: {
            select: {
              id: true,
              name: true,
            },
          },
          candidates: {
            select: {
              id: true,
              full_name: true,
              email: true,
            },
          },
        },
      });

      // 5. Record initial status history
      await prisma.application_status_history.create({
        data: {
          application_id: newApp.id,
          old_status: null,
          new_status: 'SUBMITTED',
          changed_by: null,
          note: 'Application submitted through Public Recruitment Portal with resume credentials',
        },
      });

      // 6. Handle resume file storage (async/non-blocking for transaction safety)
      if (parsed.resume && parsed.resume.base64Data && resumeBuffer) {
        try {
          const buffer = resumeBuffer;
          const bucket = 'candidate-private';
          const safeName = parsed.resume.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `${candidate.id}/resume-${Date.now()}-${safeName}`;

          const uploaded = await defaultStorageService.upload(
            bucket,
            storagePath,
            buffer,
            {
              mimeType: parsed.resume.mimeType || 'application/pdf',
              sizeBytes: buffer.length,
              originalFilename: parsed.resume.filename,
            }
          );

          await prisma.candidate_files.create({
            data: {
              candidate_id: candidate.id,
              file_kind: 'RESUME',
              storage_bucket: bucket,
              storage_path: uploaded.key,
              original_filename: parsed.resume.filename,
              mime_type: parsed.resume.mimeType || 'application/pdf',
              size_bytes: BigInt(buffer.length),
            },
          });
        } catch (uploadErr) {
          console.error('Failed to store candidate resume file:', uploadErr);
        }
      }

      // 7. Save education if provided
      if (parsed.education?.institution) {
        try {
          await prisma.candidate_educations.create({
            data: {
              candidate_id: candidate.id,
              institution: parsed.education.institution.trim(),
              qualification: parsed.education.qualification?.trim() || null,
              field_of_study: parsed.education.fieldOfStudy?.trim() || null,
              start_year: parsed.education.startYear || null,
              end_year: parsed.education.endYear || null,
              grade_text: parsed.education.gradeText?.trim() || null,
            },
          });
        } catch (eduErr) {
          console.error('Failed to save education record:', eduErr);
        }
      }

      // 8. Handle skills if provided
      if (parsed.skills && parsed.skills.length > 0) {
        for (const skillName of parsed.skills) {
          const trimmed = skillName.trim();
          if (!trimmed) continue;
          try {
            let skillRecord = await prisma.skills.findFirst({
              where: { name: { equals: trimmed, mode: 'insensitive' } },
            });
            if (!skillRecord) {
              skillRecord = await prisma.skills.create({
                data: { name: trimmed },
              });
            }

            await prisma.candidate_skills.upsert({
              where: {
                candidate_id_skill_id: {
                  candidate_id: candidate.id,
                  skill_id: skillRecord.id,
                },
              },
              create: {
                candidate_id: candidate.id,
                skill_id: skillRecord.id,
                proficiency: 'INTERMEDIATE',
              },
              update: {},
            });
          } catch (skillErr) {
            console.error('Failed to save candidate skill:', skillErr);
          }
        }
      }

      return res.status(201).json({
        success: true,
        data: {
          applicationId: newApp.id,
          driveName: newApp.recruitment_drives.name,
          candidateName: newApp.candidates.full_name,
          email: newApp.candidates.email,
          submittedAt: newApp.submitted_at,
          status: newApp.status,
          message: 'Your application has been successfully submitted and is under screening.',
        },
      });
    } catch (err: any) {
      return next(err);
    }
  });

  return router;
}

export const defaultPublicRecruitmentRouter = createPublicRecruitmentRouter();
