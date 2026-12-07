import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '@/services/api/client';
import { assessmentService } from '@/services/api/assessmentService';
import type { ProctoringViolation } from '../types';

interface UseExamProctoringOptions {
  active: boolean;
  assignmentId?: string;
  attemptId?: string;
  cameraStatus?: 'GRANTED' | 'DENIED' | 'DISCONNECTED';
  onViolation?: (violation: ProctoringViolation) => void;
}

export function detectSafeExamBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /\bSEB\b|SafeExamBrowser/i.test(ua) || typeof (window as any).SafeExamBrowser !== 'undefined';
}

export function useExamProctoring({
  active,
  assignmentId,
  attemptId,
  cameraStatus = 'GRANTED',
  onViolation,
}: UseExamProctoringOptions) {
  const [violations, setViolations] = useState<ProctoringViolation[]>([]);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [warningBanner, setWarningBanner] = useState<string | null>(null);
  const lastEventTimeRef = useRef<Record<string, number>>({});

  const isSafeExamBrowser = detectSafeExamBrowser();

  const recordViolation = useCallback(
    async (eventType: ProctoringViolation['eventType'], message: string) => {
      const now = Date.now();
      // Debounce identical violation types within 1.5s to avoid duplicate blur/visibility bursts
      if (now - (lastEventTimeRef.current[eventType] || 0) < 1500) {
        return;
      }
      lastEventTimeRef.current[eventType] = now;

      const entry: ProctoringViolation = {
        id: `${eventType}-${now}-${Math.random().toString(36).slice(2, 7)}`,
        eventType,
        message,
        timestamp: new Date(now).toISOString(),
      };

      setViolations((prev) => [entry, ...prev].slice(0, 50));
      setWarningBanner(message);
      onViolation?.(entry);

      // Report to assessment portal heartbeat (primary invigilation session store)
      if (assignmentId) {
        try {
          await assessmentService.sendHeartbeat(assignmentId, {
            cameraStatus,
            violationNote: `[${eventType}] ${message}`,
          });
        } catch {
          // Non-blocking telemetry
        }
      }

      // Also report to granular invigilation violations endpoint if attemptId is present
      if (attemptId) {
        try {
          await apiClient.post(`/invigilation/attempts/${attemptId}/violations`, {
            idempotencyKey: entry.id,
            eventType,
            classification: 'QUALIFYING',
            severity: eventType === 'TAB_SWITCH' || eventType === 'FULLSCREEN_EXIT' ? 'HIGH' : 'MEDIUM',
            eventPayload: { message, timestamp: entry.timestamp, isSafeExamBrowser },
          });
        } catch {
          // Non-blocking telemetry
        }
      }
    },
    [assignmentId, attemptId, cameraStatus, isSafeExamBrowser, onViolation]
  );

  const enterFullscreen = useCallback(async () => {
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      // Browser may block fullscreen if not triggered by user gesture
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (active && !fs && !isSafeExamBrowser) {
        recordViolation('FULLSCREEN_EXIT', 'Fullscreen mode was exited. Please return to fullscreen immediately.');
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [active, isSafeExamBrowser, recordViolation]);

  useEffect(() => {
    if (!active) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation('TAB_SWITCH', 'Tab switch or window minimization detected and logged.');
      }
    };

    const handleWindowBlur = () => {
      recordViolation('WINDOW_BLUR', 'Exam window lost focus. Stay inside the exam window.');
    };

    const handleCopyPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('COPY_PASTE_ATTEMPT', 'Copy/Cut/Paste is disabled during the proctored exam.');
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      recordViolation('CONTEXT_MENU_ATTEMPT', 'Right-click context menu is disabled during the exam.');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const isDevTools =
        key === 'F12' ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && ['I', 'J', 'C'].includes(key)) ||
        ((e.ctrlKey || e.metaKey) && key === 'U');
      const isClipboardShortcut = (e.ctrlKey || e.metaKey) && ['C', 'V', 'X'].includes(key);

      if (isDevTools) {
        e.preventDefault();
        recordViolation('DEVTOOLS_SHORTCUT', 'Developer tools shortcut is blocked during the exam.');
      } else if (isClipboardShortcut) {
        // Allow inside code/subjective textarea? Block globally for strict proctoring
        const target = e.target as HTMLElement | null;
        if (target?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          recordViolation('COPY_PASTE_ATTEMPT', 'Clipboard shortcuts are disabled during the exam.');
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('copy', handleCopyPaste);
    document.addEventListener('cut', handleCopyPaste);
    document.addEventListener('paste', handleCopyPaste);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('copy', handleCopyPaste);
      document.removeEventListener('cut', handleCopyPaste);
      document.removeEventListener('paste', handleCopyPaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, recordViolation]);

  return {
    violations,
    isFullscreen,
    isSafeExamBrowser,
    warningBanner,
    dismissWarning: () => setWarningBanner(null),
    enterFullscreen,
  };
}
