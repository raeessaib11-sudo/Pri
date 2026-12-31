import React from 'react';
import { Minus, Pause, Play, Plus, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type {
  ButtonPosition,
  ButtonStyle,
  CustomWidgetConfig,
  InterfaceStyle,
  Track,
  WidgetStyle,
} from '../types/audio';
import { formatDuration } from '../utils/formatters';

export function getInterfaceCardClasses(style: InterfaceStyle): string {
  switch (style) {
    case 'minimal_flat':
      return 'rounded-lg border border-[var(--rp-border)] bg-[var(--rp-surface)]';
    case 'card_deck':
      return 'rounded-3xl border border-[var(--rp-border)] bg-[var(--rp-surface)] shadow-xl';
    case 'compact_pro':
      return 'rounded-xl border border-[var(--rp-border)] bg-[var(--rp-surface)]';
    case 'ios_classic':
    default:
      return 'rounded-2xl border border-[var(--rp-border)] bg-[var(--rp-surface)]';
  }
}

export function getPlayButtonClasses(style: ButtonStyle, size: 'sm' | 'md' | 'lg' = 'md'): string {
  const dim =
    size === 'sm'
      ? 'w-9 h-9'
      : size === 'lg'
      ? 'w-[70px] h-[70px]'
      : 'w-11 h-11';

  switch (style) {
    case 'pill_capsule':
      return `${
        size === 'lg' ? 'px-9 h-[64px]' : size === 'sm' ? 'px-4 h-9' : 'px-5 h-11'
      } rounded-full bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] shadow-lg`;
    case 'square_amp':
      return `${dim} rounded-xl bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] shadow-md`;
    case 'outline_ring':
      return `${dim} rounded-full border-2 border-[var(--rp-accent)] text-[var(--rp-accent)] bg-transparent`;
    case 'ios_round':
    default:
      return `${dim} rounded-full bg-[var(--rp-play-bg)] text-[var(--rp-play-fg)] shadow-md`;
  }
}

export function getStepButtonClasses(style: ButtonStyle): string {
  switch (style) {
    case 'square_amp':
      return 'min-w-[42px] min-h-[42px] rounded-xl bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)]';
    case 'outline_ring':
      return 'min-w-[42px] min-h-[42px] rounded-full border border-[var(--rp-border)] text-[var(--rp-text)]';
    case 'pill_capsule':
      return 'min-w-[42px] min-h-[42px] rounded-full bg-[var(--rp-surface-2)] text-[var(--rp-text)]';
    case 'ios_round':
    default:
      return 'min-w-[42px] min-h-[42px] rounded-full text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)]';
  }
}

export function getAlignmentClasses(position: ButtonPosition): string {
  switch (position) {
    case 'left':
      return 'justify-start';
    case 'right':
      return 'justify-end';
    case 'split':
      return 'justify-between w-full';
    case 'center':
    default:
      return 'justify-center';
  }
}

interface PlayerWidgetProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  widgetStyle: WidgetStyle;
  customConfig: CustomWidgetConfig;
  buttonStyle: ButtonStyle;
  buttonPosition: ButtonPosition;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (time: number) => void;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
}

export const PlayerWidget: React.FC<PlayerWidgetProps> = ({
  track,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  widgetStyle,
  customConfig,
  buttonStyle,
  buttonPosition,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onToggleMute,
}) => {
  const songTitle = track ? track.title : 'Raees Player — No Song Selected';
  const progressPct =
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const volPct = Math.round((muted ? 0 : volume) * 100);

  const cornerClass =
    widgetStyle === 'pill_deck'
      ? 'rounded-3xl'
      : widgetStyle === 'minimal_strip'
      ? 'rounded-lg'
      : widgetStyle === 'stacked_card'
      ? 'rounded-2xl shadow-lg'
      : widgetStyle === 'custom'
      ? customConfig.cornerStyle === 'pill'
        ? 'rounded-3xl'
        : customConfig.cornerStyle === 'sharp'
        ? 'rounded-md'
        : 'rounded-2xl'
      : 'rounded-2xl';

  const padClass =
    widgetStyle === 'minimal_strip' || (widgetStyle === 'custom' && customConfig.compactLayout)
      ? 'px-3.5 py-2.5 gap-2'
      : 'px-4 py-3.5 gap-3';

  const showBack = widgetStyle !== 'custom' || customConfig.showBackButton;
  const showTimeLabels = widgetStyle !== 'custom' || customConfig.showTimeLabels;
  const showVolBtns = widgetStyle !== 'custom' || customConfig.showVolumeButtons;
  const timelineFirst =
    widgetStyle === 'stacked_card' ||
    (widgetStyle === 'custom' && customConfig.controlsOrder === 'timeline_first') ||
    buttonPosition === 'split';

  const timeLineNode = (
    <div className="flex items-center gap-2 w-full">
      {showTimeLabels && (
        <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)] w-9 shrink-0">
          {formatDuration(currentTime)}
        </span>
      )}
      <div className="relative h-5 flex-1 flex items-center">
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
          aria-label="Widget music time liner"
          onChange={(e) => onSeek(parseFloat(e.target.value))}
          className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
        />
      </div>
      {showTimeLabels && (
        <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)] w-9 text-right shrink-0">
          {formatDuration(duration)}
        </span>
      )}
    </div>
  );

  const controlsAndVolumeNode = (
    <div className="flex flex-wrap items-center justify-between gap-2.5 w-full">
      <div className={`flex items-center gap-1.5 ${getAlignmentClasses(buttonPosition)}`}>
        {showBack && (
          <button
            type="button"
            onClick={onPrevious}
            aria-label="Widget back song"
            className={`${getStepButtonClasses(buttonStyle)} flex items-center justify-center active:scale-95 transition-transform shrink-0`}
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>
        )}
        <button
          type="button"
          onClick={onTogglePlayPause}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          className={`${getPlayButtonClasses(buttonStyle, 'sm')} flex items-center justify-center active:scale-95 transition-transform shrink-0`}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Widget next song"
          className={`${getStepButtonClasses(buttonStyle)} flex items-center justify-center active:scale-95 transition-transform shrink-0`}
        >
          <SkipForward className="w-4 h-4 fill-current" />
        </button>
      </div>

      {/* Volume Liner */}
      <div className="flex items-center gap-1 flex-1 min-w-[135px] max-w-[230px]">
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute widget volume' : 'Mute widget volume'}
          className="min-w-[30px] min-h-[34px] flex items-center justify-center text-[var(--rp-muted)] hover:text-[var(--rp-text)] shrink-0"
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
        {showVolBtns && (
          <button
            type="button"
            onClick={() => onVolumeChange(volume - 0.1)}
            aria-label="Widget volume down"
            className="min-w-[26px] min-h-[34px] flex items-center justify-center text-[var(--rp-muted)] hover:text-[var(--rp-text)] shrink-0"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        )}
        <div className="relative h-5 flex-1 flex items-center">
          <div className="w-full h-1.5 rounded-full bg-[var(--rp-track)] overflow-hidden pointer-events-none">
            <div
              style={{ width: `${volPct}%` }}
              className="h-full bg-[var(--rp-accent)] rounded-full"
            />
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            aria-label="Widget volume liner"
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
          />
        </div>
        {showVolBtns && (
          <button
            type="button"
            onClick={() => onVolumeChange(volume + 0.1)}
            aria-label="Widget volume up"
            className="min-w-[26px] min-h-[34px] flex items-center justify-center text-[var(--rp-muted)] hover:text-[var(--rp-text)] shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  // Widget strictly displays ONLY song name, push/back/next buttons, time liner, and volume liner — NO album wallpaper
  return (
    <div
      className={`w-full bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col ${cornerClass} ${padClass}`}
    >
      <div className="flex items-center justify-between gap-2 min-w-0">
        <p className="text-sm font-display font-semibold text-[var(--rp-text)] truncate">
          {songTitle}
        </p>
      </div>

      {timelineFirst ? (
        <>
          {timeLineNode}
          {controlsAndVolumeNode}
        </>
      ) : (
        <>
          {controlsAndVolumeNode}
          {timeLineNode}
        </>
      )}
    </div>
  );
};
