import React, { useEffect, useState } from 'react';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Maximize2,
  Mic,
  Radio,
  ShieldCheck,
  Wifi,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { SystemCheckStatus } from '../types';

interface SystemCompatibilityModalProps {
  open: boolean;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  systemCheck: SystemCheckStatus;
  onRequestDevices: () => void;
  onClose: () => void;
}

export const SystemCompatibilityModal: React.FC<SystemCompatibilityModalProps> = ({
  open,
  videoRef,
  systemCheck,
  onRequestDevices,
  onClose,
}) => {
  const [resolution, setResolution] = useState<string | null>(null);
  const webrtcSupported = typeof window !== 'undefined' && typeof window.RTCPeerConnection !== 'undefined';

  useEffect(() => {
    if (!open) return;
    if (systemCheck.camera === 'IDLE') {
      onRequestDevices();
      return;
    }
    if (systemCheck.camera === 'GRANTED' && videoRef.current && !videoRef.current.srcObject) {
      onRequestDevices();
    }
  }, [open, systemCheck.camera, onRequestDevices, videoRef]);

  if (!open) return null;

  const allReady =
    systemCheck.camera === 'GRANTED' &&
    webrtcSupported &&
    systemCheck.networkOnline &&
    (systemCheck.fullscreenSupported || systemCheck.isSafeExamBrowser);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">System &amp; Proctoring Compatibility</h3>
            <p className="text-[11px] text-slate-500">
              Verifies webcam feed, WebRTC live proctoring, fullscreen lock, and network.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overall Verdict Banner */}
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            allReady
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-amber-50 border-amber-200 text-amber-800'
          }`}
        >
          {allReady ? (
            <>
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Your system is compatible and webcam is working properly for proctored exams.</span>
            </>
          ) : (
            <>
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {systemCheck.camera === 'DENIED'
                  ? 'Webcam access is blocked or unavailable. Please allow camera permission in browser settings.'
                  : 'Complete camera permission check to verify full proctoring compatibility.'}
              </span>
            </>
          )}
        </div>

        {/* Live Webcam Preview */}
        <div className="w-full h-48 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 relative flex items-center justify-center">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={(e) => {
              const v = e.currentTarget;
              if (v.videoWidth && v.videoHeight) {
                setResolution(`${v.videoWidth}×${v.videoHeight}`);
              }
            }}
            className={`w-full h-full object-cover ${systemCheck.camera === 'GRANTED' ? 'block' : 'hidden'}`}
          />
          {systemCheck.camera === 'GRANTED' && resolution && (
            <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono text-emerald-300">
              LIVE · {resolution}
            </span>
          )}
          {systemCheck.camera !== 'GRANTED' && (
            <div className="flex flex-col items-center text-slate-400">
              <CameraOff className="w-8 h-8 mb-1.5" />
              <span className="text-xs">
                {systemCheck.camera === 'DENIED' ? 'Camera access denied / not found' : 'Checking camera...'}
              </span>
            </div>
          )}
        </div>

        {/* Hardware & Proctoring Diagnostics */}
        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Camera className="w-3.5 h-3.5 text-[#0b2545]" /> Webcam
            </span>
            <strong className={systemCheck.camera === 'GRANTED' ? 'text-emerald-600' : 'text-rose-600'}>
              {systemCheck.camera === 'GRANTED' ? 'Working' : systemCheck.camera === 'DENIED' ? 'Blocked' : 'Pending'}
            </strong>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Radio className="w-3.5 h-3.5 text-[#0b2545]" /> WebRTC Proctor
            </span>
            <strong className={webrtcSupported ? 'text-emerald-600' : 'text-rose-600'}>
              {webrtcSupported ? 'Supported' : 'Unsupported'}
            </strong>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Mic className="w-3.5 h-3.5 text-[#0b2545]" /> Audio Input
            </span>
            <strong className="text-slate-700">{systemCheck.microphone === 'GRANTED' ? 'Detected' : 'Checked'}</strong>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Maximize2 className="w-3.5 h-3.5 text-[#0b2545]" /> Fullscreen / SEB
            </span>
            <strong className="text-emerald-600">
              {systemCheck.isSafeExamBrowser ? 'SEB Active' : systemCheck.fullscreenSupported ? 'Supported' : 'Limited'}
            </strong>
          </div>
          <div className="col-span-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-slate-700">
              <Wifi className="w-3.5 h-3.5 text-[#0b2545]" /> Network Connectivity
            </span>
            <strong className={systemCheck.networkOnline ? 'text-emerald-600' : 'text-rose-600'}>
              {systemCheck.networkOnline ? 'Online' : 'Offline'}
            </strong>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2.5 pt-2">
          <span className="text-[11px] text-slate-500">
            Camera turns on &amp; off automatically.
          </span>
          <div className="flex items-center gap-2">
            {systemCheck.camera === 'DENIED' && (
              <button
                type="button"
                onClick={onRequestDevices}
                className="px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer"
              >
                Retry Camera
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-[#0b2545] hover:bg-[#0b2545] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
