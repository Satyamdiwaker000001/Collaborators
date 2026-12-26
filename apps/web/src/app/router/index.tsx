import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { LoginPage } from '@/features/auth/LoginPage';
import { AuthVerifiedPage } from '@/features/auth/AuthVerifiedPage';
import { UnauthorizedPage } from '@/features/auth/UnauthorizedPage';
import { NotFoundPage } from '@/features/auth/NotFoundPage';
import { UsersPage } from '@/features/users/UsersPage';
import { TeamsPage } from '@/features/teams/TeamsPage';
import { TeamDetailPage } from '@/features/teams/TeamDetailPage';
import { ProjectsPage } from '@/features/projects/ProjectsPage';
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage';
import { ProgressTrackerPage } from '@/features/projects/ProgressTrackerPage';
import { MilestonesPage } from '@/features/milestones/MilestonesPage';
import { TasksPage } from '@/features/tasks/TasksPage';
import { TaskDetailPage } from '@/features/tasks/TaskDetailPage';
import { AssessmentsPage } from '@/features/assessments/AssessmentsPage';
import { CandidatePortalPage } from '@/features/assessments/CandidatePortalPage';
import { RecruitmentPage } from '@/features/recruitment/RecruitmentPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { PlannedModulePage } from '@/components/shared/PlannedModulePage';
import { LeaderboardPage } from '@/features/leaderboard/LeaderboardPage';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { NoticePage } from '@/features/notice/NoticePage';
import { LandingPage } from '@/features/landing/LandingPage';
import { Roles } from '@/types';

export const router = createBrowserRouter([
  // 1. Root and Public routes (Standalone, completely outside AppLayout)
  {
    path: '/',
    element: <LandingPage />,
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/auth-verified',
    element: <AuthVerifiedPage />,
  },
  {
    path: '/unauthorized',
    element: <UnauthorizedPage />,
  },
  // Candidate Examination Portal (Public standalone proctored exam environment, verified by email + passcode)
  {
    path: '/exam-portal',
    element: <CandidatePortalPage />,
  },

  // 2. Authenticated Application Workspace (Strictly guarded by ProtectedRoute)
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          // Single Dashboard Route
          {
            path: 'dashboard',
            element: <DashboardPage />,
          },

          // WORKSPACE: Teams (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'teams',
                element: <TeamsPage />,
              },
              {
                path: 'teams/:teamId',
                element: <TeamDetailPage />,
              },
            ],
          },

          // WORKSPACE: Projects (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'projects',
                element: <ProjectsPage />,
              },
              {
                path: 'projects/:projectId',
                element: <ProjectDetailPage />,
              },
            ],
          },

          // WORKSPACE: Shared Progress Tracker (All authenticated roles)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'tracker',
                element: <ProgressTrackerPage />,
              },
            ],
          },

          // WORKSPACE: Milestones (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'milestones',
                element: <MilestonesPage />,
              },
            ],
          },

          // WORKSPACE: Tasks (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'tasks',
                element: <TasksPage />,
              },
              {
                path: 'tasks/:taskId',
                element: <TaskDetailPage />,
              },
            ],
          },

          // PEOPLE: Users & Members Management (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'users',
                element: <UsersPage />,
              },
              {
                path: 'members',
                element: <UsersPage />,
              },
            ],
          },

          // RECRUITMENT: (Admin, Mentor)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR]} />,
            children: [
              {
                path: 'recruitment',
                element: <RecruitmentPage />,
              },
            ],
          },

          // LEADERBOARD: (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'leaderboard',
                element: <LeaderboardPage />,
              },
            ],
          },

          // ANALYTICS: (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'analytics',
                element: <AnalyticsPage />,
              },
            ],
          },

          // NOTICE: (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'notice',
                element: <NoticePage />,
              },
            ],
          },

          // ASSESSMENTS: (Admin, Mentor)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR]} />,
            children: [
              {
                path: 'assessments',
                element: <AssessmentsPage />,
              },
            ],
          },

          // SUBMISSIONS: (Admin, Mentor, Developer, Candidate)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'submissions',
                element: (
                  <PlannedModulePage
                    moduleName="Submissions & Artifacts"
                    category="Workflow & Delivery"
                    description="Cross-module submission registry for task deliverables and assessment coding attempts."
                    backendStatus="Task submissions are fully integrated under each individual task route (/tasks/:taskId/submissions). A consolidated standalone submission repository endpoint across all projects is planned."
                  />
                ),
              },
            ],
          },

          // REVIEWS: (Admin, Mentor)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR]} />,
            children: [
              {
                path: 'reviews',
                element: (
                  <PlannedModulePage
                    moduleName="Reviews & Approvals"
                    category="Mentor Oversight"
                    description="Centralized queue for pending code reviews, scorecards, and submission decisions."
                    backendStatus="Submission reviews are active on tasks (/tasks/:taskId/reviews) with self-review strictly prohibited. A global cross-team reviewer inbox endpoint is planned."
                  />
                ),
              },
            ],
          },

          // INSIGHTS: Reports & Analytics (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'reports',
                element: (
                  <PlannedModulePage
                    moduleName="Reports & Analytics"
                    category="Performance & Governance"
                    description="Organizational leaderboards, team velocity, task burndown, and assessment scorecards."
                    backendStatus="Analytics export permissions are locked in the RBAC matrix (ANALYTICS_LEADERBOARDS_VIEW, REPORTS_ORGANIZATION_EXPORT). Dedicated aggregation endpoints are planned for the reporting engine."
                  />
                ),
              },
            ],
          },

          // PREFERENCES: Settings (All authenticated roles)
          {
            path: 'settings',
            element: <SettingsPage />,
          },

          // NOTIFICATIONS: (All authenticated roles)
          {
            path: 'notifications',
            element: <NotificationsPage />,
          },
        ],
      },
    ],
  },

  // 3. Fallback for unknown routes → Not Found Page
  {
    path: '*',
    element: <NotFoundPage />,
  },
]);

export const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};
