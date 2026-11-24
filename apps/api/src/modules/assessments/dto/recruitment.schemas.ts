import { z } from 'zod';

export const CandidateApplicationSubmitSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').max(255),
  phone: z.string().trim().min(6, 'Valid phone number required').max(20),
  education: z.string().trim().min(2, 'Education details required').max(200),
  experienceYears: z.number().min(0, 'Experience years cannot be negative').max(50).default(0),
  skills: z.array(z.string().trim().min(1)).min(1, 'At least 1 skill must be listed'),
  resumeUrlOrRef: z.string().trim().min(3, 'Resume URL or reference must be provided'),
});

export const ApplicationScreeningSchema = z.object({
  status: z.enum(['SCREENED', 'SHORTLISTED', 'REJECTED', 'INVITED_TO_ASSESSMENT']),
  screeningNotes: z.string().trim().optional(),
});

export const BulkMemberUploadSchema = z.object({
  csvContent: z.string().min(10, 'CSV content must not be empty'),
  role: z.enum(['MENTOR', 'DEVELOPER']).default('DEVELOPER'),
});

export type CandidateApplicationSubmitDto = z.infer<typeof CandidateApplicationSubmitSchema>;
export type ApplicationScreeningDto = z.infer<typeof ApplicationScreeningSchema>;
export type BulkMemberUploadDto = z.infer<typeof BulkMemberUploadSchema>;

