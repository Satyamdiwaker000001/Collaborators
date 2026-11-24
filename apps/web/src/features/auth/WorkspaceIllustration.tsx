import React from 'react';
import {
  Users2,
  FolderGit2,
  CheckCircle2,
} from 'lucide-react';

interface WorkspaceIllustrationProps {
  className?: string;
}

export const WorkspaceIllustration: React.FC<WorkspaceIllustrationProps> = ({ className = '' }) => {
  return (
    <div
      className={`relative w-full flex items-center justify-center select-none ${className}`}
      style={{ perspective: '1200px' }}
      aria-hidden="true"
    >
      {/* Outer Scene Container with Isometric Angle & Balanced Scale */}
      <div className="relative w-[340px] h-[270px] sm:w-[400px] sm:h-[300px] xl:w-[460px] xl:h-[340px] flex items-center justify-center">
        
        {/* Ambient Under-Glow Radial Halo */}
        <div className="absolute w-[280px] h-[220px] sm:w-[340px] sm:h-[260px] xl:w-[400px] xl:h-[300px] rounded-[50%] bg-gradient-to-tr from-teal-200/50 via-sky-200/40 to-cyan-100/30 blur-2xl -z-10 pointer-events-none" />

        {/* 1. Base Stepped Clay Platform (Dual-Tier Isometric Pedestal) */}
        <div className="absolute bottom-2 w-[280px] sm:w-[340px] xl:w-[390px] h-[64px] sm:h-[76px] xl:h-[86px] rounded-[36px] bg-gradient-to-b from-[#ffffff] to-[#e4f6f8] border-2 border-white/95 shadow-[0_24px_45px_-10px_rgba(14,165,233,0.22),0_10px_18px_-4px_rgba(0,0,0,0.04),inset_0_3px_5px_#ffffff,inset_0_-8px_14px_rgba(165,243,252,0.7)] flex items-center justify-center">
          {/* Subtle Accent Glow Ring on Pedestal */}
          <div className="w-[85%] h-[40%] rounded-[24px] bg-gradient-to-r from-teal-100/60 via-cyan-100/80 to-sky-100/60 border border-white/60 flex items-center justify-center">
            <div className="w-[70%] h-[3px] rounded-full bg-cyan-300/60" />
          </div>
        </div>

        {/* 2. Glassmorphic Central Workspace Hub (Frosted Dome Backdrop) */}
        <div className="absolute w-[220px] h-[220px] sm:w-[260px] sm:h-[260px] xl:w-[300px] xl:h-[300px] rounded-full bg-gradient-to-b from-white/95 via-sky-50/60 to-cyan-100/30 border-2 border-white/90 shadow-[0_20px_45px_-12px_rgba(2,132,199,0.18),inset_0_4px_12px_rgba(255,255,255,0.95),inset_0_-6px_16px_rgba(56,189,248,0.25)] backdrop-blur-xl pointer-events-none" />

        {/* 3. Connected SVG Neural Orbit Lines (Linking Teams -> Sprints -> Delivery) */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
          viewBox="0 0 460 340"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="orbitPath1" x1="60" y1="210" x2="230" y2="70" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0d9488" stopOpacity="0.8" />
              <stop offset="0.5" stopColor="#0284c7" stopOpacity="0.9" />
              <stop offset="1" stopColor="#38bdf8" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="orbitPath2" x1="230" y1="70" x2="390" y2="170" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284c7" stopOpacity="0.9" />
              <stop offset="0.5" stopColor="#2563eb" stopOpacity="0.7" />
              <stop offset="1" stopColor="#14b8a6" stopOpacity="0.8" />
            </linearGradient>
            <filter id="nodeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0284c7" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Curved connecting bridge paths */}
          <path
            d="M95,225 C130,170 170,105 225,82"
            stroke="url(#orbitPath1)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            className="animate-pulse"
          />
          <path
            d="M245,82 C300,105 345,130 365,175"
            stroke="url(#orbitPath2)"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            className="animate-pulse"
          />

          {/* Interactive Node Anchors with Pulsing Cores */}
          <circle cx="95" cy="225" r="5" fill="#0d9488" filter="url(#nodeGlow)" />
          <circle cx="235" cy="80" r="6" fill="#0284c7" filter="url(#nodeGlow)" />
          <circle cx="365" cy="175" r="5" fill="#14b8a6" filter="url(#nodeGlow)" />
        </svg>

        {/* 4. Layered 3D Clay Project & Collaboration Cards */}
        <div className="relative z-20 w-full h-full flex items-center justify-center">

          {/* CARD A (Top Center): Active Milestone Sprint Board */}
          <div
            className="absolute top-2 sm:top-3 left-[28%] sm:left-[30%] w-[130px] sm:w-[155px] xl:w-[175px] h-[86px] sm:h-[100px] xl:h-[112px] rounded-[22px] bg-gradient-to-b from-[#ffffff] to-[#f4fcfa] border-2 border-white/98 shadow-[0_18px_32px_-6px_rgba(14,116,144,0.18),0_6px_12px_-2px_rgba(0,0,0,0.03),inset_0_3px_4px_#ffffff,inset_0_-3px_6px_rgba(186,230,253,0.35)] p-2.5 sm:p-3 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
            style={{ transform: 'rotate(-2deg)' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shadow-xs animate-ping" />
                <span className="text-[10px] sm:text-[11px] xl:text-xs font-extrabold text-slate-800">Sprint 01</span>
              </div>
              <span className="text-[9px] sm:text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200/60">
                In Progress
              </span>
            </div>

            {/* Simulated Live Task Checklist */}
            <div className="space-y-1">
              <div className="flex items-center space-x-1.5 text-[9px] sm:text-[10px] text-slate-600 font-semibold">
                <CheckCircle2 className="w-3 h-3 text-teal-600 flex-shrink-0" />
                <span className="truncate">Core Architecture</span>
              </div>
              <div className="flex items-center space-x-1.5 text-[9px] sm:text-[10px] text-slate-600 font-semibold">
                <CheckCircle2 className="w-3 h-3 text-teal-600 flex-shrink-0" />
                <span className="truncate">Auth & Role Security</span>
              </div>
            </div>

            {/* Progress Bar with Metrics */}
            <div className="space-y-0.5">
              <div className="flex justify-between text-[8px] sm:text-[9px] font-bold text-slate-500">
                <span>Milestone Target</span>
                <span className="text-teal-700">88%</span>
              </div>
              <div className="w-full h-1.5 sm:h-2 rounded-full bg-slate-100 overflow-hidden p-0.5">
                <div className="w-[88%] h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-500 to-sky-500" />
              </div>
            </div>
          </div>

          {/* CARD B (Left Bottom): Team Collaboration & Ownership Pod */}
          <div
            className="absolute bottom-10 sm:bottom-12 left-2 sm:left-4 xl:left-8 w-[115px] sm:w-[135px] xl:w-[150px] h-[82px] sm:h-[94px] xl:h-[104px] rounded-[22px] bg-gradient-to-b from-[#ffffff] to-[#f0f9ff] border-2 border-white/98 shadow-[0_16px_28px_-5px_rgba(14,116,144,0.16),0_5px_10px_-2px_rgba(0,0,0,0.03),inset_0_3px_4px_#ffffff,inset_0_-3px_5px_rgba(186,230,253,0.35)] p-2.5 sm:p-3 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
            style={{ transform: 'rotate(-5deg)' }}
          >
            <div className="flex items-center space-x-1.5">
              <div className="p-1 rounded-lg bg-sky-50 text-sky-600">
                <Users2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[10px] sm:text-[11px] xl:text-xs font-bold text-slate-800">Team Pod</span>
            </div>

            {/* Overlapping Clay Member Avatars */}
            <div className="flex items-center -space-x-1.5 py-0.5">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-sky-400 to-blue-500 border-2 border-white flex items-center justify-center text-[9px] sm:text-[10px] font-bold text-white shadow-xs">
                AV
              </div>
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-teal-400 to-emerald-500 border-2 border-white flex items-center justify-center text-[9px] sm:text-[10px] font-bold text-white shadow-xs">
                ER
              </div>
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-tr from-cyan-400 to-sky-500 border-2 border-white flex items-center justify-center text-[9px] sm:text-[10px] font-bold text-white shadow-xs">
                JS
              </div>
            </div>

            <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-semibold text-slate-500">
              <span>Synchronized</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </div>
          </div>

          {/* CARD C (Right Center): Project Delivery & Verified Output */}
          <div
            className="absolute top-12 sm:top-14 right-2 sm:right-4 xl:right-8 w-[115px] sm:w-[135px] xl:w-[150px] h-[82px] sm:h-[94px] xl:h-[104px] rounded-[22px] bg-gradient-to-b from-[#ffffff] to-[#f2fdfb] border-2 border-white/98 shadow-[0_16px_28px_-5px_rgba(14,116,144,0.16),0_5px_10px_-2px_rgba(0,0,0,0.03),inset_0_3px_4px_#ffffff,inset_0_-3px_5px_rgba(186,230,253,0.35)] p-2.5 sm:p-3 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-1"
            style={{ transform: 'rotate(4deg)' }}
          >
            <div className="flex items-center space-x-1.5">
              <div className="p-1 rounded-lg bg-teal-50 text-teal-600">
                <FolderGit2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[10px] sm:text-[11px] xl:text-xs font-bold text-slate-800">Delivery</span>
            </div>

            <div className="p-1.5 rounded-xl bg-teal-50/90 border border-teal-200/50 flex items-center space-x-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-[9px] sm:text-[10px] font-bold text-teal-900 truncate">V1.0 Milestone</p>
                <p className="text-[8px] sm:text-[9px] text-teal-600 truncate">Production-Ready</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[8px] sm:text-[9px] font-bold text-slate-500">
              <span>Milestone 01</span>
              <span className="text-teal-700">100% Verified</span>
            </div>
          </div>

          {/* CARD D (Center Foreground): The Infinite Collaborators Monolith */}
          <div
            className="absolute bottom-5 sm:bottom-6 right-[26%] sm:right-[28%] w-[100px] sm:w-[120px] xl:w-[136px] h-[72px] sm:h-[84px] xl:h-[94px] rounded-[24px] bg-gradient-to-b from-[#ffffff] to-[#ecfeff] border-2 border-white/98 shadow-[0_20px_35px_-8px_rgba(14,165,233,0.25),0_6px_12px_-2px_rgba(0,0,0,0.04),inset_0_3px_5px_#ffffff,inset_0_-4px_8px_rgba(186,230,253,0.45)] flex flex-col items-center justify-center p-2 transition-transform duration-300 hover:scale-105"
            style={{ transform: 'rotate(2deg)' }}
          >
            <div className="flex items-center justify-center">
              <svg
                className="w-10 h-10 sm:w-12 sm:h-12 xl:w-14 xl:h-14 drop-shadow-sm"
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 15C10.0294 15 6 19.0294 6 24C6 28.9706 10.0294 33 15 33C19.9706 33 24 24 24 24C24 24 28.0294 15 33 15C37.9706 15 42 19.0294 42 24C42 28.9706 37.9706 33 33 33C28.0294 33 24 24 24 24C24 24 19.9706 15 15 15Z"
                  stroke="url(#brandLogoGrad2)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <span className="text-[8px] sm:text-[9px] font-extrabold tracking-wider text-teal-800 uppercase mt-0.5">
              Collaborators
            </span>
          </div>

        </div>

      </div>
    </div>
  );
};
