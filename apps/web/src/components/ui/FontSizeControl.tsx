import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'collaborators_font_scale';
const SCALES = [87.5, 93.75, 100, 106.25, 112.5] as const;
const DEFAULT_INDEX = 2; // 100% (16px)

interface FontSizeControlProps {
  variant?: 'light' | 'dark';
}

export const FontSizeControl: React.FC<FontSizeControlProps> = ({ variant = 'light' }) => {
  const [scaleIndex, setScaleIndex] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_KEY));
      const idx = SCALES.indexOf(saved as (typeof SCALES)[number]);
      return idx >= 0 ? idx : DEFAULT_INDEX;
    } catch {
      return DEFAULT_INDEX;
    }
  });

  useEffect(() => {
    const pct = SCALES[scaleIndex] ?? 100;
    document.documentElement.style.fontSize = pct === 100 ? '' : `${pct}%`;
    try {
      if (pct === 100) localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, String(pct));
    } catch {
      // Ignore storage errors
    }
  }, [scaleIndex]);

  const isDark = variant === 'dark';
  const wrapClass = isDark
    ? 'border-white/20 bg-white/5 text-slate-200'
    : 'border-[#d6d3cc] bg-[#faf9f6] text-[#3d3b37]';
  const dividerClass = isDark ? 'border-white/15' : 'border-[#d6d3cc]';
  const activeClass = isDark ? 'bg-[#c8a45e] text-[#08192e]' : 'bg-[#0b2545] text-white';
  const hoverClass = isDark ? 'hover:bg-white/15' : 'hover:bg-[#efede8]';
  const currentPct = SCALES[scaleIndex];

  return (
    <div
      role="group"
      aria-label="Text size adjustment"
      title={`Text size: ${currentPct}%`}
      className={`inline-flex h-10 items-stretch border select-none ${wrapClass}`}
    >
      <button
        type="button"
        onClick={() => setScaleIndex((i) => Math.max(0, i - 1))}
        disabled={scaleIndex === 0}
        aria-label="Decrease text size"
        className={`px-2.5 text-[11px] font-semibold tracking-tight transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#0b2545] ${hoverClass} ${
          scaleIndex < DEFAULT_INDEX ? activeClass : ''
        }`}
      >
        A<span className="align-super text-[9px]">−</span>
      </button>

      <button
        type="button"
        onClick={() => setScaleIndex(DEFAULT_INDEX)}
        aria-label="Reset text size to default"
        aria-pressed={scaleIndex === DEFAULT_INDEX}
        className={`border-x px-2.5 text-[12px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0b2545] ${dividerClass} ${hoverClass} ${
          scaleIndex === DEFAULT_INDEX ? activeClass : ''
        }`}
      >
        A
      </button>

      <button
        type="button"
        onClick={() => setScaleIndex((i) => Math.min(SCALES.length - 1, i + 1))}
        disabled={scaleIndex === SCALES.length - 1}
        aria-label="Increase text size"
        className={`px-2.5 text-[13px] font-semibold tracking-tight transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#0b2545] ${hoverClass} ${
          scaleIndex > DEFAULT_INDEX ? activeClass : ''
        }`}
      >
        A<span className="align-super text-[9px]">+</span>
      </button>
    </div>
  );
};
