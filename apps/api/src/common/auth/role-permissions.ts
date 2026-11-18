import { Permissions, type Permission } from './permissions.js';
import { Roles, type Role } from './roles.js';

/**
 * Base Role-Permission Matrix.
 * Defines the static permission grant mapping for each of the four locked roles.
 * Denies by default: if a permission is not present in the role's set, it is denied.
 */
export const ROLE_PERMISSIONS: Readonly<Record<Role, ReadonlySet<Permission>>> = {
  [Roles.ADMIN]: new Set<Permission>([
    // Users
    Permissions.USERS_PROFILE_VIEW_OWN,
    Permissions.USERS_PROFILE_UPDATE_OWN,
    Permissions.USERS_VIEW_ALL,
    Permissions.USERS_VIEW_ASSIGNED,
    Permissions.USERS_CREATE,
    Permissions.USERS_UPDATE,
    Permissions.USERS_SUSPEND,
    Permissions.USERS_DEACTIVATE,
    Permissions.USERS_ROLE_ASSIGN,
    Permissions.USERS_ROLE_REVOKE,
    Permissions.USERS_ACCESS_RESET,
    Permissions.USERS_SECURITY_LOGS_VIEW,

    // Teams
    Permissions.TEAMS_CREATE,
    Permissions.TEAMS_VIEW_ALL,
    Permissions.TEAMS_VIEW_ASSIGNED,
    Permissions.TEAMS_UPDATE,
    Permissions.TEAMS_ARCHIVE,
    Permissions.TEAMS_DELETE,
    Permissions.TEAMS_MEMBERS_ADD,
    Permissions.TEAMS_MEMBERS_REMOVE,
    Permissions.TEAMS_MENTOR_ASSIGN,
    Permissions.TEAMS_MEMBERSHIP_HISTORY_VIEW,

    // Projects
    Permissions.PROJECTS_CREATE,
    Permissions.PROJECTS_VIEW_ALL,
    Permissions.PROJECTS_VIEW_ASSIGNED,
    Permissions.PROJECTS_UPDATE,
    Permissions.PROJECTS_ARCHIVE,
    Permissions.PROJECTS_DELETE,
    Permissions.PROJECTS_MEMBERS_ASSIGN,
    Permissions.PROJECTS_MEMBERS_REMOVE,
    Permissions.PROJECTS_HISTORY_VIEW,
    Permissions.PROJECTS_PERFORMANCE_VIEW,

    // Tasks & Milestones
    Permissions.MILESTONES_CREATE,
    Permissions.MILESTONES_VIEW,
    Permissions.MILESTONES_UPDATE,
    Permissions.MILESTONES_DELETE,
    Permissions.TASKS_CREATE,
    Permissions.TASKS_VIEW_ALL,
    Permissions.TASKS_VIEW_ASSIGNED,
    Permissions.TASKS_UPDATE,
    Permissions.TASKS_ARCHIVE,
    Permissions.TASKS_DELETE,
    Permissions.TASKS_ASSIGN,
    Permissions.TASKS_STATUS_UPDATE,
    Permissions.TASKS_SUBMISSION_REVIEW,
    Permissions.TASKS_APPROVE,
    Permissions.TASKS_CHANGES_REQUEST,
    Permissions.TASKS_HISTORY_VIEW,
    Permissions.TASKS_COMMENT,

    // Performance & Feedback
    Permissions.PERFORMANCE_LIVE_TRACKING_OWN,
    Permissions.PERFORMANCE_LIVE_TRACKING_ASSIGNED,
    Permissions.PERFORMANCE_LIVE_TRACKING_ALL,
    Permissions.PERFORMANCE_HISTORY_VIEW_OWN,
    Permissions.PERFORMANCE_HISTORY_VIEW_ASSIGNED,
    Permissions.PERFORMANCE_HISTORY_VIEW_ALL_DEV,
    Permissions.PERFORMANCE_HISTORY_VIEW_MENTOR,
    Permissions.FEEDBACK_GIVE,
    Permissions.FEEDBACK_VIEW_OWN,
    Permissions.FEEDBACK_VIEW_ASSIGNED,

    // Assessments
    Permissions.ASSESSMENTS_CREATE,
    Permissions.ASSESSMENTS_EDIT,
    Permissions.ASSESSMENTS_PUBLISH,
    Permissions.ASSESSMENTS_VERSION_CREATE,
    Permissions.ASSESSMENTS_QUESTION_BANK_MANAGE,
    Permissions.ASSESSMENTS_ANSWER_KEY_VIEW,
    Permissions.ASSESSMENTS_CANDIDATE_ASSIGN,
    Permissions.ASSESSMENTS_RESPONSES_VIEW,
    Permissions.ASSESSMENTS_EXAM_MONITOR,
    Permissions.ASSESSMENTS_EXAM_CONTROL,
    Permissions.ASSESSMENTS_EVALUATE,
    Permissions.ASSESSMENTS_RESULTS_APPROVE,
    Permissions.ASSESSMENTS_RESULTS_PUBLISH,
    Permissions.ASSESSMENTS_RESULTS_VIEW_PUBLISHED,

    // Candidates & Interviews
    Permissions.CANDIDATES_CREATE,
    Permissions.CANDIDATES_VIEW_ALL,
    Permissions.CANDIDATES_VIEW_ASSIGNED,
    Permissions.INTERVIEWS_SCHEDULE,
    Permissions.INTERVIEWS_CONDUCT_ASSIGNED,
    Permissions.INTERVIEWS_SCORECARD_SUBMIT,
    Permissions.INTERVIEWS_SCORECARD_VIEW_ALL,
    Permissions.INTERVIEWS_SCORECARD_VIEW_ASSIGNED,
    Permissions.INTERVIEWS_DECISION_PUBLISH,

    // Reports & Analytics
    Permissions.ANALYTICS_LEADERBOARDS_VIEW,
    Permissions.ANALYTICS_LEADERBOARDS_MANAGE,
    Permissions.REPORTS_ORGANIZATION_EXPORT,
    Permissions.REPORTS_ASSIGNED_TEAM_EXPORT,
    Permissions.REPORTS_PERSONAL_EXPORT,

    // Documents
    Permissions.DOCUMENTS_PERSONAL_UPLOAD,
    Permissions.DOCUMENTS_PERSONAL_VIEW,
    Permissions.DOCUMENTS_PERSONAL_DELETE,
    Permissions.DOCUMENTS_PROJECT_UPLOAD,
    Permissions.DOCUMENTS_PROJECT_VIEW,
    Permissions.DOCUMENTS_TEAM_VIEW,
    Permissions.DOCUMENTS_CANDIDATE_RESUME_VIEW,
    Permissions.DOCUMENTS_INTERVIEW_ATTACHMENT_VIEW,
    Permissions.DOCUMENTS_DELETE_ANY,
    Permissions.DOCUMENTS_DOWNLOAD_URL_GENERATE,

    // Notifications & Audit
    Permissions.NOTIFICATIONS_VIEW_OWN,
    Permissions.NOTIFICATIONS_MANAGE_OWN,
    Permissions.NOTIFICATIONS_SYSTEM_SEND,
    Permissions.AUDIT_LOGS_VIEW,
  ]),

  [Roles.MENTOR]: new Set<Permission>([
    // Users (Scoped to assigned)
    Permissions.USERS_PROFILE_VIEW_OWN,
    Permissions.USERS_PROFILE_UPDATE_OWN,
    Permissions.USERS_VIEW_ASSIGNED,

    // Teams (Scoped to assigned)
    Permissions.TEAMS_VIEW_ASSIGNED,
    Permissions.TEAMS_MEMBERS_ADD,
    Permissions.TEAMS_MEMBERS_REMOVE,
    Permissions.TEAMS_MEMBERSHIP_HISTORY_VIEW,

    // Projects (Scoped to assigned)
    Permissions.PROJECTS_VIEW_ASSIGNED,
    Permissions.PROJECTS_CREATE,
    Permissions.PROJECTS_UPDATE,
    Permissions.PROJECTS_MEMBERS_ASSIGN,
    Permissions.PROJECTS_HISTORY_VIEW,
    Permissions.PROJECTS_PERFORMANCE_VIEW,

    // Tasks & Milestones
    Permissions.MILESTONES_CREATE,
    Permissions.MILESTONES_VIEW,
    Permissions.MILESTONES_UPDATE,
    Permissions.TASKS_CREATE,
    Permissions.TASKS_VIEW_ASSIGNED,
    Permissions.TASKS_UPDATE,
    Permissions.TASKS_ASSIGN,
    Permissions.TASKS_STATUS_UPDATE,
    Permissions.TASKS_SUBMISSION_REVIEW,
    Permissions.TASKS_APPROVE,
    Permissions.TASKS_CHANGES_REQUEST,
    Permissions.TASKS_HISTORY_VIEW,
    Permissions.TASKS_COMMENT,

    // Performance & Feedback
    Permissions.PERFORMANCE_LIVE_TRACKING_OWN,
    Permissions.PERFORMANCE_LIVE_TRACKING_ASSIGNED,
    Permissions.PERFORMANCE_HISTORY_VIEW_OWN,
    Permissions.PERFORMANCE_HISTORY_VIEW_ASSIGNED,
    Permissions.FEEDBACK_GIVE,
    Permissions.FEEDBACK_VIEW_OWN,
    Permissions.FEEDBACK_VIEW_ASSIGNED,

    // Assessments (When assigned as examiner)
    Permissions.ASSESSMENTS_RESPONSES_VIEW,
    Permissions.ASSESSMENTS_EXAM_MONITOR,
    Permissions.ASSESSMENTS_EXAM_CONTROL,
    Permissions.ASSESSMENTS_EVALUATE,
    Permissions.ASSESSMENTS_RESULTS_VIEW_PUBLISHED,

    // Interviews (When assigned as interviewer)
    Permissions.CANDIDATES_VIEW_ASSIGNED,
    Permissions.INTERVIEWS_CONDUCT_ASSIGNED,
    Permissions.INTERVIEWS_SCORECARD_SUBMIT,
    Permissions.INTERVIEWS_SCORECARD_VIEW_ASSIGNED,

    // Reports
    Permissions.ANALYTICS_LEADERBOARDS_VIEW,
    Permissions.REPORTS_ASSIGNED_TEAM_EXPORT,
    Permissions.REPORTS_PERSONAL_EXPORT,

    // Documents
    Permissions.DOCUMENTS_PERSONAL_UPLOAD,
    Permissions.DOCUMENTS_PERSONAL_VIEW,
    Permissions.DOCUMENTS_PERSONAL_DELETE,
    Permissions.DOCUMENTS_PROJECT_UPLOAD,
    Permissions.DOCUMENTS_PROJECT_VIEW,
    Permissions.DOCUMENTS_TEAM_VIEW,
    Permissions.DOCUMENTS_CANDIDATE_RESUME_VIEW,
    Permissions.DOCUMENTS_INTERVIEW_ATTACHMENT_VIEW,
    Permissions.DOCUMENTS_DOWNLOAD_URL_GENERATE,

    // Notifications
    Permissions.NOTIFICATIONS_VIEW_OWN,
    Permissions.NOTIFICATIONS_MANAGE_OWN,
  ]),

  [Roles.DEVELOPER]: new Set<Permission>([
    // Users (Own profile only)
    Permissions.USERS_PROFILE_VIEW_OWN,
    Permissions.USERS_PROFILE_UPDATE_OWN,

    // Teams (Own membership view)
    Permissions.TEAMS_VIEW_ASSIGNED,
    Permissions.TEAMS_MEMBERSHIP_HISTORY_VIEW,

    // Projects (Assigned/participated only)
    Permissions.PROJECTS_VIEW_ASSIGNED,
    Permissions.PROJECTS_HISTORY_VIEW,
    Permissions.PROJECTS_PERFORMANCE_VIEW,

    // Tasks (Assigned tasks)
    Permissions.MILESTONES_VIEW,
    Permissions.TASKS_VIEW_ASSIGNED,
    Permissions.TASKS_STATUS_UPDATE,
    Permissions.TASKS_WORK_SUBMIT,
    Permissions.TASKS_HISTORY_VIEW,
    Permissions.TASKS_COMMENT,

    // Performance (Own only)
    Permissions.PERFORMANCE_LIVE_TRACKING_OWN,
    Permissions.PERFORMANCE_HISTORY_VIEW_OWN,
    Permissions.FEEDBACK_VIEW_OWN,

    // Assessments (Published results only)
    Permissions.ASSESSMENTS_RESULTS_VIEW_PUBLISHED,

    // Reports
    Permissions.ANALYTICS_LEADERBOARDS_VIEW,
    Permissions.REPORTS_PERSONAL_EXPORT,

    // Documents
    Permissions.DOCUMENTS_PERSONAL_UPLOAD,
    Permissions.DOCUMENTS_PERSONAL_VIEW,
    Permissions.DOCUMENTS_PERSONAL_DELETE,
    Permissions.DOCUMENTS_PROJECT_VIEW,
    Permissions.DOCUMENTS_TEAM_VIEW,
    Permissions.DOCUMENTS_DOWNLOAD_URL_GENERATE,

    // Notifications
    Permissions.NOTIFICATIONS_VIEW_OWN,
    Permissions.NOTIFICATIONS_MANAGE_OWN,
  ]),

  [Roles.CANDIDATE]: new Set<Permission>([
    // Profile
    Permissions.USERS_PROFILE_VIEW_OWN,
    Permissions.USERS_PROFILE_UPDATE_OWN,

    // Candidate details
    Permissions.CANDIDATES_VIEW_OWN,

    // Assessments & Exam (Own attempt only)
    Permissions.ASSESSMENTS_EXAM_START,
    Permissions.ASSESSMENTS_RESPONSES_SUBMIT,
    Permissions.ASSESSMENTS_RESULTS_VIEW_PUBLISHED,

    // Documents
    Permissions.DOCUMENTS_PERSONAL_UPLOAD,
    Permissions.DOCUMENTS_PERSONAL_VIEW,
    Permissions.DOCUMENTS_PERSONAL_DELETE,
    Permissions.DOCUMENTS_DOWNLOAD_URL_GENERATE,

    // Notifications
    Permissions.NOTIFICATIONS_VIEW_OWN,
    Permissions.NOTIFICATIONS_MANAGE_OWN,
  ]),
};

/**
 * Check if a role possesses a specific permission in the static matrix.
 */
export function roleHasPermission(role: Role, permission: Permission): boolean {
  const rolePerms = ROLE_PERMISSIONS[role];
  return rolePerms !== undefined && rolePerms.has(permission);
}

