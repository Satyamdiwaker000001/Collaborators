import { create } from 'zustand';
import type { AuthenticatedUser, Role } from '@/types';
import { apiClient } from '@/services/api/client';

interface AuthState {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  setUser: (user: AuthenticatedUser | null) => void;
  checkSession: () => Promise<AuthenticatedUser | null>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false, error: null }),

  checkSession: async () => {
    // Only attempt session verification if a local token or cookie is expected
    const token = localStorage.getItem('auth_token');
    
    // If no token exists and no indicator of prior session, treat cleanly as anonymous
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false, error: null });
      return null;
    }

    try {
      set({ isLoading: true, error: null });
      const response: any = await apiClient.get('/auth/me');
      if (response?.data?.principal) {
        const principal = response.data.principal;
        set({ user: principal, isAuthenticated: true, isLoading: false, error: null });
        return principal;
      }
      localStorage.removeItem('auth_token');
      set({ user: null, isAuthenticated: false, isLoading: false });
      return null;
    } catch {
      // Normal anonymous/expired state — quietly clean up without cluttering console
      localStorage.removeItem('auth_token');
      set({ user: null, isAuthenticated: false, isLoading: false });
      return null;
    }
  },

  logout: async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('auth_token');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));

export function hasRequiredRole(userRole?: Role, allowedRoles?: readonly Role[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}
