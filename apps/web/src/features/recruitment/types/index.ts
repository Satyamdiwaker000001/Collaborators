export interface RecruitmentDrive {
  id: string;
  name: string;
  description: string | null;
  status: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';
  opens_at: string | null;
  closes_at: string | null;
  created_at: string;
  updated_at: string;
  created_by: string;
  _count?: {
    applications: number;
  };
}

export interface CandidateSkill {
  id: string;
  candidate_id: string;
  skill_id: string;
  proficiency: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
  skills?: {
    id: string;
    name: string;
  };
}

export interface CandidateFile {
  id: string;
  candidate_id: string;
  file_kind: string;
  storage_bucket: string;
  storage_path: string;
  original_filename: string;
  mime_type: string;
  size_bytes: string | number;
  created_at: string;
}

export interface Candidate {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  created_at: string;
  updated_at: string;
  candidate_skills?: CandidateSkill[];
  candidate_files?: CandidateFile[];
}

export interface ApplicationItem {
  id: string;
  drive_id: string;
  candidate_id: string;
  status:
    | 'SUBMITTED'
    | 'UNDER_REVIEW'
    | 'SHORTLISTED'
    | 'REJECTED'
    | 'WITHDRAWN'
    | 'ASSESSMENT_PENDING'
    | 'ASSESSMENT_COMPLETED'
    | 'SELECTED'
    | 'NOT_SELECTED';
  cover_letter: string | null;
  submitted_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_notes: string | null;
  updated_at: string;
  candidates: Candidate;
  recruitment_drives?: RecruitmentDrive;
  assessment_assignments?: any[];
  selections?: {
    id: string;
    status: 'PROPOSED' | 'CONFIRMED' | 'DECLINED' | 'REVOKED';
    merit_rank?: number | null;
    selection_notes?: string | null;
    provisioning_records?: {
      id: string;
      status: 'PENDING' | 'SUCCESS' | 'FAILED';
      official_email: string;
      developer_code?: string | null;
    } | null;
  } | null;
}

export interface RecruitmentOverviewStats {
  totalApplications: number;
  underScreening: number;
  assessmentStage: number;
  selectedCandidates: number;
  activeDrives: number;
}
