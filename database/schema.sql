-- ==================== 001_foundation.sql ====================
create extension if not exists pgcrypto;
create extension if not exists citext;

create type public.internal_role as enum ('ADMIN','MENTOR','DEVELOPER');
create type public.account_status as enum ('ACTIVE','SUSPENDED','INACTIVE');
create type public.membership_status as enum ('ACTIVE','ALUMNI','INACTIVE');
create type public.team_status as enum ('ACTIVE','PAUSED','COMPLETED','ARCHIVED');
create type public.project_status as enum ('PLANNING','ACTIVE','ON_HOLD','COMPLETED','ARCHIVED');
create type public.phase_status as enum ('LOCKED','UNLOCKED','COMPLETED');
create type public.task_status as enum ('PENDING','IN_PROGRESS','SUBMITTED','REJECTED','VERIFIED','CANCELLED');
create type public.review_decision as enum ('APPROVED','REJECTED');
create type public.application_status as enum ('SUBMITTED','UNDER_REVIEW','SHORTLISTED','REJECTED','WITHDRAWN','ASSESSMENT_PENDING','ASSESSMENT_COMPLETED','SELECTED','NOT_SELECTED');
create type public.drive_status as enum ('DRAFT','OPEN','CLOSED','ARCHIVED');
create type public.assessment_status as enum ('DRAFT','PUBLISHED','CLOSED','ARCHIVED');
create type public.assignment_status as enum ('INVITED','READY','IN_PROGRESS','SUBMITTED','TIMED_OUT','DISQUALIFIED','CANCELLED');
create type public.attempt_status as enum ('IN_PROGRESS','SUBMITTED','TIMED_OUT','DISQUALIFIED','ABANDONED');
create type public.question_type as enum ('SINGLE_CHOICE','MULTIPLE_CHOICE','TEXT','CODE');
create type public.evaluation_status as enum ('PENDING','AUTO_EVALUATED','MANUAL_REVIEW','FINALIZED');
create type public.disqualification_mode as enum ('THRESHOLD','IMMEDIATE','MANUAL','HYBRID');
create type public.violation_class as enum ('QUALIFYING','TECHNICAL','INFORMATIONAL');
create type public.provisioning_status as enum ('PENDING','AUTH_CREATED','INTERNAL_LINKED','COMPENSATED','FAILED');
create type public.selection_status as enum ('PROPOSED','CONFIRMED','DECLINED','REVOKED');
create type public.document_category as enum ('PRD','BRD','SRS','USE_CASE','USE_CASE_DIAGRAM','WORKFLOW','DFD','ERD','DATABASE_DESIGN','API_DOCUMENTATION','FRONTEND_DOCUMENTATION','BACKEND_DOCUMENTATION','DEPLOYMENT_GUIDE','TESTING_DOCUMENTATION','USER_MANUAL','DEVELOPER_GUIDE','OTHER');

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;


-- ==================== 002_identity.sql ====================
-- Supabase Auth owns credentials. This table is internal application identity only.
create table public.users (
 id uuid primary key default gen_random_uuid(),
 auth_user_id uuid not null unique references auth.users(id) on delete restrict,
 developer_code text unique,
 email citext not null unique,
 full_name text not null,
 role public.internal_role not null,
 account_status public.account_status not null default 'ACTIVE',
 membership_status public.membership_status,
 phone text, avatar_path text, joined_at timestamptz, alumni_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint user_membership_role_ck check (
  (role='DEVELOPER' and membership_status is not null) or
  (role in ('ADMIN','MENTOR') and membership_status is null)),
 constraint user_alumni_ck check (
  (membership_status='ALUMNI' and alumni_at is not null) or membership_status is distinct from 'ALUMNI')
);
create index users_role_status_idx on public.users(role,account_status);
create index users_developer_membership_idx on public.users(membership_status) where role='DEVELOPER';
create trigger users_updated_at before update on public.users for each row execute function public.set_updated_at();

create table public.user_profiles (
 user_id uuid primary key references public.users(id) on delete restrict,
 bio text, github_url text, linkedin_url text, portfolio_url text,
 department text, academic_year text, graduation_year integer,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint graduation_year_ck check (graduation_year is null or graduation_year between 2000 and 2200)
);
create trigger user_profiles_updated_at before update on public.user_profiles for each row execute function public.set_updated_at();

create table public.user_role_history (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.users(id) on delete restrict,
 old_role public.internal_role, new_role public.internal_role not null,
 changed_by uuid references public.users(id) on delete restrict,
 reason text, changed_at timestamptz not null default now()
);


-- ==================== 003_teams.sql ====================
create table public.teams (
 id uuid primary key default gen_random_uuid(), name text not null, slug citext not null unique,
 description text, status public.team_status not null default 'ACTIVE',
 deadline timestamptz, created_by uuid not null references public.users(id) on delete restrict,
 archived_at timestamptz, created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint team_archive_ck check ((status='ARCHIVED' and archived_at is not null) or status<>'ARCHIVED')
);
create trigger teams_updated_at before update on public.teams for each row execute function public.set_updated_at();

create table public.team_members (
 id uuid primary key default gen_random_uuid(),
 team_id uuid not null references public.teams(id) on delete restrict,
 user_id uuid not null references public.users(id) on delete restrict,
 joined_at timestamptz not null default now(), left_at timestamptz,
 added_by uuid not null references public.users(id) on delete restrict, exit_reason text,
 created_at timestamptz not null default now(),
 unique(id,team_id), check(left_at is null or left_at>=joined_at)
);
-- Locked: only one current team membership per Developer. Old rows remain as history.
create unique index one_active_team_per_developer_uq on public.team_members(user_id) where left_at is null;
create index team_members_team_active_idx on public.team_members(team_id) where left_at is null;

create table public.mentor_assignments (
 id uuid primary key default gen_random_uuid(),
 team_id uuid not null references public.teams(id) on delete restrict,
 mentor_user_id uuid not null references public.users(id) on delete restrict,
 assigned_by uuid not null references public.users(id) on delete restrict,
 assigned_at timestamptz not null default now(), ended_at timestamptz,
 ended_by uuid references public.users(id) on delete restrict, reason text,
 check((ended_at is null and ended_by is null) or (ended_at is not null and ended_by is not null))
);
create unique index one_active_mentor_per_team_uq on public.mentor_assignments(team_id) where ended_at is null;

create table public.team_leader_assignments (
 id uuid primary key default gen_random_uuid(),
 team_id uuid not null references public.teams(id) on delete restrict,
 team_member_id uuid not null,
 assigned_by uuid not null references public.users(id) on delete restrict,
 assigned_at timestamptz not null default now(), revoked_at timestamptz,
 revoked_by uuid references public.users(id) on delete restrict, revocation_reason text,
 foreign key(team_member_id,team_id) references public.team_members(id,team_id) on delete restrict,
 check((revoked_at is null and revoked_by is null) or (revoked_at is not null and revoked_by is not null))
);
-- No single-active-leader constraint: that policy remains undecided.
-- Effective authority: not revoked + active membership/team + now() < teams.deadline.
create index team_leader_team_history_idx on public.team_leader_assignments(team_id,assigned_at desc);


-- ==================== 004_projects_and_tasks.sql ====================
create table public.projects (
 id uuid primary key default gen_random_uuid(), name text not null, slug citext not null unique,
 description text, status public.project_status not null default 'PLANNING',
 github_repository_url text, start_date date, target_end_date date, completed_at timestamptz,
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(target_end_date is null or start_date is null or target_end_date>=start_date)
);
create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();

create table public.project_team_assignments (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete restrict,
 team_id uuid not null references public.teams(id) on delete restrict,
 assigned_by uuid not null references public.users(id) on delete restrict,
 assigned_at timestamptz not null default now(), ended_at timestamptz,
 ended_by uuid references public.users(id) on delete restrict, change_reason text,
 check((ended_at is null and ended_by is null) or (ended_at is not null and ended_by is not null))
);
-- Locked: one active project per team AND one active team per project.
create unique index one_active_project_per_team_uq on public.project_team_assignments(team_id) where ended_at is null;
create unique index one_active_team_per_project_uq on public.project_team_assignments(project_id) where ended_at is null;
create index project_team_history_idx on public.project_team_assignments(project_id,assigned_at desc);

create table public.project_phases (
 id uuid primary key default gen_random_uuid(),
 project_id uuid not null references public.projects(id) on delete restrict,
 phase_key text not null, name text not null, sequence_no smallint not null check(sequence_no between 1 and 7),
 status public.phase_status not null default 'LOCKED', unlocked_at timestamptz,
 unlocked_by uuid references public.users(id) on delete restrict, completed_at timestamptz,
 unique(project_id,phase_key), unique(project_id,sequence_no),
 check((status='LOCKED' and unlocked_at is null) or (status<>'LOCKED' and unlocked_at is not null))
);

create table public.milestones (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete restrict,
 title text not null, description text, due_date date,
 status text not null default 'PENDING' check(status in ('PENDING','IN_PROGRESS','COMPLETED','CANCELLED')),
 completed_at timestamptz, created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger milestones_updated_at before update on public.milestones for each row execute function public.set_updated_at();

create table public.tasks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete restrict,
 phase_id uuid not null references public.project_phases(id) on delete restrict,
 title text not null, description text, status public.task_status not null default 'PENDING',
 priority text not null default 'MEDIUM' check(priority in ('LOW','MEDIUM','HIGH','URGENT')),
 due_at timestamptz, created_by uuid not null references public.users(id) on delete restrict,
 completed_at timestamptz, verified_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 unique(id,project_id)
);
create trigger tasks_updated_at before update on public.tasks for each row execute function public.set_updated_at();
create index tasks_project_phase_idx on public.tasks(project_id,phase_id);
create index tasks_status_due_idx on public.tasks(status,due_at);

create table public.task_assignments (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks(id) on delete restrict,
 developer_user_id uuid not null references public.users(id) on delete restrict,
 assigned_by uuid not null references public.users(id) on delete restrict,
 assigned_at timestamptz not null default now(), ended_at timestamptz,
 ended_by uuid references public.users(id) on delete restrict, reason text,
 check((ended_at is null and ended_by is null) or (ended_at is not null and ended_by is not null))
);
create unique index one_active_assignment_per_task_uq on public.task_assignments(task_id) where ended_at is null;
create index task_assignments_developer_idx on public.task_assignments(developer_user_id,assigned_at desc);

create table public.task_dependencies (
 task_id uuid not null references public.tasks(id) on delete restrict,
 depends_on_task_id uuid not null references public.tasks(id) on delete restrict,
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 primary key(task_id,depends_on_task_id), check(task_id<>depends_on_task_id)
);

create table public.task_submissions (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks(id) on delete restrict,
 submitted_by uuid not null references public.users(id) on delete restrict,
 submission_no integer not null check(submission_no>0), description text,
 repository_url text, commit_sha text, submitted_at timestamptz not null default now(),
 unique(task_id,submission_no)
);
create table public.task_reviews (
 id uuid primary key default gen_random_uuid(),
 submission_id uuid not null references public.task_submissions(id) on delete restrict,
 reviewer_user_id uuid not null references public.users(id) on delete restrict,
 decision public.review_decision not null, feedback text, reviewed_at timestamptz not null default now()
);
create index task_reviews_submission_idx on public.task_reviews(submission_id,reviewed_at desc);

create table public.task_comments (
 id uuid primary key default gen_random_uuid(), task_id uuid not null references public.tasks(id) on delete restrict,
 author_user_id uuid not null references public.users(id) on delete restrict,
 parent_comment_id uuid references public.task_comments(id) on delete restrict,
 body text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger task_comments_updated_at before update on public.task_comments for each row execute function public.set_updated_at();

create table public.project_documents (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete restrict,
 category public.document_category not null, title text not null,
 storage_bucket text not null default 'project-documents', storage_path text not null,
 version_no integer not null default 1 check(version_no>0),
 uploaded_by uuid not null references public.users(id) on delete restrict,
 uploaded_at timestamptz not null default now(),
 supersedes_document_id uuid references public.project_documents(id) on delete restrict,
 checksum_sha256 text, unique(project_id,category,version_no), unique(storage_bucket,storage_path)
);


-- ==================== 005_recruitment.sql ====================
create table public.recruitment_drives (
 id uuid primary key default gen_random_uuid(), name text not null, description text,
 status public.drive_status not null default 'DRAFT', opens_at timestamptz, closes_at timestamptz,
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(closes_at is null or opens_at is null or closes_at>opens_at)
);
create trigger recruitment_drives_updated_at before update on public.recruitment_drives for each row execute function public.set_updated_at();

-- Candidate identity is external: no FK to auth.users or public.users.
create table public.candidates (
 id uuid primary key default gen_random_uuid(), email citext not null unique,
 full_name text not null, phone text,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger candidates_updated_at before update on public.candidates for each row execute function public.set_updated_at();

create table public.candidate_educations (
 id uuid primary key default gen_random_uuid(), candidate_id uuid not null references public.candidates(id) on delete restrict,
 institution text not null, qualification text, field_of_study text,
 start_year integer, end_year integer, grade_text text,
 check((start_year is null or start_year between 1950 and 2200)
   and (end_year is null or end_year between 1950 and 2200)
   and (end_year is null or start_year is null or end_year>=start_year))
);
create table public.skills (id uuid primary key default gen_random_uuid(), name citext not null unique);
create table public.candidate_skills (
 candidate_id uuid not null references public.candidates(id) on delete restrict,
 skill_id uuid not null references public.skills(id) on delete restrict,
 proficiency text check(proficiency is null or proficiency in ('BEGINNER','INTERMEDIATE','ADVANCED')),
 primary key(candidate_id,skill_id)
);
create table public.candidate_files (
 id uuid primary key default gen_random_uuid(), candidate_id uuid not null references public.candidates(id) on delete restrict,
 file_kind text not null check(file_kind in ('RESUME','PORTFOLIO','OTHER')),
 storage_bucket text not null default 'candidate-private', storage_path text not null unique,
 original_filename text not null, mime_type text not null,
 size_bytes bigint not null check(size_bytes>0), uploaded_at timestamptz not null default now()
);

create table public.applications (
 id uuid primary key default gen_random_uuid(),
 drive_id uuid not null references public.recruitment_drives(id) on delete restrict,
 candidate_id uuid not null references public.candidates(id) on delete restrict,
 status public.application_status not null default 'SUBMITTED',
 cover_letter text, submitted_at timestamptz not null default now(),
 reviewed_by uuid references public.users(id) on delete restrict, reviewed_at timestamptz,
 review_notes text, updated_at timestamptz not null default now(),
 unique(drive_id,candidate_id)
);
create trigger applications_updated_at before update on public.applications for each row execute function public.set_updated_at();
create index applications_drive_status_idx on public.applications(drive_id,status,submitted_at);
create table public.application_status_history (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null references public.applications(id) on delete restrict,
 old_status public.application_status, new_status public.application_status not null,
 changed_by uuid references public.users(id) on delete restrict, note text,
 changed_at timestamptz not null default now()
);

create table public.interviews (
 id uuid primary key default gen_random_uuid(), application_id uuid not null references public.applications(id) on delete restrict,
 scheduled_at timestamptz, duration_minutes integer check(duration_minutes is null or duration_minutes>0),
 mode text check(mode is null or mode in ('ONLINE','IN_PERSON','PHONE')),
 location_or_url text, status text not null default 'SCHEDULED'
 check(status in ('SCHEDULED','COMPLETED','CANCELLED','NO_SHOW')),
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now()
);
create table public.interview_panel_members (
 interview_id uuid not null references public.interviews(id) on delete restrict,
 interviewer_user_id uuid not null references public.users(id) on delete restrict,
 primary key(interview_id,interviewer_user_id)
);
create table public.interview_feedback (
 id uuid primary key default gen_random_uuid(),
 interview_id uuid not null references public.interviews(id) on delete restrict,
 interviewer_user_id uuid not null references public.users(id) on delete restrict,
 rating numeric(4,2) check(rating is null or rating between 0 and 10),
 recommendation text check(recommendation is null or recommendation in ('STRONG_YES','YES','HOLD','NO')),
 feedback text, submitted_at timestamptz not null default now(),
 unique(interview_id,interviewer_user_id)
);


-- ==================== 006_assessment_design.sql ====================
create table public.assessments (
 id uuid primary key default gen_random_uuid(), title text not null, description text,
 status public.assessment_status not null default 'DRAFT',
 duration_minutes integer not null check(duration_minutes>0),
 passing_percentage numeric(5,2) check(passing_percentage is null or passing_percentage between 0 and 100),
 total_marks numeric(12,4) not null default 0 check(total_marks>=0),
 created_by uuid not null references public.users(id) on delete restrict,
 published_at timestamptz, closes_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger assessments_updated_at before update on public.assessments for each row execute function public.set_updated_at();

create table public.assessment_sections (
 id uuid primary key default gen_random_uuid(),
 assessment_id uuid not null references public.assessments(id) on delete restrict,
 title text not null, sequence_no integer not null check(sequence_no>0),
 unique(assessment_id,sequence_no)
);
create table public.assessment_questions (
 id uuid primary key default gen_random_uuid(),
 assessment_id uuid not null references public.assessments(id) on delete restrict,
 section_id uuid references public.assessment_sections(id) on delete restrict,
 question_type public.question_type not null, prompt text not null,
 sequence_no integer not null check(sequence_no>0),
 positive_marks numeric(12,4) not null default 0 check(positive_marks>=0),
 negative_marks numeric(12,4) not null default 0 check(negative_marks>=0),
 is_required boolean not null default true,
 code_language text, time_limit_ms integer check(time_limit_ms is null or time_limit_ms>0),
 memory_limit_mb integer check(memory_limit_mb is null or memory_limit_mb>0),
 created_at timestamptz not null default now(),
 unique(assessment_id,sequence_no),
 unique(id,assessment_id),
 check(question_type='CODE' or (code_language is null and time_limit_ms is null and memory_limit_mb is null))
);
create index assessment_questions_order_idx on public.assessment_questions(assessment_id,sequence_no);

create table public.question_options (
 id uuid primary key default gen_random_uuid(),
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 option_key text not null, option_text text not null,
 sequence_no integer not null check(sequence_no>0),
 unique(question_id,option_key), unique(question_id,sequence_no), unique(id,question_id)
);

create table public.answer_keys (
 question_id uuid primary key references public.assessment_questions(id) on delete restrict,
 expected_text_answer text, evaluation_rubric jsonb,
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger answer_keys_updated_at before update on public.answer_keys for each row execute function public.set_updated_at();
create table public.answer_key_options (
 question_id uuid not null references public.answer_keys(question_id) on delete restrict,
 option_id uuid not null,
 primary key(question_id,option_id),
 foreign key(option_id,question_id) references public.question_options(id,question_id) on delete restrict
);

create table public.coding_test_cases (
 id uuid primary key default gen_random_uuid(),
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 sequence_no integer not null check(sequence_no>0),
 input_data text not null, expected_output text not null,
 is_hidden boolean not null default true,
 weight numeric(12,4) not null default 1 check(weight>=0),
 unique(question_id,sequence_no)
);


-- ==================== 007_assessment_attempts.sql ====================
create table public.assessment_assignments (
 id uuid primary key default gen_random_uuid(),
 assessment_id uuid not null references public.assessments(id) on delete restrict,
 application_id uuid not null references public.applications(id) on delete restrict,
 status public.assignment_status not null default 'INVITED',
 invitation_sent_at timestamptz, access_passcode_hash text,
 starts_at timestamptz, expires_at timestamptz,
 assigned_by uuid not null references public.users(id) on delete restrict,
 assigned_at timestamptz not null default now(),
 unique(assessment_id,application_id),
 check(expires_at is null or starts_at is null or expires_at>starts_at)
);
create index assessment_assignment_app_idx on public.assessment_assignments(application_id);
create index assessment_assignment_status_idx on public.assessment_assignments(assessment_id,status);

create table public.assessment_policy_snapshots (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null references public.assessment_assignments(id) on delete restrict,
 policy_version integer not null, policy_snapshot jsonb not null,
 frozen_at timestamptz not null default now(),
 unique(assignment_id,policy_version)
);

create table public.assessment_attempts (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null references public.assessment_assignments(id) on delete restrict,
 attempt_no integer not null check(attempt_no>0),
 status public.attempt_status not null default 'IN_PROGRESS',
 started_at timestamptz not null default now(), deadline_at timestamptz not null,
 submitted_at timestamptz, disqualified_at timestamptz, disqualification_reason text,
 triggering_violation_event_id uuid,
 policy_snapshot_id uuid references public.assessment_policy_snapshots(id) on delete restrict,
 last_heartbeat_at timestamptz,
 unique(assignment_id,attempt_no),
 check(status<>'DISQUALIFIED' or disqualified_at is not null),
 check(status not in ('SUBMITTED','TIMED_OUT') or submitted_at is not null)
);
create unique index one_live_attempt_per_assignment_uq on public.assessment_attempts(assignment_id)
 where status='IN_PROGRESS';

create table public.candidate_answers (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null references public.assessment_attempts(id) on delete restrict,
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 text_answer text, code_answer text, language text,
 saved_at timestamptz not null default now(),
 unique(attempt_id,question_id)
);
create table public.candidate_answer_options (
 answer_id uuid not null references public.candidate_answers(id) on delete restrict,
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 option_id uuid not null,
 primary key(answer_id,option_id),
 foreign key(option_id,question_id) references public.question_options(id,question_id) on delete restrict
);

create table public.code_execution_records (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null references public.assessment_attempts(id) on delete restrict,
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 language text not null, source_code text not null,
 execution_status text not null check(execution_status in ('QUEUED','RUNNING','COMPLETED','FAILED','CANCELLED')),
 result_summary jsonb, started_at timestamptz, finished_at timestamptz,
 created_at timestamptz not null default now()
);

create table public.assessment_submissions (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null unique references public.assessment_attempts(id) on delete restrict,
 submitted_at timestamptz not null default now(), submission_payload_hash text not null
);
create table public.assessment_results (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null unique references public.assessment_attempts(id) on delete restrict,
 evaluation_status public.evaluation_status not null default 'PENDING',
 maximum_marks numeric(12,4) not null check(maximum_marks>=0),
 obtained_marks numeric(12,4) not null check(obtained_marks>=0),
 percentage numeric(7,4) check(percentage is null or percentage between 0 and 100),
 passed boolean, evaluated_at timestamptz, finalized_at timestamptz,
 evaluator_user_id uuid references public.users(id) on delete restrict,
 created_at timestamptz not null default now(),
 check(obtained_marks<=maximum_marks or maximum_marks=0)
);
create table public.assessment_question_results (
 id uuid primary key default gen_random_uuid(),
 result_id uuid not null references public.assessment_results(id) on delete restrict,
 question_id uuid not null references public.assessment_questions(id) on delete restrict,
 awarded_marks numeric(12,4) not null, is_correct boolean, evaluation_note text,
 unique(result_id,question_id)
);


-- ==================== 008_invigilation_and_policy.sql ====================
create table public.disqualification_policies (
 id uuid primary key default gen_random_uuid(),
 assessment_id uuid not null unique references public.assessments(id) on delete restrict,
 mode public.disqualification_mode not null,
 threshold integer check(threshold is null or threshold>0),
 policy_version integer not null default 1 check(policy_version>0),
 manual_review_enabled boolean not null default false,
 created_by uuid not null references public.users(id) on delete restrict,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check((mode in ('THRESHOLD','HYBRID') and threshold is not null)
    or (mode in ('IMMEDIATE','MANUAL') and threshold is null))
);
create trigger disqualification_policies_updated_at before update on public.disqualification_policies
 for each row execute function public.set_updated_at();

create table public.disqualification_immediate_event_types (
 policy_id uuid not null references public.disqualification_policies(id) on delete restrict,
 event_type text not null, primary key(policy_id,event_type)
);
create table public.disqualification_qualifying_event_types (
 policy_id uuid not null references public.disqualification_policies(id) on delete restrict,
 event_type text not null, primary key(policy_id,event_type)
);

create table public.invigilation_sessions (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null unique references public.assessment_attempts(id) on delete restrict,
 camera_status text not null default 'UNKNOWN'
  check(camera_status in ('UNKNOWN','GRANTED','DENIED','DISCONNECTED')),
 connection_status text not null default 'NEW'
  check(connection_status in ('NEW','CONNECTING','CONNECTED','DISCONNECTED','FAILED','CLOSED')),
 started_at timestamptz not null default now(), ended_at timestamptz,
 last_heartbeat_at timestamptz,
 examiner_user_id uuid references public.users(id) on delete restrict
);

create table public.violation_events (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null references public.assessment_attempts(id) on delete restrict,
 idempotency_key text not null, event_type text not null,
 classification public.violation_class not null,
 severity text not null check(severity in ('LOW','MEDIUM','HIGH','CRITICAL')),
 client_occurred_at timestamptz, received_at timestamptz not null default now(),
 event_payload jsonb not null default '{}'::jsonb,
 counted_for_threshold boolean not null default false,
 post_disqualification boolean not null default false,
 unique(attempt_id,idempotency_key)
);
create index violation_attempt_time_idx on public.violation_events(attempt_id,received_at);
create index violation_counted_idx on public.violation_events(attempt_id) where counted_for_threshold;

alter table public.assessment_attempts add constraint attempt_trigger_event_fk
 foreign key(triggering_violation_event_id) references public.violation_events(id) on delete restrict;

create table public.disqualification_records (
 id uuid primary key default gen_random_uuid(),
 attempt_id uuid not null unique references public.assessment_attempts(id) on delete restrict,
 policy_id uuid references public.disqualification_policies(id) on delete restrict,
 triggering_event_id uuid references public.violation_events(id) on delete restrict,
 reason text not null, decided_by uuid references public.users(id) on delete restrict,
 decision_type text not null check(decision_type in ('AUTOMATIC_THRESHOLD','AUTOMATIC_IMMEDIATE','MANUAL')),
 disqualified_at timestamptz not null default now()
);


-- ==================== 009_candidate_sessions_selection.sql ====================
-- Candidate portal session is separate from Supabase Auth. Store only a hash of the bearer token.
create table public.candidate_portal_sessions (
 id uuid primary key default gen_random_uuid(),
 assessment_assignment_id uuid not null references public.assessment_assignments(id) on delete restrict,
 token_hash text not null unique,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 last_used_at timestamptz,
 check(expires_at>created_at),
 check(revoked_at is null or revoked_at>=created_at)
);
create index candidate_portal_sessions_assignment_idx
 on public.candidate_portal_sessions(assessment_assignment_id,expires_at)
 where revoked_at is null;

create table public.selections (
 id uuid primary key default gen_random_uuid(),
 application_id uuid not null unique references public.applications(id) on delete restrict,
 status public.selection_status not null default 'PROPOSED',
 merit_rank integer check(merit_rank is null or merit_rank>0),
 selection_notes text,
 proposed_by uuid not null references public.users(id) on delete restrict,
 confirmed_by uuid references public.users(id) on delete restrict,
 proposed_at timestamptz not null default now(), confirmed_at timestamptz,
 check((status='CONFIRMED' and confirmed_by is not null and confirmed_at is not null) or status<>'CONFIRMED')
);
create index selections_status_rank_idx on public.selections(status,merit_rank);

create table public.provisioning_records (
 id uuid primary key default gen_random_uuid(),
 selection_id uuid not null unique references public.selections(id) on delete restrict,
 internal_user_id uuid unique references public.users(id) on delete restrict,
 supabase_auth_user_id uuid unique references auth.users(id) on delete restrict,
 official_email citext not null unique, developer_code text unique,
 status public.provisioning_status not null default 'PENDING',
 initiated_at timestamptz not null default now(), completed_at timestamptz,
 failure_code text, failure_detail text,
 idempotency_key text not null unique,
 created_by uuid not null references public.users(id) on delete restrict,
 check((status='INTERNAL_LINKED' and internal_user_id is not null
   and supabase_auth_user_id is not null and completed_at is not null)
   or status<>'INTERNAL_LINKED')
);
create index provisioning_status_idx on public.provisioning_records(status,initiated_at);


-- ==================== 010_communication_audit_performance.sql ====================
create table public.announcements (
 id uuid primary key default gen_random_uuid(), title text not null, body text not null,
 published_by uuid not null references public.users(id) on delete restrict,
 published_at timestamptz, archived_at timestamptz,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create trigger announcements_updated_at before update on public.announcements
 for each row execute function public.set_updated_at();

create table public.announcement_targets (
 id uuid primary key default gen_random_uuid(),
 announcement_id uuid not null references public.announcements(id) on delete restrict,
 target_type text not null check(target_type in ('ALL_USERS','ROLE','TEAM','USER','PROJECT')),
 role public.internal_role, team_id uuid references public.teams(id) on delete restrict,
 user_id uuid references public.users(id) on delete restrict,
 project_id uuid references public.projects(id) on delete restrict,
 check(
  (target_type='ALL_USERS' and role is null and team_id is null and user_id is null and project_id is null) or
  (target_type='ROLE' and role is not null and team_id is null and user_id is null and project_id is null) or
  (target_type='TEAM' and team_id is not null and role is null and user_id is null and project_id is null) or
  (target_type='USER' and user_id is not null and role is null and team_id is null and project_id is null) or
  (target_type='PROJECT' and project_id is not null and role is null and team_id is null and user_id is null)
 )
);

create table public.notices (
 id uuid primary key default gen_random_uuid(), title text not null, body text not null,
 category text, published_by uuid not null references public.users(id) on delete restrict,
 published_at timestamptz, expires_at timestamptz, archived_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.notice_targets (
 id uuid primary key default gen_random_uuid(),
 notice_id uuid not null references public.notices(id) on delete restrict,
 target_type text not null check(target_type in ('ALL_USERS','ROLE','TEAM','USER')),
 role public.internal_role, team_id uuid references public.teams(id) on delete restrict,
 user_id uuid references public.users(id) on delete restrict,
 check(
  (target_type='ALL_USERS' and role is null and team_id is null and user_id is null) or
  (target_type='ROLE' and role is not null and team_id is null and user_id is null) or
  (target_type='TEAM' and team_id is not null and role is null and user_id is null) or
  (target_type='USER' and user_id is not null and role is null and team_id is null)
 )
);

create table public.notifications (
 id uuid primary key default gen_random_uuid(),
 recipient_user_id uuid not null references public.users(id) on delete restrict,
 event_type text not null, title text not null, body text,
 resource_type text, resource_id uuid, deduplication_key text,
 read_at timestamptz, created_at timestamptz not null default now(),
 unique(recipient_user_id,deduplication_key)
);
create index notifications_unread_idx on public.notifications(recipient_user_id,created_at desc) where read_at is null;

create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 actor_user_id uuid references public.users(id) on delete restrict,
 action text not null, entity_type text not null, entity_id uuid,
 before_data jsonb, after_data jsonb, ip_address inet, user_agent text,
 occurred_at timestamptz not null default now()
);
create index audit_entity_history_idx on public.audit_logs(entity_type,entity_id,occurred_at desc);
create index audit_actor_history_idx on public.audit_logs(actor_user_id,occurred_at desc);

create table public.performance_snapshots (
 id uuid primary key default gen_random_uuid(),
 subject_type text not null check(subject_type in ('USER','TEAM','PROJECT')),
 subject_id uuid not null, period_start date not null, period_end date not null,
 verified_tasks_count integer not null default 0 check(verified_tasks_count>=0),
 assigned_tasks_count integer not null default 0 check(assigned_tasks_count>=0),
 on_time_completion_count integer not null default 0 check(on_time_completion_count>=0),
 performance_score numeric(10,4) not null default 0,
 calculated_at timestamptz not null default now(),
 check(period_end>=period_start),
 unique(subject_type,subject_id,period_start,period_end)
);
create index performance_leaderboard_idx on public.performance_snapshots(subject_type,period_end desc,performance_score desc);

create table public.achievements (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.users(id) on delete restrict,
 title text not null, description text,
 awarded_by uuid references public.users(id) on delete restrict,
 awarded_at timestamptz not null default now()
);
create table public.alumni_transitions (
 id uuid primary key default gen_random_uuid(),
 developer_user_id uuid not null references public.users(id) on delete restrict,
 transitioned_at timestamptz not null default now(), transition_reason text not null,
 triggered_by uuid references public.users(id) on delete restrict,
 previous_team_member_id uuid references public.team_members(id) on delete restrict,
 unique(developer_user_id)
);


-- ==================== 011_integrity_triggers.sql ====================
-- Enforce that a task phase belongs to the same project as its task.
create or replace function public.check_task_phase_project()
returns trigger language plpgsql as $$
begin
 if not exists (
   select 1 from public.project_phases p
   where p.id=new.phase_id and p.project_id=new.project_id
 ) then
   raise exception 'Task phase must belong to the same project';
 end if;
 return new;
end;
$$;
create trigger tasks_phase_project_guard before insert or update of phase_id,project_id
 on public.tasks for each row execute function public.check_task_phase_project();

-- Role-specific FK semantics: these cannot be expressed with a plain FK.
create or replace function public.check_team_member_is_developer()
returns trigger language plpgsql as $$
begin
 if not exists(select 1 from public.users u where u.id=new.user_id and u.role='DEVELOPER') then
   raise exception 'Only internal DEVELOPER users may join a team';
 end if;
 return new;
end;
$$;
create trigger team_members_developer_guard before insert or update of user_id
 on public.team_members for each row execute function public.check_team_member_is_developer();

create or replace function public.check_mentor_role()
returns trigger language plpgsql as $$
begin
 if not exists(select 1 from public.users u where u.id=new.mentor_user_id and u.role='MENTOR') then
   raise exception 'mentor_user_id must reference a MENTOR';
 end if;
 return new;
end;
$$;
create trigger mentor_role_guard before insert or update of mentor_user_id
 on public.mentor_assignments for each row execute function public.check_mentor_role();

create or replace function public.check_task_assignee_role()
returns trigger language plpgsql as $$
begin
 if not exists(select 1 from public.users u where u.id=new.developer_user_id and u.role='DEVELOPER') then
   raise exception 'Task assignee must be a DEVELOPER';
 end if;
 return new;
end;
$$;
create trigger task_assignee_role_guard before insert or update of developer_user_id
 on public.task_assignments for each row execute function public.check_task_assignee_role();


-- Automatically create the seven fixed SDLC phases for every new project.
create or replace function public.seed_project_sdlc_phases()
returns trigger language plpgsql as $$
begin
 insert into public.project_phases(project_id,phase_key,name,sequence_no,status,unlocked_at)
 values
  (new.id,'PLANNING','Planning',1,'UNLOCKED',now()),
  (new.id,'ANALYSIS','Analysis',2,'LOCKED',null),
  (new.id,'DESIGN','Design',3,'LOCKED',null),
  (new.id,'DEVELOPMENT','Development',4,'LOCKED',null),
  (new.id,'TESTING','Testing',5,'LOCKED',null),
  (new.id,'DEPLOYMENT','Deployment',6,'LOCKED',null),
  (new.id,'MAINTENANCE','Maintenance',7,'LOCKED',null);
 return new;
end;
$$;
create trigger projects_seed_sdlc_phases after insert on public.projects
for each row execute function public.seed_project_sdlc_phases();

-- A frozen assessment policy snapshot is immutable once written.
create or replace function public.reject_policy_snapshot_mutation()
returns trigger language plpgsql as $$
begin
 raise exception 'Assessment policy snapshots are immutable';
end;
$$;
create trigger policy_snapshot_immutable
before update or delete on public.assessment_policy_snapshots
for each row execute function public.reject_policy_snapshot_mutation();


-- ==================== 012_rls_and_privileges.sql ====================
-- Fail-closed baseline: enable RLS on every public table. No anon/authenticated
-- direct-table policies are granted by this migration.
do $$
declare t record;
begin
 for t in select tablename from pg_tables where schemaname='public'
 loop
   execute format('alter table public.%I enable row level security',t.tablename);
 end loop;
end $$;

revoke all on all tables in schema public from anon,authenticated;
revoke all on all sequences in schema public from anon,authenticated;
grant usage on schema public to anon,authenticated;

-- The trusted backend must use a server-only Supabase service-role credential or
-- a separately configured database role. Never expose service-role credentials to Vite.
