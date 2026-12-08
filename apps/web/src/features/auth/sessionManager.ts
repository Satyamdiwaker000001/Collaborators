import { useEffect, useRef } from 'react';
import { useAuthStore } from './authStore';
import { Roles } from '@/types';

const ELIGIBLE_ROLES = new Set<string>([Roles.ADMIN, Roles.MENTOR, Roles.DEVELOPER]);
const IDLE_TIMEOUT_MS = 120 * 1000; // 120 seconds of inactivity -> auto logout
const KEEP_ALIVE_INTERVAL_MS = 45 * 1000; // Refresh backend activity every 45s while active

/**
 * Dedicated Session Activity & Idle Timeout Manager.
 * Applies strictly to ADMIN, MENTOR, and DEVELOPER members.
 * - Keeps session alive while user interacts (mouse, keyboard, scroll, touch)
 * - Automatically signs out if no activity occurs for IDLE_TIMEOUT_MS
 */
export function useIdleSessionManager(): void {
  const { user, isAuthenticated, logout, refreshSession } = useAuthStore();
  const lastActivityRef = useRef<number>(Date.now());
  const lastKeepAliveRef = useRef<number>(Date.now());

  useEffect(() => {
    if (!isAuthenticated || !user || !ELIGIBLE_ROLES.has(user.role)) {
      return;
    }

    lastActivityRef.current = Date.now();
    lastKeepAliveRef.current = Date.now();

    const handleActivity = () => {
      const now = Date.now();
      lastActivityRef.current = now;

      // Throttled keep-alive ping while user is actively working
      if (now - lastKeepAliveRef.current >= KEEP_ALIVE_INTERVAL_MS) {
        lastKeepAliveRef.current = now;
        refreshSession();
      }
    };

    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
    ];

    events.forEach((evt) => window.addEventListener(evt, handleActivity, { passive: true }));

    const idleCheckTimer = setInterval(() => {
      const idleDuration = Date.now() - lastActivityRef.current;
      if (idleDuration >= IDLE_TIMEOUT_MS) {
        clearInterval(idleCheckTimer);
        logout();
      }
    }, 5_000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      clearInterval(idleCheckTimer);
    };
  }, [isAuthenticated, user, logout, refreshSession]);
}
