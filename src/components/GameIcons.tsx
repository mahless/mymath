import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Official App Logo Icon matching public/icon.svg's exact 5 colors:
 * #3B5BDB (Royal Blue), #1E293B (Deep Slate Navy), #FFFFFF (White),
 * #F59E0B (Amber Gold), #14B8A6 (Bright Teal).
 */
export const AppLogoIcon: React.FC<IconProps> = ({ className = 'h-12 w-12' }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="appLogoBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#3B5BDB" />
        <stop offset="100%" stopColor="#1E293B" />
      </linearGradient>
    </defs>
    {/* Cartoon bottom ledge shadow */}
    <rect x="0" y="3" width="48" height="45" rx="13" fill="#0F172A" opacity="0.32" />
    {/* Main icon face */}
    <rect x="0" y="0" width="48" height="45" rx="13" fill="url(#appLogoBg)" />
    {/* Subtle top cartoon gloss */}
    <rect x="3" y="2.5" width="42" height="10" rx="8" fill="#FFFFFF" opacity="0.14" />
    {/* Horizontal cross tiles */}
    <rect x="7" y="18" width="9" height="9" rx="2.5" fill="#FFFFFF" />
    <rect x="19.5" y="18" width="9" height="9" rx="2.5" fill="#F59E0B" />
    <rect x="32" y="18" width="9" height="9" rx="2.5" fill="#FFFFFF" />
    {/* Vertical cross tiles */}
    <rect x="19.5" y="5.5" width="9" height="9" rx="2.5" fill="#FFFFFF" opacity="0.9" />
    <rect x="19.5" y="30.5" width="9" height="9" rx="2.5" fill="#14B8A6" />
  </svg>
);

/**
 * Lightweight 2D Cartoon MathCross icon (Royal Blue theme)
 */
export const MathGameIcon: React.FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="2" y="4" width="32" height="30" rx="9" fill="#1E328A" />
    <rect x="2" y="2" width="32" height="29" rx="9" fill="#3B5BDB" />
    <rect x="5" y="4" width="26" height="6" rx="3" fill="#FFFFFF" opacity="0.22" />
    {/* + sign */}
    <path d="M11 9.5v6M8 12.5h6" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    {/* - sign */}
    <path d="M22 12.5h6" stroke="#FBBF24" strokeWidth="2.4" strokeLinecap="round" />
    {/* × sign */}
    <path d="M8.8 20.3l4.4 4.4M13.2 20.3l-4.4 4.4" stroke="#2DD4BF" strokeWidth="2.4" strokeLinecap="round" />
    {/* = sign */}
    <path d="M22 21h6M22 24.5h6" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/**
 * Lightweight 2D Cartoon Sudoku icon (Bright Teal theme)
 */
export const SudokuGameIcon: React.FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="2" y="4" width="32" height="30" rx="9" fill="#0F766E" />
    <rect x="2" y="2" width="32" height="29" rx="9" fill="#14B8A6" />
    <rect x="5" y="4" width="26" height="5" rx="2.5" fill="#FFFFFF" opacity="0.24" />
    {/* 3x3 tactile mini tiles */}
    <rect x="7" y="7" width="6.5" height="6" rx="1.8" fill="#FFFFFF" />
    <rect x="14.75" y="7" width="6.5" height="6" rx="1.8" fill="#F59E0B" />
    <rect x="22.5" y="7" width="6.5" height="6" rx="1.8" fill="#FFFFFF" opacity="0.85" />
    <rect x="7" y="14" width="6.5" height="6" rx="1.8" fill="#FFFFFF" opacity="0.82" />
    <rect x="14.75" y="14" width="6.5" height="6" rx="1.8" fill="#FFFFFF" />
    <rect x="22.5" y="14" width="6.5" height="6" rx="1.8" fill="#3B5BDB" />
    <rect x="7" y="21" width="6.5" height="6" rx="1.8" fill="#1E293B" opacity="0.85" />
    <rect x="14.75" y="21" width="6.5" height="6" rx="1.8" fill="#FFFFFF" opacity="0.82" />
    <rect x="22.5" y="21" width="6.5" height="6" rx="1.8" fill="#FFFFFF" />
  </svg>
);

/**
 * Lightweight 2D Cartoon X.O icon (Deep Slate Navy theme)
 */
export const XOGameIcon: React.FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="2" y="4" width="32" height="30" rx="9" fill="#0F172A" />
    <rect x="2" y="2" width="32" height="29" rx="9" fill="#1E293B" />
    <rect x="5" y="4" width="26" height="5" rx="2.5" fill="#FFFFFF" opacity="0.14" />
    {/* Divider lines */}
    <path d="M18 7.5v18M8 16.5h20" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.24" />
    {/* X mark (Royal Blue / Crisp Light Blue) */}
    <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" stroke="#5C7CFA" strokeWidth="2.6" strokeLinecap="round" />
    {/* O mark (Bright Teal) */}
    <circle cx="24" cy="12" r="3" fill="none" stroke="#2DD4BF" strokeWidth="2.5" />
    {/* Bottom X & O */}
    <circle cx="12" cy="21.5" r="3" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
    <path d="M21.5 19l5 5M26.5 19l-5 5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);

/**
 * Lightweight 2D Cartoon Crossword icon (Amber Gold theme)
 */
export const CrosswordGameIcon: React.FC<IconProps> = ({ className = 'h-7 w-7' }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
    <rect x="2" y="4" width="32" height="30" rx="9" fill="#B45309" />
    <rect x="2" y="2" width="32" height="29" rx="9" fill="#F59E0B" />
    <rect x="5" y="4" width="26" height="5" rx="2.5" fill="#FFFFFF" opacity="0.34" />
    {/* Crossed white & navy word tiles */}
    <rect x="6.5" y="13" width="7" height="7" rx="2" fill="#FFFFFF" />
    <rect x="14.5" y="13" width="7" height="7" rx="2" fill="#3B5BDB" />
    <rect x="22.5" y="13" width="7" height="7" rx="2" fill="#FFFFFF" />
    <rect x="14.5" y="5.5" width="7" height="6.5" rx="2" fill="#FFFFFF" opacity="0.92" />
    <rect x="14.5" y="21" width="7" height="6.5" rx="2" fill="#14B8A6" />
    {/* Subtle blocked squares */}
    <rect x="6.5" y="21" width="7" height="6.5" rx="2" fill="#1E293B" opacity="0.88" />
    <rect x="22.5" y="5.5" width="7" height="6.5" rx="2" fill="#1E293B" opacity="0.88" />
  </svg>
);
