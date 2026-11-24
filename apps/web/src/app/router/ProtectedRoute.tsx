import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore, hasRequiredRole } from '@/features/auth/authStore';
import type { Role } from '@/types';

interface ProtectedRouteProps {
  allowedRoles?: readonly Role[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, isAuthenticated } = useAuthStore();

  // If unauthenticated, redirect to login
  if (!isAuthenticated && !user) {
    return <Navigate to="/login" replace />;
  }

  // If role does not match, redirect to unauthorized / dashboard
  if (allowedRoles && !hasRequiredRole(user?.role, allowedRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

