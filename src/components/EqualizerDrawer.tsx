import React from 'react';
import {
  Cast,
  ListMusic,
  Minus,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  AMPLIFIER_EQ_SHAPES,
  AMP_SOUND_PROFILES,
  EQ_BANDS,
  EQ_PRESETS,
  SOUND_EFFECT_MODES,
  TONE_PRESET_BUTTONS,
  type AlbumArtMode,
  type AmpSoundMode,
  type AmplifierEqShapeId,
  type PersistedAudioSettings,
  type SoundEffectMode,
  type Track,
} from '../types/audio';
import { formatDuration } from '../utils/formatters';
import { CoverArt } from './CoverArt';

interface EqualizerDrawerProps {
  isOpen: boolean;
  activeTab: 'eq' | 'queue';
  onTabChange: (tab: 'eq' | 'queue') => void;
  onClose: () => void;
  settings: PersistedAudioSettings;
  onToggleEq: () => void;
  onSelectPreset: (presetId: string) => void;
  onBandChange: (index: number, gain: number) => void;
  onToggleAmpBoost: () => void;
  onNudgeAllEqBands: (deltaDb: number) => void;
  onSelectAmpShape: (shapeId: AmplifierEqShapeId) => void;
  onSelectAmpSoundMode: (mode: AmpSoundMode) => void;
  onAmpDriveChange: (db: number) => void;
  onAmpWarmthChange: (level: number) => void;
  onToggleHdQuality: () => void;
  onResetAmpSystem: () => void;
  onOpenOutputModal: () => void;
  onBassChange: (gain: number) => void;
  onSubBassChange: (gain: number) => void;
  onToneChange: (gain: number) => void;
  onSoundEnhanceChange: (level: number) => void;
  onSelectTonePreset: (presetId: string) => void;
  onResetBassAndTone: () => void;
  onLoudnessChange: (gain: number) => void;
  onSurroundChange: (width: number) => void;
  onSelectSoundEffect: (mode: SoundEffectMode) => void;
  onResetSpatialAndEnhance: () => void;
  onVolumeChange: (volume: number) => void;
  onBalanceChange: (balance: number) => void;
  onResetVolumeAndBalance: () => void;
  onSpeedChange: (speed: number) => void;
  albumArtMode?: AlbumArtMode;
  queueTracks: Track[];
  currentTrackId: string | null;
  onPlayFromQueue: (trackId: string) => void;
  onRemoveFromQueue: (trackId: string) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

function formatBalanceShort(balance: number): string {
  if (Math.abs(balance) < 0.04) return 'Center';
  const pct = Math.round(Math.abs(balance) * 100);
  return balance < 0 ? `L ${pct}%` : `R ${pct}%`;
}

export const EqualizerDrawer: React.FC<EqualizerDrawerProps> = ({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  settings,
  onToggleEq,
  onSelectPreset,
  onBandChange,
  onToggleAmpBoost,
  onNudgeAllEqBands,
  onSelectAmpShape,
  onSelectAmpSoundMode,
  onAmpDriveChange,
  onAmpWarmthChange,
  onToggleHdQuality,
  onResetAmpSystem,
  onOpenOutputModal,
  onBassChange,
  onSubBassChange,
  onToneChange,
  onSoundEnhanceChange,
  onSelectTonePreset,
  onResetBassAndTone,
  onLoudnessChange,
  onSurroundChange,
  onSelectSoundEffect,
  onResetSpatialAndEnhance,
  onVolumeChange,
  onBalanceChange,
  onResetVolumeAndBalance,
  onSpeedChange,
  albumArtMode = 'photo',
  queueTracks,
  currentTrackId,
  onPlayFromQueue,
  onRemoveFromQueue,
}) => {
  if (!isOpen) return null;

  // Build SVG response curve points across 31 amplifier EQ bands (-18 dB to +24 dB)
  const width = 300;
  const height = 68;
  const padX = 12;
  const usableW = width - padX * 2;
  const minDb = -18;
  const maxDb = 24;
  const dbSpan = maxDb - minDb;
  const zeroY = height - ((0 - minDb) / dbSpan) * (height - 14) - 7;

  const points = settings.eqGains.map((gain, i) => {
    const activeGain = settings.eqEnabled ? Math.max(minDb, Math.min(maxDb, gain)) : 0;
    const x = padX + (i / (EQ_BANDS.length - 1)) * usableW;
    const norm = (activeGain - minDb) / dbSpan;
    const y = height - norm * (height - 14) - 7;
    return { x, y };
  });

  const pathD = points.reduce((acc, pt, idx) => {
    if (idx === 0) return `M ${pt.x} ${pt.y}`;
    const prev = points[idx - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaD = `${pathD} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`;

  return (
    <div className="fixed inset-0 z-50 lg:static lg:z-auto flex flex-col justify-end lg:block bg-black/60 lg:bg-transparent">
      <button
        type="button"
        aria-label="Close audio panel backdrop"
        onClick={onClose}
        className="flex-1 lg:hidden"
      />
      <aside className="w-full lg:w-[370px] max-h-[88vh] lg:max-h-none rounded-t-3xl lg:rounded-none shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--rp-border)] lg:border-[var(--rp-border)] bg-[var(--rp-surface)] flex flex-col lg:h-full overflow-hidden pb-safe">
        <div className="lg:hidden w-10 h-1 bg-white/20 rounded-full mx-auto mt-2.5 mb-1 shrink-0" />
        <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--rp-border)]">
          <div className="flex items-center gap-1 p-0.5 bg-[var(--rp-bg)] rounded-md border border-[var(--rp-border)]">
            <button
              type="button"
              onClick={() => onTabChange('eq')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'eq'
                  ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              Amp EQ
            </button>
            <button
              type="button"
              onClick={() => onTabChange('queue')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'queue'
                  ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" />
              Queue ({queueTracks.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close audio panel"
            className="p-1.5 rounded-md text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-white/5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {activeTab === 'eq' ? (
          <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
            {/* Amplifier Header + High-Gain Toggle & Reset */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                  31-Band Amplifier EQ
                </h3>
                <p className="text-xs text-[var(--rp-muted)]">
                  20 Hz – 20 kHz · High-power -18 to +24 dB
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSelectPreset('flat')}
                  title="Reset all 31 bands to 0 dB"
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:text-[var(--rp-text)] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset EQ
                </button>
                <button
                  type="button"
                  onClick={onToggleEq}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    settings.eqEnabled
                      ? 'bg-[#FA243C]/15 text-[var(--rp-accent)] border-[var(--rp-accent)]/40'
                      : 'bg-[var(--rp-surface-2)] text-[var(--rp-muted)] border-[var(--rp-border)] hover:text-[var(--rp-text)]'
                  }`}
                >
                  {settings.eqEnabled ? 'On' : 'Off'}
                </button>
              </div>
            </div>

            {/* Frequency Response Curve Preview */}
            <div className="rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)] p-2.5">
              <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-14 overflow-visible">
                <defs>
                  <linearGradient id="eqCurveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FA243C" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#FA243C" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <line
                  x1={padX}
                  y1={zeroY}
                  x2={width - padX}
                  y2={zeroY}
                  stroke="rgba(255,255,255,0.14)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <path d={areaD} fill="url(#eqCurveFill)" />
                <path
                  d={pathD}
                  fill="none"
                  stroke={settings.eqEnabled ? '#FA243C' : '#6B7280'}
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                {points.map((pt, i) => (
                  <circle
                    key={i}
                    cx={pt.x}
                    cy={pt.y}
                    r="1.75"
                    fill={settings.eqEnabled ? '#F4F4F0' : '#6B7280'}
                  />
                ))}
              </svg>
            </div>

            {/* High-Gain Amplifier Controls & Sound Quality Modes */}
            <div className="flex flex-col gap-2.5 p-3 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={onToggleAmpBoost}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    settings.ampBoostMode
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                      : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {settings.ampBoostMode ? 'Amp High-Gain ON' : 'Amp High-Gain'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onToggleHdQuality}
                    className={`px-2 py-1.5 text-[11px] font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      settings.hdQualityMode
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                        : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                    }`}
                  >
                    HD
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeAllEqBands(-3)}
                    className="px-2 py-1.5 text-[11px] font-mono font-semibold rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] whitespace-nowrap shrink-0"
                  >
                    -3
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeAllEqBands(3)}
                    className="px-2 py-1.5 text-[11px] font-mono font-semibold rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-accent)]/40 text-[var(--rp-accent)] whitespace-nowrap shrink-0"
                  >
                    +3
                  </button>
                  <button
                    type="button"
                    onClick={onResetAmpSystem}
                    title="Reset Amp Stage"
                    className="p-1.5 rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)]"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* 6 High-Quality Amp Sound Modes */}
              <div className="grid grid-cols-2 gap-1.5">
                {AMP_SOUND_PROFILES.map((profile) => {
                  const active = settings.ampBoostMode && settings.ampSoundMode === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      onClick={() => onSelectAmpSoundMode(profile.id)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors truncate ${
                        active
                          ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                          : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                      }`}
                    >
                      {profile.name}
                    </button>
                  );
                })}
              </div>

              {/* Amp Drive & Sound Wave Warmth Sliders */}
              <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--rp-text)] font-medium">Amp Drive</span>
                    <span className="font-mono tabular-nums text-[var(--rp-accent)]">
                      +{settings.ampDriveDb.toFixed(1)} dB
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={settings.ampDriveDb}
                    aria-label="Amp drive gain"
                    onChange={(e) => onAmpDriveChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[var(--rp-text)] font-medium">Wave Warmth</span>
                    <span className="font-mono tabular-nums text-[var(--rp-accent)]">
                      {Math.round(settings.ampWarmth)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.ampWarmth}
                    aria-label="Tube wave warmth"
                    onChange={(e) => onAmpWarmthChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {AMPLIFIER_EQ_SHAPES.map((shape) => {
                  const active = settings.eqPresetId === shape.id && settings.eqEnabled;
                  return (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onSelectAmpShape(shape.id)}
                      className={`px-1.5 py-1.5 text-[11px] font-semibold rounded-md border transition-colors truncate ${
                        active
                          ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                          : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                      }`}
                    >
                      {shape.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenOutputModal}
                className="w-full min-h-[36px] px-3 py-1.5 rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] hover:border-[var(--rp-accent)] text-xs font-medium text-[var(--rp-text)] flex items-center justify-center gap-2 transition-colors"
              >
                <Cast className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
                <span>Bluetooth, Car, Laptop &amp; Chromecast</span>
              </button>
            </div>

            {/* Standard Preset Modes */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--rp-text)]">EQ Presets</span>
                {settings.eqPresetId === 'custom' && (
                  <span className="text-[11px] text-[var(--rp-accent)]">Custom Curve</span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {EQ_PRESETS.map((preset) => {
                  const active = settings.eqPresetId === preset.id && settings.eqEnabled;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`px-2 py-1.5 text-xs font-medium rounded-md border transition-colors truncate ${
                        active
                          ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                          : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-white/20 hover:text-[var(--rp-text)]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 31-Band Amplifier Sliders (-18 dB to +24 dB) */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--rp-muted)]">
                <span>31 Frequency Bands (-18 to +24 dB)</span>
                <span>Swipe 20 Hz – 20 kHz</span>
              </div>
              <div className="overflow-x-auto p-3 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
                <div className="flex items-center gap-1.5 min-w-max">
                  {EQ_BANDS.map((band, idx) => {
                    const gain = settings.eqGains[idx] ?? 0;
                    return (
                      <div key={band.frequency} className="w-9 shrink-0 flex flex-col items-center gap-1.5">
                        <span className="font-mono tabular-nums text-[10px] text-[var(--rp-accent)]">
                          {gain > 0 ? `+${gain.toFixed(1)}` : gain.toFixed(1)}
                        </span>
                        <div className="h-24 flex items-center justify-center">
                          <input
                            type="range"
                            min={-18}
                            max={24}
                            step={0.5}
                            value={gain}
                            aria-label={`${band.label} Hz amplifier slider`}
                            onChange={(e) => onBandChange(idx, parseFloat(e.target.value))}
                            className="studio-slider w-20 -rotate-90"
                          />
                        </div>
                        <span className="font-mono text-[10px] text-[var(--rp-muted)] whitespace-nowrap">
                          {band.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Volume & Speaker Left / Right Balance */}
            <div className="flex flex-col gap-3 p-3 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--rp-text)]">
                  <Volume2 className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
                  <span>Volume &amp; Speaker Balance</span>
                </div>
                <button
                  type="button"
                  onClick={onResetVolumeAndBalance}
                  className="flex items-center gap-1 text-[11px] text-[var(--rp-text)] hover:text-white whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Vol
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--rp-text)] font-medium">Volume</span>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                    {Math.round((settings.muted ? 0 : settings.volume) * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onVolumeChange(settings.volume - 0.1)}
                    aria-label="Volume down"
                    className="p-1.5 rounded bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)]"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={settings.muted ? 0 : settings.volume}
                    aria-label="Master volume"
                    onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                    className="studio-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => onVolumeChange(settings.volume + 0.1)}
                    aria-label="Volume up"
                    className="p-1.5 rounded bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)]"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--rp-text)] font-medium">Speaker L / R Balance</span>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                    {formatBalanceShort(settings.balance)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={settings.balance}
                  aria-label="Speaker left right balance"
                  onChange={(e) => onBalanceChange(parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onBalanceChange(-1)}
                    className={`py-1 text-[11px] font-medium rounded border transition-colors ${
                      settings.balance <= -0.8
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                        : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                    }`}
                  >
                    Left
                  </button>
                  <button
                    type="button"
                    onClick={() => onBalanceChange(0)}
                    className={`py-1 text-[11px] font-medium rounded border transition-colors ${
                      Math.abs(settings.balance) < 0.04
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                        : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                    }`}
                  >
                    Center
                  </button>
                  <button
                    type="button"
                    onClick={() => onBalanceChange(1)}
                    className={`py-1 text-[11px] font-medium rounded border transition-colors ${
                      settings.balance >= 0.8
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                        : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
                    }`}
                  >
                    Right
                  </button>
                </div>
              </div>
            </div>

            {/* Bass, Tones & Sound Enhance */}
            <div className="flex flex-col gap-3 p-3 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--rp-text)]">
                  <Sparkles className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
                  <span>Bass, Tones &amp; Enhance</span>
                </div>
                <button
                  type="button"
                  onClick={onResetBassAndTone}
                  className="flex items-center gap-1 text-[11px] text-[var(--rp-text)] hover:text-white whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Bass
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {TONE_PRESET_BUTTONS.map((btn) => {
                  const active =
                    settings.bassGain === btn.bassGain &&
                    settings.subBassBoost === btn.subBassBoost &&
                    settings.toneGain === btn.toneGain &&
                    settings.soundEnhance === btn.soundEnhance;
                  return (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => onSelectTonePreset(btn.id)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors truncate ${
                        active
                          ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                          : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)] hover:text-white'
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">Bass</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      {settings.bassGain > 0 ? `+${settings.bassGain.toFixed(1)}` : settings.bassGain.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={18}
                    step={0.5}
                    value={settings.bassGain}
                    aria-label="Bass gain"
                    onChange={(e) => onBassChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">Sub-Bass</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      +{settings.subBassBoost.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={settings.subBassBoost}
                    aria-label="Sub-bass punch gain"
                    onChange={(e) => onSubBassChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">Tones</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      {settings.toneGain > 0 ? `+${settings.toneGain.toFixed(1)}` : settings.toneGain.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={settings.toneGain}
                    aria-label="Tone treble gain"
                    onChange={(e) => onToneChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">Enhance</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      {Math.round(settings.soundEnhance)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.soundEnhance}
                    aria-label="Sound enhance clarity"
                    onChange={(e) => onSoundEnhanceChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            </div>

            {/* Spatial Audio, Louder Preamp & Sound Effects */}
            <div className="flex flex-col gap-3 p-3 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--rp-text)]">
                  <Zap className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
                  <span>Spatial Audio &amp; Louder Effects</span>
                </div>
                <button
                  type="button"
                  onClick={onResetSpatialAndEnhance}
                  className="flex items-center gap-1 text-[11px] text-[var(--rp-text)] hover:text-white whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  Reset Spatial
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SOUND_EFFECT_MODES.map((effect) => {
                  const active = settings.soundEffectMode === effect.id;
                  return (
                    <button
                      key={effect.id}
                      type="button"
                      onClick={() => onSelectSoundEffect(effect.id)}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border transition-colors truncate ${
                        active
                          ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                          : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)] hover:opacity-90'
                      }`}
                    >
                      {effect.name}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">Louder Amp</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      +{settings.loudnessBoost.toFixed(1)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={18}
                    step={0.5}
                    value={settings.loudnessBoost}
                    aria-label="Louder preamp boost"
                    onChange={(e) => onLoudnessChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--rp-text)] font-medium">3D Spatial</span>
                    <span className="font-mono tabular-nums text-[11px] text-[var(--rp-accent)]">
                      {Math.round(settings.surroundWidth)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={settings.surroundWidth}
                    aria-label="3D spatial width"
                    onChange={(e) => onSurroundChange(parseFloat(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>
              </div>
            </div>

            {/* Playback Speed */}
            <div className="pt-2 border-t border-[var(--rp-border)] flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--rp-text)]">
                  Playback Speed
                </span>
                <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                  {settings.playbackSpeed.toFixed(2).replace(/\.00$/, '.0')}x
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {SPEED_OPTIONS.map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => onSpeedChange(spd)}
                    className={`py-1.5 text-xs font-mono rounded-md border transition-colors ${
                      settings.playbackSpeed === spd
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                        : 'bg-[var(--rp-bg)] text-[var(--rp-muted)] border-[var(--rp-border)] hover:text-[var(--rp-text)]'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-1">
            {queueTracks.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-[var(--rp-muted)]">
                Your playback queue is empty. Play any track or playlist to populate the queue.
              </div>
            ) : (
              queueTracks.map((track, idx) => {
                const isCurrent = track.id === currentTrackId;
                return (
                  <div
                    key={`${track.id}-${idx}`}
                    className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-md transition-colors ${
                      isCurrent
                        ? 'bg-[var(--rp-surface-2)] border border-[var(--rp-accent)]/40'
                        : 'hover:bg-[var(--rp-surface-2)] border border-transparent'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayFromQueue(track.id)}
                      className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
                    >
                      {albumArtMode !== 'hidden' && (
                        <CoverArt src={track.coverUrl} alt={track.title} size="xs" albumArtMode={albumArtMode} />
                      )}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-medium truncate ${
                            isCurrent ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-text)]'
                          }`}
                        >
                          {track.title}
                        </p>
                        <p className="text-[11px] text-[var(--rp-muted)] truncate">
                          {track.artist} · {formatDuration(track.duration)}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveFromQueue(track.id)}
                      aria-label={`Remove ${track.title} from queue`}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-opacity"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
