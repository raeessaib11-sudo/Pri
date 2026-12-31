import React, { useEffect, useRef } from 'react';
import type { VisualizerMode } from '../types/audio';

interface SpectrumVisualizerProps {
  analyser: AnalyserNode | null;
  isPlaying: boolean;
  mode: VisualizerMode;
  onModeChange: (mode: VisualizerMode) => void;
}

export const SpectrumVisualizer: React.FC<SpectrumVisualizerProps> = ({
  analyser,
  isPlaying,
  mode,
  onModeChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const bufferLength = analyser ? analyser.frequencyBinCount : 64;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const targetW = Math.floor(rect.width * dpr);
      const targetH = Math.floor(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const styles = getComputedStyle(document.documentElement);
      const accentColor = styles.getPropertyValue('--rp-accent').trim() || '#FA243C';
      const mutedColor = styles.getPropertyValue('--rp-muted').trim() || '#9A9AA0';
      const trackColor = styles.getPropertyValue('--rp-track').trim() || 'rgba(255,255,255,0.16)';

      // Subtle reference baseline
      ctx.strokeStyle = trackColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, rect.height - 1);
      ctx.lineTo(rect.width, rect.height - 1);
      ctx.stroke();

      if (mode === 'spectrum') {
        if (analyser && isPlaying) {
          analyser.getByteFrequencyData(dataArray);
        } else {
          dataArray.fill(0);
        }

        const barCount = 44;
        const gap = 3;
        const barWidth = Math.max(2, (rect.width - gap * (barCount - 1)) / barCount);

        for (let i = 0; i < barCount; i++) {
          const binIndex = Math.min(bufferLength - 1, Math.floor((i / barCount) * (bufferLength * 0.72)));
          const val = isPlaying && analyser ? dataArray[binIndex] / 255 : 0.04;
          const barH = Math.max(3, val * (rect.height - 6));
          const x = i * (barWidth + gap);
          const y = rect.height - barH;

          ctx.fillStyle = val > 0.62 ? accentColor : val > 0.25 ? mutedColor : trackColor;
          ctx.beginPath();
          ctx.roundRect(x, y, barWidth, barH, [2, 2, 0, 0]);
          ctx.fill();
        }
      } else {
        if (analyser && isPlaying) {
          analyser.getByteTimeDomainData(dataArray);
        } else {
          dataArray.fill(128);
        }

        ctx.strokeStyle = isPlaying ? accentColor : trackColor;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        const sliceWidth = rect.width / bufferLength;
        let x = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * rect.height) / 2;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
          x += sliceWidth;
        }
        ctx.stroke();
      }

      ctx.restore();

      if (!prefersReducedMotion && isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [analyser, isPlaying, mode]);

  return (
    <div className="flex flex-col gap-2 w-full">
      <div className="flex items-center justify-between gap-4">
        <span className="text-xs font-medium text-[var(--rp-muted)]">
          Real-Time Output Analyzer
        </span>
        <div className="flex items-center gap-1 p-0.5 bg-[var(--rp-bg)] rounded-md border border-[var(--rp-border)]">
          <button
            type="button"
            onClick={() => onModeChange('spectrum')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              mode === 'spectrum'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
            }`}
          >
            Spectrum
          </button>
          <button
            type="button"
            onClick={() => onModeChange('oscilloscope')}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              mode === 'oscilloscope'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
            }`}
          >
            Waveform
          </button>
        </div>
      </div>
      <div className="h-16 w-full rounded-md bg-[var(--rp-bg)] border border-[var(--rp-border)] px-2.5 py-1.5 overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>
    </div>
  );
};
