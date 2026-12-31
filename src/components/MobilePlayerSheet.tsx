import React from 'react';
import {
  Cast,
  ChevronDown,
  Heart,
  ListMusic,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AlbumArtMode,
  ButtonPosition,
  ButtonStyle,
  RepeatMode,
  Track,
  VisualizerMode,
  WallpaperMode,
} from '../types/audio';
import { formatDuration } from '../utils/formatters';
import { CoverArt } from './CoverArt';
import { getAlignmentClasses, getPlayButtonClasses, getStepButtonClasses } from './PlayerWidget';
import { WallpaperBackdrop } from './WallpaperBackdrop';

interface MobilePlayerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackSpeed: number;
  albumArtMode: AlbumArtMode;
  wallpaperMode: WallpaperMode;
  buttonStyle: ButtonStyle;
  buttonPosition: ButtonPosition;
  analyser: AnalyserNode | null;
  visualizerMode: VisualizerMode;
  onVisualizerModeChange: (mode: VisualizerMode) => void;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenEqualizer: () => void;
  onOpenQueue: () => void;
  onOpenOutputModal: () => void;
}

export const MobilePlayerSheet: React.FC<MobilePlayerSheetProps> = ({
  isOpen,
  onClose,
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  playbackSpeed,
  albumArtMode,
  wallpaperMode,
  buttonStyle,
  buttonPosition,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleShuffle,
  onCycleRepeat,
  onToggleFavorite,
  onOpenEqualizer,
  onOpenQueue,
  onOpenOutputModal,
}) => {
  if (!isOpen || !track) return null;

  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const volumePct = Math.round((muted ? 0 : volume) * 100);
  const remaining = Math.max(0, duration - currentTime);

  const timelineSection = (
    <div className="flex flex-col gap-2">
      <div className="relative h-6 flex items-center">
        <div className="w-full h-1.5 rounded-full bg-[var(--rp-track)] overflow-hidden pointer-events-none">
          <div
            style={{ width: `${progressPct}%` }}
            className="h-full bg-[var(--rp-accent)] rounded-full"
          />
        </div>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 1)}
          aria-label="Song playing timeline"
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
        />
      </div>
      <div className="flex items-center justify-between font-mono tabular-nums text-xs text-[var(--rp-muted)]">
        <span>{formatDuration(currentTime)}</span>
        <span>-{formatDuration(remaining)}</span>
      </div>
    </div>
  );

  const transportSection = (
    <div className={`flex items-center gap-2 py-1 ${getAlignmentClasses(buttonPosition)}`}>
      <button
        type="button"
        onClick={onToggleShuffle}
        aria-label="Toggle shuffle"
        className={`min-w-[40px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
          shuffle ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
        }`}
      >
        <Shuffle className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={onPrevious}
        aria-label="Back song"
        className={`${getStepButtonClasses(buttonStyle)} flex items-center justify-center active:scale-90 transition-transform`}
      >
        <SkipBack className="w-7 h-7 fill-current" />
      </button>

      <button
        type="button"
        onClick={onTogglePlayPause}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        className={`${getPlayButtonClasses(buttonStyle, 'lg')} flex items-center justify-center active:scale-95 transition-transform shrink-0`}
      >
        {isPlaying ? (
          <Pause className="w-8 h-8 fill-current" />
        ) : (
          <Play className="w-8 h-8 fill-current ml-1" />
        )}
      </button>

      <button
        type="button"
        onClick={onNext}
        aria-label="Next song"
        className={`${getStepButtonClasses(buttonStyle)} flex items-center justify-center active:scale-90 transition-transform`}
      >
        <SkipForward className="w-7 h-7 fill-current" />
      </button>

      <button
        type="button"
        onClick={onCycleRepeat}
        aria-label={`Repeat: ${repeat}`}
        className={`min-w-[40px] min-h-[44px] flex items-center justify-center rounded-full transition-colors ${
          repeat !== 'off' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
        }`}
      >
        {repeat === 'one' ? (
          <Repeat1 className="w-5 h-5" />
        ) : (
          <Repeat className="w-5 h-5" />
        )}
      </button>
    </div>
  );

  return (
    <div className="lg:hidden fixed inset-0 z-50 bg-[var(--rp-bg)] text-[var(--rp-text)] flex flex-col pt-safe pb-safe overflow-y-auto">
      <WallpaperBackdrop mode={wallpaperMode} />

      {/* Grabber Handle */}
      <div className="relative z-10 pt-2.5 pb-1 flex justify-center shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Collapse now playing"
          className="w-10 h-1.5 rounded-full bg-[var(--rp-track)]"
        />
      </div>

      {/* Top Row */}
      <div className="relative z-10 flex items-center justify-between px-5 py-1.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          aria-label="Minimize player"
          className="min-w-[44px] min-h-[44px] flex items-center justify-start text-[var(--rp-text)] opacity-80 active:scale-95 transition-transform"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <span className="text-xs font-medium text-[var(--rp-muted)] truncate">
          {playbackSpeed !== 1 ? `Now Playing · ${playbackSpeed}x` : 'Now Playing'}
        </span>

        <button
          type="button"
          onClick={() => onToggleFavorite(track.id)}
          aria-label={track.favorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`min-w-[44px] min-h-[44px] flex items-center justify-end transition-colors ${
            track.favorite ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
          }`}
        >
          <Heart className={`w-5 h-5 ${track.favorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 px-7 pb-5 pt-2 flex flex-col justify-between gap-5 max-w-md mx-auto w-full">
        {albumArtMode !== 'hidden' ? (
          <>
            <div className="w-full max-w-[300px] mx-auto py-1">
              <div
                className={`transition-transform duration-300 ease-out ${
                  isPlaying ? 'scale-100' : 'scale-[0.93]'
                }`}
              >
                <CoverArt
                  src={track.coverUrl}
                  alt={track.title}
                  size="xl"
                  className="rounded-2xl shadow-2xl"
                  albumArtMode={albumArtMode}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <h2 className="text-2xl font-display font-bold tracking-tight text-[var(--rp-text)] truncate">
                {track.title}
              </h2>
              <p className="text-base text-[var(--rp-muted)] truncate">{track.artist}</p>
            </div>
          </>
        ) : (
          <div className="py-6 flex flex-col items-center justify-center text-center gap-2">
            <span className="text-xs font-medium text-[var(--rp-muted)]">Raees Player</span>
            <h2 className="text-2xl font-display font-bold tracking-tight text-[var(--rp-text)]">
              {track.title}
            </h2>
            <p className="text-base text-[var(--rp-muted)]">{track.artist}</p>
          </div>
        )}

        {buttonPosition === 'split' ? (
          <>
            {transportSection}
            {timelineSection}
          </>
        ) : (
          <>
            {timelineSection}
            {transportSection}
          </>
        )}

        {/* Volume Line */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute volume' : 'Mute volume'}
            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[var(--rp-muted)] active:scale-95 shrink-0"
          >
            {muted || volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onVolumeChange(volume - 0.1)}
            aria-label="Volume down"
            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[var(--rp-muted)] active:scale-95 shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="relative h-6 flex-1 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-[var(--rp-track)] overflow-hidden pointer-events-none">
              <div
                style={{ width: `${volumePct}%` }}
                className="h-full bg-[var(--rp-accent)] rounded-full"
              />
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              aria-label="Volume level"
              onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
              className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
            />
          </div>
          <button
            type="button"
            onClick={() => onVolumeChange(volume + 0.1)}
            aria-label="Volume up"
            className="min-w-[36px] min-h-[40px] flex items-center justify-center text-[var(--rp-muted)] active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Bottom Utility Row */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenEqualizer();
            }}
            className="min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-xs font-medium text-[var(--rp-text)] active:scale-95 transition-transform whitespace-nowrap"
          >
            <Sliders className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />
            <span>EQ &amp; Amp</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenOutputModal();
            }}
            className="min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-xs font-medium text-[var(--rp-text)] active:scale-95 transition-transform whitespace-nowrap"
          >
            <Cast className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />
            <span>Cast / BT</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenQueue();
            }}
            className="min-h-[44px] px-2.5 flex items-center justify-center gap-1.5 rounded-full bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-xs font-medium text-[var(--rp-text)] active:scale-95 transition-transform whitespace-nowrap"
          >
            <ListMusic className="w-3.5 h-3.5 text-[var(--rp-muted)] shrink-0" />
            <span>Queue</span>
          </button>
        </div>
      </div>
    </div>
  );
};
