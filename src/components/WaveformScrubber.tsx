import React, { useRef, useState } from 'react';
import { formatDuration } from '../utils/formatters';

interface WaveformScrubberProps {
  waveform: number[];
  currentTime: number;
  duration: number;
  disabled?: boolean;
  onSeek: (time: number) => void;
}

export const WaveformScrubber: React.FC<WaveformScrubberProps> = ({
  waveform,
  currentTime,
  duration,
  disabled = false,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;
  const bars = waveform.length > 0 ? waveform : Array.from({ length: 64 }, () => 0.25);

  const computeRatioFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    const ratio = computeRatioFromClientX(e.clientX);
    onSeek(ratio * duration);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || duration <= 0) return;
    const ratio = computeRatioFromClientX(e.clientX);
    setHoverRatio(ratio);
    if (isDragging) {
      onSeek(ratio * duration);
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="flex items-center gap-3 w-full">
      <span className="font-mono text-xs text-[var(--rp-muted)] w-10 text-right shrink-0">
        {formatDuration(currentTime)}
      </span>

      <div
        ref={containerRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="Audio seek waveform"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        onKeyDown={(e) => {
          if (disabled || duration <= 0) return;
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            onSeek(Math.min(duration, currentTime + 5));
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onSeek(Math.max(0, currentTime - 5));
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          setHoverRatio(null);
          setIsDragging(false);
        }}
        className={`relative h-8 flex-1 flex items-center gap-[2px] select-none touch-none ${
          disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
        }`}
      >
        {bars.map((amp, i) => {
          const barRatio = (i + 0.5) / bars.length;
          const isPassed = barRatio <= progress;
          const isPreview = hoverRatio !== null && !isPassed && barRatio <= hoverRatio;

          return (
            <div
              key={i}
              className="flex-1 h-full flex items-center justify-center"
            >
              <div
                style={{ height: `${Math.max(18, Math.round(amp * 100))}%` }}
                className={`w-full rounded-[1px] transition-colors duration-75 ${
                  isPassed
                    ? 'bg-[var(--rp-accent)]'
                    : isPreview
                    ? 'bg-[var(--rp-muted)]'
                    : 'bg-[var(--rp-track)]'
                }`}
              />
            </div>
          );
        })}

        {hoverRatio !== null && duration > 0 && (
          <div
            style={{ left: `${hoverRatio * 100}%` }}
            className="pointer-events-none absolute -top-6 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[var(--rp-surface)] border border-[var(--rp-border)] font-mono text-[11px] text-[var(--rp-text)] whitespace-nowrap"
          >
            {formatDuration(hoverRatio * duration)}
          </div>
        )}
      </div>

      <span className="font-mono text-xs text-[var(--rp-muted)] w-10 shrink-0">
        {formatDuration(duration)}
      </span>
    </div>
  );
};
