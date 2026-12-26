import React from 'react';

interface CollaboratorsLogoProps {
  compact?: boolean;
  theme?: 'light' | 'dark';
  showSubtitle?: boolean;
  subtitle?: string;
}

export const CollaboratorsLogo: React.FC<CollaboratorsLogoProps> = ({
  compact = false,
  theme = 'light',
}) => {
  const isDark = theme === 'dark';
  const textColor = isDark ? 'text-white' : 'text-[#0b2545]';
  const gradId = isDark ? 'collabLogoGradDark' : 'collabLogoGradLight';

  return (
    <div className="inline-flex items-center space-x-2.5 select-none">
      <svg
        className={compact ? 'w-7 h-7 drop-shadow-xs' : 'w-8 h-8 sm:w-9 sm:h-9 drop-shadow-sm'}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="24" x2="44" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor={isDark ? '#e2c28c' : '#9a7b4f'} />
            <stop offset="0.5" stopColor={isDark ? '#c8a45e' : '#0b2545'} />
            <stop offset="1" stopColor={isDark ? '#9a7b4f' : '#0b2545'} />
          </linearGradient>
        </defs>
        <path
          d="M15 15C10.0294 15 6 19.0294 6 24C6 28.9706 10.0294 33 15 33C19.9706 33 24 24 24 24C24 24 28.0294 15 33 15C37.9706 15 42 19.0294 42 24C42 28.9706 37.9706 33 33 33C28.0294 33 24 24 24 24C24 24 19.9706 15 15 15Z"
          stroke={`url(#${gradId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className={
          compact
            ? `text-lg font-extrabold tracking-tight ${textColor}`
            : `text-2xl font-extrabold tracking-tight ${textColor}`
        }
      >
        Collaborators
      </span>
    </div>
  );
};
