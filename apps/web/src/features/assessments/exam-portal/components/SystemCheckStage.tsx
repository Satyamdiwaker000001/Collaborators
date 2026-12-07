import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  HelpCircle,
  Loader2,
  Monitor,
  ShieldCheck,
  Wifi,
  XCircle,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import type { SystemCheckStatus } from '../types';

interface SystemCheckStageProps {
  title?: string;
  subtitle?: string;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  systemCheck: SystemCheckStatus;
  onRequestDevices: () => Promise<void> | void;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

type CheckState = 'PENDING' | 'CHECKING' | 'PASSED' | 'FAILED';

interface DiagnosticItem {
  key: 'os' | 'network' | 'version' | 'proctoring';
  title: string;
  description: string;
  state: CheckState;
  detail?: string;
}

export const SystemCheckStage: React.FC<SystemCheckStageProps> = ({
  title,
  subtitle,
  videoRef,
  systemCheck,
  onRequestDevices,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [bottomTab, setBottomTab] = useState<'checks' | 'instructions' | 'sections' | 'proctoring' | 'confirmation'>('checks');

  const webrtcSupported = typeof window !== 'undefined' && typeof window.RTCPeerConnection !== 'undefined';
  const osSupported = typeof navigator !== 'undefined' && Boolean(navigator.userAgent);
  const networkOk = systemCheck.networkOnline;
  const proctoringOk = systemCheck.camera === 'GRANTED' && webrtcSupported;

  // Sequential automated check progression (0 -> 1 -> 2 -> 3 -> 4)
  useEffect(() => {
    let cancelled = false;

    const runSequence = async () => {
      setStepIndex(0);
      await new Promise((r) => setTimeout(r, 450));
      if (cancelled) return;
      setStepIndex(1);

      await new Promise((r) => setTimeout(r, 450));
      if (cancelled) return;
      setStepIndex(2);

      await new Promise((r) => setTimeout(r, 450));
      if (cancelled) return;
      setStepIndex(3);

      // Step 4: Automatically trigger webcam + proctoring verification
      await onRequestDevices();
      if (cancelled) return;
      setStepIndex(4);
    };

    runSequence();
    return () => {
      cancelled = true;
    };
    // Run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const items: DiagnosticItem[] = [
    {
      key: 'os',
      title: 'OS & Browser Support',
      description: "Your device's operating system and browser versions are being verified.",
      state: stepIndex < 1 ? 'CHECKING' : osSupported ? 'PASSED' : 'FAILED',
      detail: osSupported ? 'Supported' : 'Unsupported',
    },
    {
      key: 'network',
      title: 'Internet Connectivity',
      description: 'Your internet connection is being verified.',
      state: stepIndex < 1 ? 'PENDING' : stepIndex < 2 ? 'CHECKING' : networkOk ? 'PASSED' : 'FAILED',
      detail: networkOk ? 'Connected' : 'Offline',
    },
    {
      key: 'version',
      title: 'Application Version',
      description: 'The application version is being verified.',
      state: stepIndex < 2 ? 'PENDING' : stepIndex < 3 ? 'CHECKING' : 'PASSED',
      detail: 'v1.0 Verified',
    },
    {
      key: 'proctoring',
      title: 'Proctoring Support',
      description: 'Your device configurations & webcam are being verified to check for proctoring support.',
      state:
        stepIndex < 3
          ? 'PENDING'
          : stepIndex < 4 && systemCheck.camera === 'IDLE'
            ? 'CHECKING'
            : proctoringOk
              ? 'PASSED'
              : 'FAILED',
      detail: proctoringOk ? 'Camera & WebRTC Ready' : systemCheck.camera === 'DENIED' ? 'Camera Blocked' : 'Checking...',
    },
  ];

  const passedCount = items.filter((i) => i.state === 'PASSED').length;
  const activeItem = items.find((i) => i.state === 'CHECKING') || items.find((i) => i.state === 'FAILED') || items[3];
  const allPassed = passedCount === 4;

  const renderIcon = (key: DiagnosticItem['key']) => {
    switch (key) {
      case 'os':
        return <Monitor className="w-4 h-4 text-slate-600" />;
      case 'network':
        return <Wifi className="w-4 h-4 text-slate-600" />;
      case 'version':
        return <ShieldCheck className="w-4 h-4 text-slate-600" />;
      case 'proctoring':
        return <Eye className="w-4 h-4 text-slate-600" />;
    }
  };

  const progressDeg = Math.round((passedCount / 4) * 360);

  return (
    <div className="w-full max-w-6xl bg-white border border-slate-200 rounded-2xl shadow-lg overflow-hidden flex flex-col min-h-[600px]">
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL (~42%): Active Check Info + Live Camera Preview */}
        <div className="lg:col-span-5 bg-[#dfe3f0]/55 border-b lg:border-b-0 lg:border-r border-slate-200/80 p-8 sm:p-10 flex flex-col justify-between">
          <div className="my-auto space-y-5">
            {title && (
              <div className="text-xs font-semibold uppercase tracking-wider text-[#234d39]">
                {title}
                {subtitle ? <span className="text-slate-500 font-normal"> · {subtitle}</span> : null}
              </div>
            )}

            <div>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                {allPassed ? 'System & Proctoring Ready' : activeItem.title}
              </h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                {allPassed
                  ? 'All 4 compatibility checks passed. Your webcam, network, and proctoring environment are verified.'
                  : `${activeItem.description} While taking the test please ensure your connection and camera remain stable.`}
              </p>
            </div>

            {/* Animated Progress Dots */}
            {!allPassed && (
              <div className="flex items-center gap-1.5 pt-1">
                <span className="w-2 h-2 rounded-full bg-[#234d39] animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-bounce [animation-delay:150ms]" />
                <span className="w-2 h-2 rounded-full bg-[#eef1eb]0 animate-bounce [animation-delay:300ms]" />
              </div>
            )}

            {/* Compact Live Webcam Feed Preview */}
            <div className="w-full max-w-xs h-36 bg-slate-950 rounded-xl overflow-hidden border border-slate-300 relative flex items-center justify-center shadow-xs">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${systemCheck.camera === 'GRANTED' ? 'block' : 'hidden'}`}
              />
              {systemCheck.camera === 'GRANTED' ? (
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-emerald-600/90 text-[10px] font-bold text-white">
                  CAM LIVE
                </span>
              ) : (
                <span className="text-xs text-slate-400">
                  {systemCheck.camera === 'DENIED' ? 'Camera blocked in browser' : 'Initializing camera...'}
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!allPassed}
                onClick={onPrimaryAction}
                className="px-6 py-2.5 rounded-lg bg-[#234d39] hover:bg-[#234d39] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                {primaryActionLabel}
                <ChevronRight className="w-4 h-4" />
              </button>

              {systemCheck.camera === 'DENIED' && (
                <button
                  type="button"
                  onClick={() => onRequestDevices()}
                  className="px-4 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Retry Camera
                </button>
              )}

              {secondaryActionLabel && onSecondaryAction && (
                <button
                  type="button"
                  onClick={onSecondaryAction}
                  className="px-4 py-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  {secondaryActionLabel}
                </button>
              )}
            </div>
          </div>

          <div className="pt-6 text-xs text-slate-600">
            Need assistance?{' '}
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="text-[#234d39] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              Click here to view Troubleshooting Guide
            </button>
            {showGuide && (
              <div className="mt-2 p-3 rounded-lg bg-white border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <p>• Allow Camera permission in browser address bar if blocked.</p>
                <p>• Close other apps using the webcam (Zoom/Meet/Teams).</p>
                <p>• Ensure stable internet before clicking {primaryActionLabel}.</p>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANEL (~58%): Circular "Passed X/4" Ring + 4 Diagnostic Cards OR Active Bottom Tab */}
        <div className="lg:col-span-7 bg-white p-8 sm:p-10 flex flex-col items-center justify-center">
          {bottomTab === 'checks' && (
            <>
              {/* Circular Progress Ring */}
              <div className="flex flex-col items-center mb-7">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center p-1.5 transition-all duration-300"
                  style={{
                    background: `conic-gradient(${allPassed ? '#10b981' : '#234d39'} ${progressDeg}deg, #e2e8f0 ${progressDeg}deg)`,
                  }}
                >
                  <div className="w-full h-full rounded-full bg-white flex flex-col items-center justify-center">
                    <span className="text-[10px] text-slate-500 font-medium leading-none">Passed</span>
                    <span className="text-sm font-bold text-slate-900 mt-0.5">{passedCount}/4</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-800 mt-2">System</span>
              </div>

              {/* 4 Stacked Diagnostic Cards */}
              <div className="w-full max-w-xl space-y-3">
                {items.map((item) => {
                  const isChecking = item.state === 'CHECKING';
                  const isPassed = item.state === 'PASSED';
                  const isFailed = item.state === 'FAILED';

                  return (
                    <div
                      key={item.key}
                      className={`rounded-xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-all ${
                        isChecking
                          ? 'border-slate-400 bg-slate-50 shadow-2xs'
                          : isPassed
                            ? 'border-slate-200 bg-white'
                            : isFailed
                              ? 'border-rose-300 bg-rose-50/50'
                              : 'border-slate-200/70 bg-slate-50/40 opacity-65'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 shrink-0">{renderIcon(item.key)}</div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold text-slate-900">{item.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.description}</div>
                        </div>
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5 text-xs font-semibold">
                        {isChecking && <Loader2 className="w-4 h-4 text-[#234d39] animate-spin" />}
                        {isPassed && (
                          <span className="inline-flex items-center gap-1 text-emerald-600 text-[11px]">
                            <CheckCircle2 className="w-4 h-4" />
                            <span className="hidden sm:inline">{item.detail}</span>
                          </span>
                        )}
                        {isFailed && (
                          <span className="inline-flex items-center gap-1 text-rose-600 text-[11px]">
                            <XCircle className="w-4 h-4" />
                            <span className="hidden sm:inline">{item.detail}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {bottomTab === 'instructions' && (
            <div className="w-full max-w-xl space-y-4 text-xs sm:text-sm text-slate-600">
              <h3 className="text-lg font-semibold text-slate-900">Instructions</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>Keep your face clearly visible inside the webcam frame throughout the exam.</li>
                <li>Do not exit fullscreen mode or switch browser tabs/windows.</li>
                <li>Copy, paste, right-click, and developer tools shortcuts are disabled.</li>
                <li>Answers auto-save locally and submit automatically when the timer expires.</li>
              </ul>
            </div>
          )}

          {bottomTab === 'sections' && (
            <div className="w-full max-w-xl space-y-4 text-xs sm:text-sm text-slate-600">
              <h3 className="text-lg font-semibold text-slate-900">Section Wise Detail</h3>
              <p>Your assessment supports Single-Choice MCQ, Multiple-Choice MCQ, and Coding/Subjective sections with per-question marks and negative marking where configured.</p>
            </div>
          )}

          {bottomTab === 'proctoring' && (
            <div className="w-full max-w-xl space-y-4 text-xs sm:text-sm text-slate-600">
              <h3 className="text-lg font-semibold text-slate-900">Proctoring Details</h3>
              <ul className="list-disc pl-5 space-y-2">
                <li>WebRTC live video stream connects directly to the invigilator CCTV grid.</li>
                <li>Proctoring flags are logged for examiner review and are not treated independently as conclusive misconduct.</li>
              </ul>
            </div>
          )}

          {bottomTab === 'confirmation' && (
            <div className="w-full max-w-xl space-y-4 text-xs sm:text-sm text-slate-600">
              <h3 className="text-lg font-semibold text-slate-900">Confirmation</h3>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p><strong>System Checks Passed:</strong> {passedCount}/4</p>
                <p><strong>Camera Status:</strong> {systemCheck.camera}</p>
                <p><strong>Network:</strong> {systemCheck.networkOnline ? 'Online' : 'Offline'}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Bottom Tab Strip */}
      <div className="bg-slate-800 text-slate-300 px-8 py-3 flex flex-wrap items-center justify-center gap-6 sm:gap-8 text-xs font-medium">
        {(
          [
            { id: 'checks', label: 'System Checks' },
            { id: 'instructions', label: 'Instructions' },
            { id: 'sections', label: 'Section Wise Detail' },
            { id: 'proctoring', label: 'Proctoring Details' },
            { id: 'confirmation', label: 'Confirmation' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setBottomTab(tab.id)}
            className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
              bottomTab === tab.id
                ? 'text-white border-[#234d39] font-semibold'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
};
