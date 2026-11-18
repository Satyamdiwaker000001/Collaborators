/**
 * Granular application permissions following the standard naming convention:
 * `module.resource.action`
 */
export const Permissions = {
  // User Management
  USERS_PROFILE_VIEW_OWN: 'users.profile.view_own',
  USERS_PROFILE_UPDATE_OWN: 'users.profile.update_own',
  USERS_VIEW_ALL: 'users.view_all',
  USERS_VIEW_ASSIGNED: 'users.view_assigned',
  USERS_CREATE: 'users.create',
  USERS_UPDATE: 'users.update',
  USERS_SUSPEND: 'users.suspend',
  USERS_DEACTIVATE: 'users.deactivate',
  USERS_ROLE_ASSIGN: 'users.role.assign',
  USERS_ROLE_REVOKE: 'users.role.revoke',
  USERS_ACCESS_RESET: 'users.access.reset',
  USERS_SECURITY_LOGS_VIEW: 'users.security_logs.view',

  // Team Management
  TEAMS_CREATE: 'teams.create',
  TEAMS_VIEW_ALL: 'teams.view_all',
  TEAMS_VIEW_ASSIGNED: 'teams.view_assigned',
  TEAMS_UPDATE: 'teams.update',
  TEAMS_ARCHIVE: 'teams.archive',
  TEAMS_DELETE: 'teams.delete',
  TEAMS_MEMBERS_ADD: 'teams.members.add',
  TEAMS_MEMBERS_REMOVE: 'teams.members.remove',
  TEAMS_MENTOR_ASSIGN: 'teams.mentor.assign',
  TEAMS_MEMBERSHIP_HISTORY_VIEW: 'teams.membership_history.view',

  // Project Management
  PROJECTS_CREATE: 'projects.create',
  PROJECTS_VIEW_ALL: 'projects.view_all',
  PROJECTS_VIEW_ASSIGNED: 'projects.view_assigned',
  PROJECTS_UPDATE: 'projects.update',
  PROJECTS_ARCHIVE: 'projects.archive',
  PROJECTS_DELETE: 'projects.delete',
  PROJECTS_MEMBERS_ASSIGN: 'projects.members.assign',
  PROJECTS_MEMBERS_REMOVE: 'projects.members.remove',
  PROJECTS_HISTORY_VIEW: 'projects.history.view',
  PROJECTS_PERFORMANCE_VIEW: 'projects.performance.view',

  // Milestones and Tasks
  MILESTONES_CREATE: 'milestones.create',
  MILESTONES_VIEW: 'milestones.view',
  MILESTONES_UPDATE: 'milestones.update',
  MILESTONES_DELETE: 'milestones.delete',
  TASKS_CREATE: 'tasks.create',
  TASKS_VIEW_ALL: 'tasks.view_all',
  TASKS_VIEW_ASSIGNED: 'tasks.view_assigned',
  TASKS_UPDATE: 'tasks.update',
  TASKS_ARCHIVE: 'tasks.archive',
  TASKS_DELETE: 'tasks.delete',
  TASKS_ASSIGN: 'tasks.assign',
  TASKS_STATUS_UPDATE: 'tasks.status.update',
  TASKS_WORK_SUBMIT: 'tasks.work.submit',
  TASKS_SUBMISSION_REVIEW: 'tasks.submission.review',
  TASKS_APPROVE: 'tasks.approve',
  TASKS_CHANGES_REQUEST: 'tasks.changes.request',
  TASKS_HISTORY_VIEW: 'tasks.history.view',
  TASKS_COMMENT: 'tasks.comment',

  // Reviews and Performance
  PERFORMANCE_LIVE_TRACKING_OWN: 'performance.live_tracking.view_own',
  PERFORMANCE_LIVE_TRACKING_ASSIGNED: 'performance.live_tracking.view_assigned',
  PERFORMANCE_LIVE_TRACKING_ALL: 'performance.live_tracking.view_all',
  PERFORMANCE_HISTORY_VIEW_OWN: 'performance.history.view_own',
  PERFORMANCE_HISTORY_VIEW_ASSIGNED: 'performance.history.view_assigned',
  PERFORMANCE_HISTORY_VIEW_ALL_DEV: 'performance.history.view_all_dev',
  PERFORMANCE_HISTORY_VIEW_MENTOR: 'performance.history.view_mentor',
  FEEDBACK_GIVE: 'feedback.give',
  FEEDBACK_VIEW_OWN: 'feedback.view_own',
  FEEDBACK_VIEW_ASSIGNED: 'feedback.view_assigned',

  // Assessments and Question Bank
  ASSESSMENTS_CREATE: 'assessments.create',
  ASSESSMENTS_EDIT: 'assessments.edit',
  ASSESSMENTS_PUBLISH: 'assessments.publish',
  ASSESSMENTS_VERSION_CREATE: 'assessments.version.create',
  ASSESSMENTS_QUESTION_BANK_MANAGE: 'assessments.question_bank.manage',
  ASSESSMENTS_ANSWER_KEY_VIEW: 'assessments.answer_key.view',
  ASSESSMENTS_CANDIDATE_ASSIGN: 'assessments.candidate.assign',
  ASSESSMENTS_RESPONSES_VIEW: 'assessments.responses.view',
  ASSESSMENTS_RESPONSES_SUBMIT: 'assessments.responses.submit',
  ASSESSMENTS_EXAM_START: 'assessments.exam.start',
  ASSESSMENTS_EXAM_MONITOR: 'assessments.exam.monitor',
  ASSESSMENTS_EXAM_CONTROL: 'assessments.exam.control',
  ASSESSMENTS_EVALUATE: 'assessments.evaluate',
  ASSESSMENTS_RESULTS_APPROVE: 'assessments.results.approve',
  ASSESSMENTS_RESULTS_PUBLISH: 'assessments.results.publish',
  ASSESSMENTS_RESULTS_VIEW_PUBLISHED: 'assessments.results.view_published',

  // Candidate and Interview Management
  CANDIDATES_CREATE: 'candidates.create',
  CANDIDATES_VIEW_ALL: 'candidates.view_all',
  CANDIDATES_VIEW_ASSIGNED: 'candidates.view_assigned',
  CANDIDATES_VIEW_OWN: 'candidates.view_own',
  INTERVIEWS_SCHEDULE: 'interviews.schedule',
  INTERVIEWS_CONDUCT_ASSIGNED: 'interviews.conduct_assigned',
  INTERVIEWS_SCORECARD_SUBMIT: 'interviews.scorecard.submit',
  INTERVIEWS_SCORECARD_VIEW_ALL: 'interviews.scorecard.view_all',
  INTERVIEWS_SCORECARD_VIEW_ASSIGNED: 'interviews.scorecard.view_assigned',
  INTERVIEWS_DECISION_PUBLISH: 'interviews.decision.publish',

  // Reports and Analytics
  ANALYTICS_LEADERBOARDS_VIEW: 'analytics.leaderboards.view',
  ANALYTICS_LEADERBOARDS_MANAGE: 'analytics.leaderboards.manage',
  REPORTS_ORGANIZATION_EXPORT: 'reports.organization.export',
  REPORTS_ASSIGNED_TEAM_EXPORT: 'reports.assigned_team.export',
  REPORTS_PERSONAL_EXPORT: 'reports.personal.export',

  // Documents
  DOCUMENTS_PERSONAL_UPLOAD: 'documents.personal.upload',
  DOCUMENTS_PERSONAL_VIEW: 'documents.personal.view',
  DOCUMENTS_PERSONAL_DELETE: 'documents.personal.delete',
  DOCUMENTS_PROJECT_UPLOAD: 'documents.project.upload',
  DOCUMENTS_PROJECT_VIEW: 'documents.project.view',
  DOCUMENTS_TEAM_VIEW: 'documents.team.view',
  DOCUMENTS_CANDIDATE_RESUME_VIEW: 'documents.candidate_resume.view',
  DOCUMENTS_INTERVIEW_ATTACHMENT_VIEW: 'documents.interview_attachment.view',
  DOCUMENTS_DELETE_ANY: 'documents.delete_any',
  DOCUMENTS_DOWNLOAD_URL_GENERATE: 'documents.download_url.generate',

  // Notifications and Audit Logs
  NOTIFICATIONS_VIEW_OWN: 'notifications.view_own',
  NOTIFICATIONS_MANAGE_OWN: 'notifications.manage_own',
  NOTIFICATIONS_SYSTEM_SEND: 'notifications.system.send',
  AUDIT_LOGS_VIEW: 'audit_logs.view',
} as const;

export type Permission = (typeof Permissions)[keyof typeof Permissions];

export const ALL_PERMISSIONS: readonly Permission[] = Object.freeze(
  Object.values(Permissions),
);

