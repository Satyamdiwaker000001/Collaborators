import { apiClient } from '@/services/api/client';

export interface PublicRecruitmentDrive {
  id: string;
  name: string;
  description: string | null;
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
  opens_at: string | null;
  closes_at: string | null;
  created_at: string;
  _count?: {
    applications: number;
  };
}

export interface CandidateEducationInput {
  institution: string;
  qualification?: string | null;
  fieldOfStudy?: string | null;
  startYear?: number | null;
  endYear?: number | null;
  gradeText?: string | null;
}

export interface ResumeUploadInput {
  filename: string;
  mimeType: string;
  base64Data: string;
}

export interface SubmitApplicationPayload {
  fullName: string;
  email: string;
  phone?: string | null;
  coverLetter?: string | null;
  education?: CandidateEducationInput | null;
  skills?: string[];
  resume?: ResumeUploadInput | null;
}

export interface SubmitApplicationResponse {
  applicationId: string;
  driveName: string;
  candidateName: string;
  email: string;
  submittedAt: string;
  status: string;
  message: string;
}

export const publicRecruitmentService = {
  async listOpenDrives(): Promise<PublicRecruitmentDrive[]> {
    const res: any = await apiClient.get('/public/recruitment/drives');
    const items = res?.data ?? res;
    return Array.isArray(items) ? items : [];
  },

  async getOpenDriveById(driveId: string): Promise<PublicRecruitmentDrive> {
    const res: any = await apiClient.get(`/public/recruitment/drives/${driveId}`);
    return res?.data ?? res;
  },

  async submitApplication(
    driveId: string,
    payload: SubmitApplicationPayload
  ): Promise<SubmitApplicationResponse> {
    const res: any = await apiClient.post(
      `/public/recruitment/drives/${driveId}/applications`,
      payload
    );
    return res?.data ?? res;
  },
};
