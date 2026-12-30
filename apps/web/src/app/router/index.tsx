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
import { SubmissionsPage } from '@/features/tasks/SubmissionsPage';
import { ReviewsPage } from '@/features/tasks/ReviewsPage';
import { ReportsPage } from '@/features/projects/ReportsPage';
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

          // PEOPLE: Users & Members Directory (Admin only; Mentor cannot view global member list)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN]} />,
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

          // RECRUITMENT: (Admin only)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN]} />,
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

          // ANALYTICS: (Admin, Mentor)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR]} />,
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

          // ASSESSMENTS: (Admin only)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN]} />,
            children: [
              {
                path: 'assessments',
                element: <AssessmentsPage />,
              },
            ],
          },

          // SUBMISSIONS: (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'submissions',
                element: <SubmissionsPage />,
              },
            ],
          },

          // REVIEWS: (Admin, Mentor)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR]} />,
            children: [
              {
                path: 'reviews',
                element: <ReviewsPage />,
              },
            ],
          },

          // INSIGHTS: Reports (Admin, Mentor, Developer)
          {
            element: <ProtectedRoute allowedRoles={[Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]} />,
            children: [
              {
                path: 'reports',
                element: <ReportsPage />,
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
