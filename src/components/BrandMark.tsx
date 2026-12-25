import React from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';

/**
 * Abstract geometric mark with no letters, monograms, or brand name.
 * Easily replaceable when branding the platform for a specific institution.
 */
export const AbstractGeometricMark: React.FC<{ className?: string; dark?: boolean }> = ({
  className = 'w-7 h-7',
  dark = false,
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="2" y="4" width="12" height="24" rx="1.5" fill={dark ? '#FAF8F3' : '#10233F'} />
    <rect x="17" y="4" width="13" height="10.5" rx="1.5" fill="#A07F4F" />
    <rect
      x="17"
      y="17.5"
      width="13"
      height="10.5"
      rx="1.5"
      fill={dark ? '#FAF8F3' : '#10233F'}
      opacity={dark ? 0.35 : 0.22}
    />
  </svg>
);

export const NeutralPlatformHeaderMark: React.FC<{ dark?: boolean; compact?: boolean }> = ({
  dark = false,
  compact = false,
}) => {
  const { tr } = useLanguage();
  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-2.5'} whitespace-nowrap shrink-0`}>
      <AbstractGeometricMark className={compact ? 'w-5 h-5 shrink-0' : 'w-6 h-6 shrink-0'} dark={dark} />
      <span
        className={`font-display ${
          compact ? 'text-[13px]' : 'text-[15px]'
        } font-semibold tracking-tight whitespace-nowrap transition-colors duration-300 ${
          dark ? 'text-white' : 'text-[#10233F]'
        }`}
      >
        {tr('Business Financing Platform', 'Plateforme de Financement')}
      </span>
    </div>
  );
};
