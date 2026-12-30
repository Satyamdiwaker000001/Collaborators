import React from 'react';
import { useAuthStore } from '@/features/auth/authStore';
import { Roles } from '@/types';
import { AdminExecutiveDashboard } from './AdminExecutiveDashboard';
import { MentorOversightDashboard } from './MentorOversightDashboard';
import { MemberWorkspaceDashboard } from './MemberWorkspaceDashboard';

export const AtriumCommandDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const role = user?.role;

  if (role === Roles.ADMIN) {
    return <AdminExecutiveDashboard />;
  }

  if (role === Roles.MENTOR) {
    return <MentorOversightDashboard />;
  }

  return <MemberWorkspaceDashboard />;
};
