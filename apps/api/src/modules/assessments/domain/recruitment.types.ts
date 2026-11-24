export const ApplicationStatuses = {
  SUBMITTED: 'SUBMITTED',
  SCREENED: 'SCREENED',
  SHORTLISTED: 'SHORTLISTED',
  REJECTED: 'REJECTED',
  INVITED_TO_ASSESSMENT: 'INVITED_TO_ASSESSMENT',
} as const;

export type ApplicationStatus = (typeof ApplicationStatuses)[keyof typeof ApplicationStatuses];

export interface CandidateApplication {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  education: string;
  experienceYears: number;
  skills: string[];
  resumeUrlOrRef: string;
  status: ApplicationStatus;
  screeningNotes?: string | undefined;
  reviewedById?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}

