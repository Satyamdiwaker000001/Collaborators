import { Router } from 'express';
import { requirePermission, requireRoles } from '../../../common/auth/authorize.middleware.js';
import { Permissions } from '../../../common/auth/permissions.js';
import { Roles } from '../../../common/auth/roles.js';
import { createRateLimitMiddleware } from '../../../common/security/rate-limit.middleware.js';
import { RateLimitConfig } from '../../../infrastructure/rate-limiter/rate-limit.config.js';
import type { AssessmentController } from '../controllers/assessment.controller.js';

export function createAssessmentRouter(controller: AssessmentController): Router {
  const router = Router();

  /**
   * Internal Admin/Mentor Assessment Management Routes
   */
  // 1. List all assessments
  router.get(
    '/',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.listAssessments,
  );

  // 2. Method B: Manual Assessment Designer
  router.post(
    '/',
    requirePermission({ permission: Permissions.ASSESSMENTS_CREATE }),
    controller.createAssessment,
  );

  // 3. Method A: Upload Question Paper
  router.post(
    '/upload',
    requirePermission({ permission: Permissions.ASSESSMENTS_CREATE }),
    controller.uploadQuestionPaper,
  );

  // 4. Get Admin Detail (includes full answer keys)
  router.get(
    '/:id/admin',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.getAdminDetail,
  );

  // 5. Update Assessment Draft
  router.patch(
    '/:id',
    requirePermission({ permission: Permissions.ASSESSMENTS_EDIT }),
    controller.updateAssessment,
  );

  // 6. Publish Assessment
  router.post(
    '/:id/publish',
    requirePermission({ permission: Permissions.ASSESSMENTS_PUBLISH }),
    controller.publishAssessment,
  );

  // 6b. Close / End Exam (archives assessment and closes linked recruitment drive)
  router.post(
    '/:id/close',
    requirePermission({ permission: Permissions.ASSESSMENTS_PUBLISH }),
    controller.closeAssessment,
  );

  /**
   * Challenge 3: Assessment Assignment & Examiner Invigilation Routes
   */
  // 7. Assign assessment to candidate (Admin/Mentor)
  router.post(
    '/assignments',
    requirePermission({ permission: Permissions.ASSESSMENTS_CANDIDATE_ASSIGN }),
    controller.assignAssessment,
  );

  // 7b. Bulk auto-generate & assign passkeys for shortlisted/listed candidates
  router.post(
    '/assignments/bulk',
    createRateLimitMiddleware('bulk-assign', RateLimitConfig.adminSensitive.limit, RateLimitConfig.adminSensitive.windowSeconds),
    requirePermission({ permission: Permissions.ASSESSMENTS_CANDIDATE_ASSIGN }),
    controller.bulkAssignAssessment,
  );

  // 8. List assignments (Admin/Mentor)
  router.get(
    '/assignments',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.listAssignments,
  );

  // 8b. Cancel Candidate Assignment (Admin only)
  router.post(
    '/assignments/:assignmentId/cancel',
    requireRoles(Roles.ADMIN),
    controller.cancelAssignment,
  );

  // 9. Examiner Live Monitoring Sessions (Admin/Mentor)
  router.get(
    '/invigilations',
    requirePermission({ permission: Permissions.ASSESSMENTS_EXAM_MONITOR }),
    controller.listActiveInvigilation,
  );

  /**
   * Challenge 3: External Candidate Exam Portal & Invigilation Endpoints
   * Unauthenticated with respect to internal users; verified via candidateEmail + accessPasscode.
   */
  // 10. Candidate Portal Entry (Identity verification & exam paper retrieval)
  router.post(
    '/portal/login',
    createRateLimitMiddleware('candidate-login', RateLimitConfig.candidateSession.limit, RateLimitConfig.candidateSession.windowSeconds),
    controller.verifyCandidateAccess,
  );

  // 10b. Candidate Portal Logout & Session Revocation
  router.post(
    '/portal/logout',
    controller.candidateLogout,
  );

  // 11. Candidate Invigilation Heartbeat (Surveillance camera status & violations)
  router.post(
    '/portal/heartbeat/:assignmentId',
    controller.recordInvigilationHeartbeat,
  );

  // 12. Candidate Exam View (Public sanitized fallback)
  router.get(
    '/:id/candidate-view',
    controller.getCandidateExamView,
  );

  /**
   * Challenge 4: Candidate Exam Submission
   */
  // 13. Candidate Portal Exam Submission (Objective evaluation, answer keys strictly hidden)
  router.post(
    '/portal/submit/:assignmentId',
    createRateLimitMiddleware('exam-submit', RateLimitConfig.assessmentSubmission.limit, RateLimitConfig.assessmentSubmission.windowSeconds),
    controller.submitExam,
  );

  /**
   * Challenge 5 & 6: Results, Merit Ranking, Selection & FINAL RECRUIT
   */
  // 13b. List All Evaluations & Submissions across Assessments (Admin & Mentor)
  router.get(
    '/evaluations',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.listAllEvaluations,
  );

  // 14. List Assessment Submissions & Results (Admin & Mentor)
  router.get(
    '/:assessmentId/results',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.listResults,
  );

  // 15. Select Top Candidates / Merit Qualified (Admin only)
  router.post(
    '/:assessmentId/select',
    requireRoles(Roles.ADMIN),
    controller.selectTopCandidates,
  );

  // 16. FINAL RECRUIT & Provision Developer Accounts (Admin only)
  router.post(
    '/:assessmentId/final-recruit',
    requireRoles(Roles.ADMIN),
    controller.finalRecruit,
  );

  // 17. Export Assessment Results Spreadsheet (Admin & Mentor)
  router.get(
    '/:assessmentId/export-results',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportResultsCsv,
  );

  router.get(
    '/:assessmentId/export-results-xlsx',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportResultsXlsx,
  );

  // 18. Export Provisioned Developers Spreadsheet (Admin & Mentor)
  router.get(
    '/:assessmentId/export-recruits',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportRecruitsCsv,
  );

  router.get(
    '/:assessmentId/export-recruits-xlsx',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportRecruitsXlsx,
  );

  // 19. Export Candidate Emails & Auto-Generated Exam Passkeys (CSV & XLSX)
  router.get(
    '/:assessmentId/export-passkeys',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportPasskeysCsv,
  );

  router.get(
    '/:assessmentId/export-passkeys-xlsx',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.exportPasskeysXlsx,
  );

  /**
   * WebRTC Signaling Endpoints
   */
  // ICE configuration
  router.get(
    '/webrtc/ice-config',
    controller.getIceConfig,
  );

  // Join signaling room
  router.post(
    '/webrtc/join/:assignmentId',
    controller.joinSignaling,
  );

  // Send signaling message (OFFER, ANSWER, ICE_CANDIDATE)
  router.post(
    '/webrtc/message/:assignmentId',
    controller.postSignalingMessage,
  );

  // Poll signaling messages
  router.get(
    '/webrtc/messages/:assignmentId',
    controller.pollSignalingMessages,
  );


  /**
   * Challenge 8: Candidate Application Intake, Screening & Bulk Member Onboarding
   */
  // 19. Public Recruitment Application Submission
  router.post(
    '/applications/apply',
    controller.submitApplication,
  );

  // 20. List Candidate Applications (Admin & Mentor)
  router.get(
    '/applications',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.listApplications,
  );

  // 21. Screen & Shortlist Candidate Application (Admin & Mentor)
  router.patch(
    '/applications/:applicationId/screen',
    requireRoles(Roles.ADMIN, Roles.MENTOR),
    controller.screenApplication,
  );

  // 22. Bulk Member CSV Intake (Admin only)
  router.post(
    '/members/bulk-upload',
    requireRoles(Roles.ADMIN),
    controller.parseBulkMemberCsv,
  );

  return router;
}



