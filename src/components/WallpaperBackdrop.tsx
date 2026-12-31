import React from 'react';
import type { WallpaperMode } from '../types/audio';

interface WallpaperBackdropProps {
  mode: WallpaperMode;
}

export const WallpaperBackdrop: React.FC<WallpaperBackdropProps> = ({ mode }) => {
  if (mode === 'none') return null;

  if (mode === 'music_logo') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center select-none"
      >
        <svg
          viewBox="0 0 320 320"
          className="w-72 h-72 sm:w-96 sm:h-96 opacity-[0.07]"
          fill="none"
        >
          <circle cx="160" cy="160" r="136" stroke="currentColor" strokeWidth="3" />
          <circle cx="160" cy="160" r="96" stroke="currentColor" strokeWidth="2" strokeDasharray="8 8" />
          <path
            d="M138 206V116l84-16v84"
            stroke="var(--rp-accent)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="118" cy="212" r="24" fill="var(--rp-accent)" />
          <circle cx="202" cy="190" r="24" fill="var(--rp-accent)" />
        </svg>
      </div>
    );
  }

  if (mode === 'studio_wave') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden flex items-center justify-center select-none"
      >
        <svg
          viewBox="0 0 800 300"
          preserveAspectRatio="none"
          className="w-full h-72 opacity-[0.12]"
          fill="none"
        >
          <path
            d="M0 150 Q 100 50, 200 150 T 400 150 T 600 150 T 800 150"
            stroke="var(--rp-accent)"
            strokeWidth="2.5"
          />
          <path
            d="M0 150 Q 100 240, 200 150 T 400 150 T 600 150 T 800 150"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M0 150 Q 80 90, 160 150 T 320 150 T 480 150 T 640 150 T 800 150"
            stroke="var(--rp-accent)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </svg>
      </div>
    );
  }

  // aurora_mesh
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className="absolute -top-24 -right-20 w-80 h-80 rounded-full blur-3xl opacity-20"
        style={{ background: 'var(--rp-accent)' }}
      />
      <div
        className="absolute -bottom-24 -left-20 w-72 h-72 rounded-full blur-3xl opacity-15"
        style={{ background: 'var(--rp-accent)' }}
      />
    </div>
  );
};
