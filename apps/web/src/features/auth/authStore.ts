import { create } from 'zustand';
import type { AuthenticatedUser, Role } from '@/types';
import { apiClient } from '@/services/api/client';

interface AuthState {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  currentSessionId: string | null;
  sessionExpiresAt: string | null;
  setUser: (user: AuthenticatedUser | null) => void;
  checkSession: () => Promise<AuthenticatedUser | null>;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

let refreshTimer: ReturnType<typeof setTimeout> | null = null;

function clearRefreshTimer() {
  if (refreshTimer) {
    clearTimeout(refreshTimer);
    refreshTimer = null;
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  currentSessionId: null,
  sessionExpiresAt: null,

  setUser: (user) => set({ user, isAuthenticated: !!user, isLoading: false, error: null }),

  checkSession: async () => {
    // Only attempt session verification if a local token or cookie is expected
    const token = localStorage.getItem('auth_token');

    // If no token exists and no indicator of prior session, treat cleanly as anonymous
    if (!token) {
      clearRefreshTimer();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        error: null,
        currentSessionId: null,
        sessionExpiresAt: null,
      });
      return null;
    }

    try {
      set({ isLoading: true, error: null });
      const response: any = await apiClient.get('/auth/me');
      if (response?.data?.principal) {
        const principal = response.data.principal;
        const sessionInfo = response.data.session;
        const expiresAt = sessionInfo?.expiresAt || null;

        set({
          user: principal,
          isAuthenticated: true,
          isLoading: false,
          error: null,
          currentSessionId: sessionInfo?.id || null,
          sessionExpiresAt: expiresAt,
        });

        // Schedule proactive silent refresh 5 minutes before expiration
        clearRefreshTimer();
        if (expiresAt) {
          const msUntilExpiry = new Date(expiresAt).getTime() - Date.now();
          const refreshIn = Math.max(msUntilExpiry - 5 * 60 * 1000, 60 * 1000);
          if (msUntilExpiry > 0 && refreshIn < 24 * 60 * 60 * 1000) {
            refreshTimer = setTimeout(() => {
              get().refreshSession();
            }, refreshIn);
          }
        }

        return principal;
      }
      localStorage.removeItem('auth_token');
      clearRefreshTimer();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        currentSessionId: null,
        sessionExpiresAt: null,
      });
      return null;
    } catch {
      // Normal anonymous/expired state — quietly clean up without cluttering console
      localStorage.removeItem('auth_token');
      clearRefreshTimer();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        currentSessionId: null,
        sessionExpiresAt: null,
      });
      return null;
    }
  },

  refreshSession: async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) return false;
    try {
      const response: any = await apiClient.post('/auth/refresh');
      if (response?.data?.token) {
        localStorage.setItem('auth_token', response.data.token);
        set({
          currentSessionId: response.data.session?.id || null,
          sessionExpiresAt: response.data.expiresAt || null,
        });
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  logout: async () => {
    clearRefreshTimer();
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Ignore network errors on logout
    } finally {
      localStorage.removeItem('auth_token');
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        currentSessionId: null,
        sessionExpiresAt: null,
      });
    }
  },
}));

// Cross-tab session synchronization & 401 expiry listener
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === 'auth_token') {
      if (!event.newValue) {
        clearRefreshTimer();
        useAuthStore.setState({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          currentSessionId: null,
          sessionExpiresAt: null,
        });
      } else if (event.newValue !== event.oldValue) {
        useAuthStore.getState().checkSession();
      }
    }
  });

  window.addEventListener('auth:session-expired', () => {
    clearRefreshTimer();
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      currentSessionId: null,
      sessionExpiresAt: null,
    });
  });
}

export function hasRequiredRole(userRole?: Role, allowedRoles?: readonly Role[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}
