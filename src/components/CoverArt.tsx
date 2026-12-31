import React, { useState } from 'react';
import { Disc3, Music } from 'lucide-react';
import type { AlbumArtMode } from '../types/audio';

interface CoverArtProps {
  src?: string;
  alt: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  albumArtMode?: AlbumArtMode;
}

const SIZE_CLASSES: Record<NonNullable<CoverArtProps['size']>, string> = {
  xs: 'w-9 h-9 rounded',
  sm: 'w-11 h-11 rounded-md',
  md: 'w-14 h-14 rounded-lg',
  lg: 'w-24 h-24 rounded-lg',
  xl: 'w-full aspect-square rounded-lg',
};

export const CoverArt: React.FC<CoverArtProps> = ({
  src,
  alt,
  size = 'sm',
  className = '',
  albumArtMode = 'photo',
}) => {
  const [failed, setFailed] = useState(false);

  if (albumArtMode === 'logo' || !src || failed) {
    const isLogo = albumArtMode === 'logo';
    const IconComp = isLogo ? Music : Disc3;
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 bg-[var(--rp-surface-2)] border border-[var(--rp-border)] flex items-center justify-center ${
          isLogo ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
        } select-none ${className}`}
        aria-label={alt}
      >
        <IconComp
          className={
            size === 'xs' ? 'w-4 h-4' : size === 'lg' || size === 'xl' ? 'w-8 h-8' : 'w-5 h-5'
          }
        />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 object-cover border border-[var(--rp-border)] bg-[var(--rp-surface-2)] ${className}`}
    />
  );
};
