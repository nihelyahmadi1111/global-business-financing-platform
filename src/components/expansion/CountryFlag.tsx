import React from 'react';
import type { DestinationCountryCode } from '../../types/expansion.ts';

export const CountryFlag: React.FC<{
  code: DestinationCountryCode | string;
  className?: string;
}> = ({ code, className = 'w-7 h-5 rounded-sm border border-slate-200 shrink-0' }) => {
  const c = code.toUpperCase();

  switch (c) {
    case 'CH':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Switzerland flag">
          <rect width="30" height="20" fill="#D52B1E" />
          <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
          <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
        </svg>
      );
    case 'FR':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="France flag">
          <rect width="10" height="20" x="0" fill="#002395" />
          <rect width="10" height="20" x="10" fill="#FFFFFF" />
          <rect width="10" height="20" x="20" fill="#ED2939" />
        </svg>
      );
    case 'NL':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Netherlands flag">
          <rect width="30" height="6.67" y="0" fill="#AE1C28" />
          <rect width="30" height="6.67" y="6.66" fill="#FFFFFF" />
          <rect width="30" height="6.67" y="13.33" fill="#21468B" />
        </svg>
      );
    case 'BE':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Belgium flag">
          <rect width="10" height="20" x="0" fill="#000000" />
          <rect width="10" height="20" x="10" fill="#FAE042" />
          <rect width="10" height="20" x="20" fill="#ED2939" />
        </svg>
      );
    case 'LU':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Luxembourg flag">
          <rect width="30" height="6.67" y="0" fill="#EA141D" />
          <rect width="30" height="6.67" y="6.66" fill="#FFFFFF" />
          <rect width="30" height="6.67" y="13.33" fill="#51ADDA" />
        </svg>
      );
    case 'MT':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Malta flag">
          <rect width="15" height="20" x="0" fill="#FFFFFF" />
          <rect width="15" height="20" x="15" fill="#CF142B" />
          <path d="M5.2 3.5h1.6v1.7h1.7v1.6H6.8v1.7H5.2V6.8H3.5V5.2h1.7V3.5z" fill="#94A3B8" stroke="#64748B" strokeWidth="0.4" />
        </svg>
      );
    case 'PL':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Poland flag">
          <rect width="30" height="10" y="0" fill="#FFFFFF" />
          <rect width="30" height="10" y="10" fill="#DC143C" />
        </svg>
      );
    case 'CZ':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Czechia flag">
          <rect width="30" height="10" y="0" fill="#FFFFFF" />
          <rect width="30" height="10" y="10" fill="#D7141A" />
          <polygon points="0,0 15,10 0,20" fill="#11457E" />
        </svg>
      );
    case 'IE':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Ireland flag">
          <rect width="10" height="20" x="0" fill="#169B62" />
          <rect width="10" height="20" x="10" fill="#FFFFFF" />
          <rect width="10" height="20" x="20" fill="#FF883E" />
        </svg>
      );
    case 'DK':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Denmark flag">
          <rect width="30" height="20" fill="#C60C30" />
          <rect width="3.5" height="20" x="9" fill="#FFFFFF" />
          <rect width="30" height="3.5" y="8.25" fill="#FFFFFF" />
        </svg>
      );
    case 'CA':
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="Canada flag">
          <rect width="7.5" height="20" x="0" fill="#FF0000" />
          <rect width="15" height="20" x="7.5" fill="#FFFFFF" />
          <rect width="7.5" height="20" x="22.5" fill="#FF0000" />
          <path d="M15 4.2l1.1 2.7 2.2-.8-.8 2.4 2 1-1.6 1.2.4 1.3-2.5-.3v2.5h-1.6v-2.5l-2.5.3.4-1.3-1.6-1.2 2-1-.8-2.4 2.2.8z" fill="#FF0000" />
        </svg>
      );
    case 'US':
    default:
      return (
        <svg viewBox="0 0 30 20" className={className} aria-label="United States flag">
          <rect width="30" height="20" fill="#FFFFFF" />
          {[0, 2, 4, 6, 8, 10, 12].map((i) => (
            <rect key={i} width="30" height={20 / 13} y={(i * 20) / 13} fill="#B22234" />
          ))}
          <rect width="13" height={(7 * 20) / 13} fill="#3C3B6E" />
          <circle cx="3.2" cy="2.6" r="0.6" fill="#FFFFFF" />
          <circle cx="6.5" cy="2.6" r="0.6" fill="#FFFFFF" />
          <circle cx="9.8" cy="2.6" r="0.6" fill="#FFFFFF" />
          <circle cx="4.8" cy="5.2" r="0.6" fill="#FFFFFF" />
          <circle cx="8.2" cy="5.2" r="0.6" fill="#FFFFFF" />
          <circle cx="3.2" cy="7.8" r="0.6" fill="#FFFFFF" />
          <circle cx="6.5" cy="7.8" r="0.6" fill="#FFFFFF" />
          <circle cx="9.8" cy="7.8" r="0.6" fill="#FFFFFF" />
        </svg>
      );
  }
};
