import React from 'react';

interface CollaboratorsLogoProps {
  compact?: boolean;
  theme?: 'light' | 'dark';
}

export const CollaboratorsLogo: React.FC<CollaboratorsLogoProps> = ({
  compact = false,
  theme = 'light',
}) => {
  const textColor = theme === 'dark' ? 'text-white' : 'text-slate-900';

  return (
    <div className="inline-flex items-center space-x-2.5 select-none">
      <svg
        className={compact ? 'w-7 h-7 drop-shadow-xs' : 'w-8 h-8 sm:w-9 sm:h-9 drop-shadow-sm'}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="examPortalLogoGrad" x1="4" y1="24" x2="44" y2="24" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2f664c" />
            <stop offset="0.5" stopColor="#234d39" />
            <stop offset="1" stopColor="#234d39" />
          </linearGradient>
        </defs>
        <path
          d="M15 15C10.0294 15 6 19.0294 6 24C6 28.9706 10.0294 33 15 33C19.9706 33 24 24 24 24C24 24 28.0294 15 33 15C37.9706 15 42 19.0294 42 24C42 28.9706 37.9706 33 33 33C28.0294 33 24 24 24 24C24 24 19.9706 15 15 15Z"
          stroke="url(#examPortalLogoGrad)"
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
