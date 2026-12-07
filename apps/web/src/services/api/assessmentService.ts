import { apiClient } from './client';
import type {
  ApiSuccessResponse,
  AssessmentItem,
  AdminAssessmentDetailResponse,
  CreateAssessmentInput,
  UploadQuestionPaperInput,
  AssessmentAssignmentItem,
  InvigilationSessionItem,
  CandidateExamViewData,
  CandidateSubmitInput,
  CandidateResultViewData,
  AdminAssessmentResultItem,
  CandidateApplicationItem,
} from '@/types';

export const assessmentService = {
  async listAssessments(): Promise<ApiSuccessResponse<AssessmentItem[]>> {
    return apiClient.get('/assessments');
  },

  async getAdminDetail(id: string): Promise<ApiSuccessResponse<AdminAssessmentDetailResponse>> {
    return apiClient.get(`/assessments/${id}/admin`);
  },

  async createAssessment(data: CreateAssessmentInput): Promise<ApiSuccessResponse<AssessmentItem>> {
    return apiClient.post('/assessments', data);
  },

  async uploadQuestionPaper(data: UploadQuestionPaperInput): Promise<ApiSuccessResponse<AdminAssessmentDetailResponse>> {
    return apiClient.post('/assessments/upload', data);
  },

  async publishAssessment(id: string): Promise<ApiSuccessResponse<AssessmentItem>> {
    return apiClient.post(`/assessments/${id}/publish`);
  },

  async closeAssessment(id: string, driveId?: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/assessments/${id}/close`, driveId ? { driveId } : {});
  },

  // Challenge 3: Assignment & Invigilation
  async assignAssessment(data: {
    assessmentId: string;
    candidateEmail: string;
    candidateName: string;
  }): Promise<ApiSuccessResponse<AssessmentAssignmentItem>> {
    return apiClient.post('/assessments/assignments', data);
  },

  async bulkAssignAssessment(data: {
    assessmentId: string;
    driveId?: string;
    candidates?: Array<{ candidateEmail: string; candidateName: string }>;
  }): Promise<
    ApiSuccessResponse<{
      totalRequested: number;
      assignedCount: number;
      skippedCount: number;
      assigned: AssessmentAssignmentItem[];
      skipped: Array<{ candidateEmail: string; candidateName: string; reason: string }>;
    }>
  > {
    return apiClient.post('/assessments/assignments/bulk', data);
  },

  async downloadPasskeysFile(assessmentId: string, format: 'csv' | 'xlsx'): Promise<void> {
    const endpoint =
      format === 'xlsx'
        ? `/assessments/${assessmentId}/export-passkeys-xlsx`
        : `/assessments/${assessmentId}/export-passkeys`;
    const blob = (await apiClient.get(endpoint, { responseType: 'blob' })) as unknown as Blob;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `candidate-passkeys-${assessmentId}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async listAssignments(assessmentId?: string): Promise<ApiSuccessResponse<AssessmentAssignmentItem[]>> {
    return apiClient.get('/assessments/assignments', {
      params: assessmentId ? { assessmentId } : undefined,
    });
  },

  async listInvigilations(): Promise<ApiSuccessResponse<InvigilationSessionItem[]>> {
    return apiClient.get('/assessments/invigilations');
  },

  // Candidate Portal Endpoints
  async candidateLogin(data: {
    candidateEmail: string;
    accessPasscode: string;
  }): Promise<ApiSuccessResponse<CandidateExamViewData>> {
    return apiClient.post('/assessments/portal/login', data);
  },

  async sendHeartbeat(
    assignmentId: string,
    data: {
      cameraStatus: 'GRANTED' | 'DENIED' | 'DISCONNECTED';
      violationNote?: string;
    }
  ): Promise<ApiSuccessResponse<InvigilationSessionItem>> {
    return apiClient.post(`/assessments/portal/heartbeat/${assignmentId}`, data);
  },

  async submitExam(
    assignmentId: string,
    data: CandidateSubmitInput
  ): Promise<ApiSuccessResponse<CandidateResultViewData>> {
    return apiClient.post(`/assessments/portal/submit/${assignmentId}`, data);
  },

  // Challenge 5 & 6: Results & Merit
  async listAllEvaluations(): Promise<ApiSuccessResponse<any[]>> {
    return apiClient.get('/assessments/evaluations');
  },

  async listResults(assessmentId: string): Promise<ApiSuccessResponse<AdminAssessmentResultItem[]>> {
    return apiClient.get(`/assessments/${assessmentId}/results`);
  },

  async selectTopCandidates(
    assessmentId: string,
    data: { topN?: number; candidateEmails?: string[] }
  ): Promise<ApiSuccessResponse<{ selectedCount: number; selectedEmails: string[] }>> {
    return apiClient.post(`/assessments/${assessmentId}/select`, data);
  },

  async finalRecruit(
    assessmentId: string,
    data: { candidateEmails: string[] }
  ): Promise<ApiSuccessResponse<{ recruitedCount: number; accountsProvisioned: any[] }>> {
    return apiClient.post(`/assessments/${assessmentId}/final-recruit`, data);
  },

  // Challenge 8: Candidate Applications & Intake
  async listApplications(): Promise<ApiSuccessResponse<CandidateApplicationItem[]>> {
    return apiClient.get('/assessments/applications');
  },

  async screenApplication(
    applicationId: string,
    data: { status: string; screeningNotes?: string }
  ): Promise<ApiSuccessResponse<CandidateApplicationItem>> {
    return apiClient.patch(`/assessments/applications/${applicationId}/screen`, data);
  },

  // WebRTC Live Signaling Endpoints
  async getIceConfig(): Promise<ApiSuccessResponse<{ iceServers: RTCIceServer[] }>> {
    return apiClient.get('/assessments/webrtc/ice-config');
  },

  async joinSignaling(
    assignmentId: string,
    data: { peerType: 'CANDIDATE' | 'EXAMINER'; peerId: string; candidateEmail?: string }
  ): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/assessments/webrtc/join/${assignmentId}`, data);
  },

  async postSignalingMessage(
    assignmentId: string,
    data: { senderType: 'CANDIDATE' | 'EXAMINER'; senderId: string; type: string; payload?: any }
  ): Promise<ApiSuccessResponse<any>> {
    return apiClient.post(`/assessments/webrtc/message/${assignmentId}`, data);
  },

  async pollSignalingMessages(
    assignmentId: string,
    params: { recipientType: 'CANDIDATE' | 'EXAMINER'; since?: number }
  ): Promise<ApiSuccessResponse<any[]>> {
    return apiClient.get(`/assessments/webrtc/messages/${assignmentId}`, { params });
  },

  async getDriveShortlisted(driveId: string): Promise<ApiSuccessResponse<any>> {
    return apiClient.get(`/recruitment/drives/${driveId}/shortlisted-candidates`);
  },
};




