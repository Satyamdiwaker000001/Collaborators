import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { ProtectedRoute } from './ProtectedRoute';
import { Roles } from '@/types';

const PageFallback: React.FC = () => (
  <div className="min-h-[40vh] w-full flex items-center justify-center">
    <div className="h-6 w-6 rounded-full border-2 border-black/15 dark:border-white/20 border-t-[#111111] dark:border-t-white animate-spin" />
  </div>
);

// Route-level lazy loading for fast initial load & smaller chunks
const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const LoginPage = lazy(() => import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })));
const AuthVerifiedPage = lazy(() => import('@/features/auth/AuthVerifiedPage').then((m) => ({ default: m.AuthVerifiedPage })));
const UnauthorizedPage = lazy(() => import('@/features/auth/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage })));
const NotFoundPage = lazy(() => import('@/features/auth/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const UsersPage = lazy(() => import('@/features/users/UsersPage').then((m) => ({ default: m.UsersPage })));
const TeamsPage = lazy(() => import('@/features/teams/TeamsPage').then((m) => ({ default: m.TeamsPage })));
const TeamDetailPage = lazy(() => import('@/features/teams/TeamDetailPage').then((m) => ({ default: m.TeamDetailPage })));
const ProjectsPage = lazy(() => import('@/features/projects/ProjectsPage').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import('@/features/projects/ProjectDetailPage').then((m) => ({ default: m.ProjectDetailPage })));
const ProgressTrackerPage = lazy(() => import('@/features/projects/ProgressTrackerPage').then((m) => ({ default: m.ProgressTrackerPage })));
const MilestonesPage = lazy(() => import('@/features/milestones/MilestonesPage').then((m) => ({ default: m.MilestonesPage })));
const TasksPage = lazy(() => import('@/features/tasks/TasksPage').then((m) => ({ default: m.TasksPage })));
const TaskDetailPage = lazy(() => import('@/features/tasks/TaskDetailPage').then((m) => ({ default: m.TaskDetailPage })));
const AssessmentsPage = lazy(() => import('@/features/assessments/AssessmentsPage').then((m) => ({ default: m.AssessmentsPage })));
const CandidatePortalPage = lazy(() => import('@/features/assessments/CandidatePortalPage').then((m) => ({ default: m.CandidatePortalPage })));
const RecruitmentPage = lazy(() => import('@/features/recruitment/RecruitmentPage').then((m) => ({ default: m.RecruitmentPage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const SubmissionsPage = lazy(() => import('@/features/tasks/SubmissionsPage').then((m) => ({ default: m.SubmissionsPage })));
const ReviewsPage = lazy(() => import('@/features/tasks/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const ReportsPage = lazy(() => import('@/features/projects/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const LeaderboardPage = lazy(() => import('@/features/leaderboard/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })));
const AnalyticsPage = lazy(() => import('@/features/analytics/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const NoticePage = lazy(() => import('@/features/notice/NoticePage').then((m) => ({ default: m.NoticePage })));
const LandingPage = lazy(() => import('@/features/landing/LandingPage').then((m) => ({ default: m.LandingPage })));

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
  return (
    <Suspense fallback={<PageFallback />}>
      <RouterProvider router={router} />
    </Suspense>
  );
};
