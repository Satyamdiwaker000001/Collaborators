import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Clock, LogOut } from 'lucide-react';
import { useAuthStore } from '@/features/auth/authStore';
import { apiClient } from '@/services/api/client';

const IDLE_TIMEOUT_MS = 90 * 1000; // 90 seconds
const WARNING_THRESHOLD_SEC = 5; // Show warning popup 5 seconds before timeout
const HEARTBEAT_INTERVAL_MS = 60 * 1000; // Keep backend Redis session alive every 60s (3x inside 180s cap)
const LAST_ACTIVITY_STORAGE_KEY = 'collab_last_activity';

function readSharedLastActivity(fallback: number): number {
  try {
    const raw = window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? Math.max(parsed, fallback) : fallback;
  } catch {
    return fallback;
  }
}

function writeSharedLastActivity(ts: number): void {
  try {
    window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(ts));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export const SessionIdleGuard: React.FC = () => {
  const { isAuthenticated, logout } = useAuthStore();
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const lastHeartbeatRef = useRef<number>(Date.now());
  const warningVisibleRef = useRef<boolean>(false);
  const loggedOutRef = useRef<boolean>(false);

  const resetTimer = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    lastHeartbeatRef.current = now;
    warningVisibleRef.current = false;
    loggedOutRef.current = false;
    writeSharedLastActivity(now);
    setSecondsLeft(null);
    void apiClient.get('/auth/me').catch(() => {});
  }, []);

  const handleStaySignedIn = useCallback(() => {
    resetTimer();
  }, [resetTimer]);

  const handleForceLogout = useCallback(async () => {
    if (loggedOutRef.current) return;
    loggedOutRef.current = true;
    warningVisibleRef.current = false;
    setSecondsLeft(null);
    await logout();
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }, [logout]);

  useEffect(() => {
    if (!isAuthenticated) {
      warningVisibleRef.current = false;
      setSecondsLeft(null);
      return;
    }

    const startNow = Date.now();
    lastActivityRef.current = startNow;
    lastHeartbeatRef.current = startNow;
    warningVisibleRef.current = false;
    loggedOutRef.current = false;
    writeSharedLastActivity(startNow);

    const activityEvents: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'input',
      'scroll',
      'touchstart',
    ];

    const onActivity = (e: Event) => {
      // Once the 5s warning modal is visible, ignore accidental mouse bumps;
      // require explicit "Stay Signed In" button click or Enter/Space.
      if (warningVisibleRef.current && e.type === 'mousemove') {
        return;
      }

      const now = Date.now();
      lastActivityRef.current = now;
      writeSharedLastActivity(now);

      if (warningVisibleRef.current && (e.type === 'mousedown' || e.type === 'keydown')) {
        // Explicit interaction dismisses warning
        warningVisibleRef.current = false;
        setSecondsLeft(null);
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === LAST_ACTIVITY_STORAGE_KEY && e.newValue) {
        const ts = Number(e.newValue);
        if (Number.isFinite(ts) && ts > lastActivityRef.current) {
          lastActivityRef.current = ts;
          warningVisibleRef.current = false;
          setSecondsLeft(null);
        }
      }
    };

    activityEvents.forEach((evt) => {
      window.addEventListener(evt, onActivity, { passive: true });
    });
    window.addEventListener('storage', onStorage);

    const interval = window.setInterval(() => {
      const now = Date.now();
      const syncedLast = readSharedLastActivity(lastActivityRef.current);
      lastActivityRef.current = syncedLast;

      const elapsedMs = now - syncedLast;
      const remainingMs = IDLE_TIMEOUT_MS - elapsedMs;
      const remainingSec = Math.ceil(remainingMs / 1000);

      // Keep backend Redis session alive every 60s while user is active
      if (elapsedMs < HEARTBEAT_INTERVAL_MS && now - lastHeartbeatRef.current >= HEARTBEAT_INTERVAL_MS) {
        lastHeartbeatRef.current = now;
        void apiClient.get('/auth/me').catch(() => {});
      }

      if (remainingMs <= 0) {
        window.clearInterval(interval);
        void handleForceLogout();
        return;
      }

      if (remainingSec <= WARNING_THRESHOLD_SEC) {
        warningVisibleRef.current = true;
        setSecondsLeft(remainingSec);
      } else {
        warningVisibleRef.current = false;
        setSecondsLeft((prev) => (prev !== null ? null : prev));
      }
    }, 250);

    return () => {
      activityEvents.forEach((evt) => {
        window.removeEventListener(evt, onActivity);
      });
      window.removeEventListener('storage', onStorage);
      window.clearInterval(interval);
    };
  }, [isAuthenticated, handleForceLogout]);

  if (!isAuthenticated || secondsLeft === null) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
    >
      <div className="w-full max-w-sm rounded-3xl border border-black/[0.08] dark:border-[#2e2e2e] bg-white dark:bg-[#141414] p-6 text-center shadow-[0_24px_60px_-16px_rgba(0,0,0,0.45)] space-y-5">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a]">
          <Clock className="w-5 h-5 text-white dark:text-[#0a0a0a]" />
        </div>

        <div className="space-y-1.5">
          <h2
            id="session-timeout-title"
            className="text-lg font-semibold tracking-[-0.02em] text-[#111111] dark:text-white"
          >
            Session Timing Out
          </h2>
          <p className="text-xs text-[#6b6b66] dark:text-[#a3a3a3] leading-relaxed">
            No activity detected. For your security, you will be automatically signed out in:
          </p>
        </div>

        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f6f5f1] dark:bg-[#1f1f1f] border border-black/[0.06] dark:border-[#333333] font-mono text-3xl font-bold text-[#111111] dark:text-white tabular-nums">
          {secondsLeft}s
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleStaySignedIn}
            className="flex-1 h-10 rounded-full bg-[#111111] dark:bg-white text-white dark:text-[#0a0a0a] text-xs font-medium hover:bg-[#27272a] dark:hover:bg-[#e5e5e5] transition-colors cursor-pointer"
          >
            Stay Signed In
          </button>
          <button
            type="button"
            onClick={() => void handleForceLogout()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-black/[0.1] dark:border-[#333333] bg-white dark:bg-[#1a1a1a] px-4 text-xs font-medium text-[#111111] dark:text-[#f5f5f5] hover:bg-[#f6f5f1] dark:hover:bg-[#262626] transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
