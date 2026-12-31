import React from 'react';
import {
  Bluetooth,
  Download,
  FolderOpen,
  ImageOff,
  Smartphone,
  LayoutGrid,
  Minus,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Sun,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import {
  AMPLIFIER_EQ_SHAPES,
  AMP_SOUND_PROFILES,
  APP_THEMES,
  EQ_BANDS,
  EQ_PRESETS,
  SOUND_EFFECT_MODES,
  TONE_PRESET_BUTTONS,
  WALLPAPER_OPTIONS,
  type AmpSoundMode,
  type AmplifierEqShapeId,
  type AlbumArtMode,
  type AppThemeId,
  type AudioOutputDeviceInfo,
  type ButtonPosition,
  type ButtonStyle,
  type CastConnectionState,
  type CustomWidgetConfig,
  type InterfaceStyle,
  type OutputProfileId,
  type PersistedAudioSettings,
  type SoundEffectMode,
  type Track,
  type WallpaperMode,
  type WidgetPosition,
  type WidgetStyle,
} from '../types/audio';
import { DeviceOutputSection } from './DeviceOutputSection';
import { PlayerWidget } from './PlayerWidget';

interface SettingsPanelProps {
  settings: PersistedAudioSettings;
  trackCount: number;
  downloadedCount: number;
  previewTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  audioOutputDevices: AudioOutputDeviceInfo[];
  castState: CastConnectionState;
  castSupported: boolean;
  airPlaySupported: boolean;
  outputStatusMessage: string | null;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (time: number) => void;
  onToggleMute: () => void;
  onSelectFromDevice: () => void;
  onSelectFolderFromDevice: () => void;
  isInstallable?: boolean;
  isInstalled?: boolean;
  isIOS?: boolean;
  onInstallApp?: () => void;
  onThemeChange: (themeId: AppThemeId) => void;
  onWallpaperChange: (mode: WallpaperMode) => void;
  onAlbumArtModeChange: (mode: AlbumArtMode) => void;
  onInterfaceStyleChange: (style: InterfaceStyle) => void;
  onButtonStyleChange: (style: ButtonStyle) => void;
  onButtonPositionChange: (position: ButtonPosition) => void;
  onWidgetStyleChange: (style: WidgetStyle) => void;
  onWidgetPositionChange: (position: WidgetPosition) => void;
  onUpdateCustomWidget: (patch: Partial<CustomWidgetConfig>) => void;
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
  onSelectOutputProfile: (profileId: OutputProfileId) => void;
  onRefreshOutputDevices: () => void;
  onChooseSystemOutput: () => void;
  onSelectOutputDevice: (deviceId: string) => void;
  onCastChromecast: () => void;
  onAirPlay: () => void;
  onShareDevice: () => void;
  onClearOutputStatus: () => void;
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
  onSpeedChange: (speed: number) => void;
  onVolumeChange: (volume: number) => void;
  onBalanceChange: (balance: number) => void;
  onResetVolumeAndBalance: () => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5];

const INTERFACE_OPTIONS: { id: InterfaceStyle; label: string }[] = [
  { id: 'ios_classic', label: 'iOS Classic' },
  { id: 'minimal_flat', label: 'Minimal Flat' },
  { id: 'card_deck', label: 'Card Deck' },
  { id: 'compact_pro', label: 'Compact Pro' },
];

const BUTTON_STYLE_OPTIONS: { id: ButtonStyle; label: string }[] = [
  { id: 'ios_round', label: 'iOS Round' },
  { id: 'pill_capsule', label: 'Pill Capsule' },
  { id: 'square_amp', label: 'Amp Square' },
  { id: 'outline_ring', label: 'Outline Ring' },
];

const BUTTON_POSITION_OPTIONS: { id: ButtonPosition; label: string }[] = [
  { id: 'center', label: 'Center' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
  { id: 'split', label: 'Timeline Top' },
];

const WIDGET_STYLE_OPTIONS: { id: WidgetStyle; label: string }[] = [
  { id: 'classic_line', label: 'Classic Line' },
  { id: 'pill_deck', label: 'Pill Deck' },
  { id: 'stacked_card', label: 'Stacked Card' },
  { id: 'minimal_strip', label: 'Minimal Strip' },
  { id: 'custom', label: 'Build My Own' },
];

const WIDGET_POSITION_OPTIONS: { id: WidgetPosition; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'off', label: 'Off' },
];

function formatBalanceLabel(balance: number): string {
  if (Math.abs(balance) < 0.04) return 'Center (L/R)';
  const pct = Math.round(Math.abs(balance) * 100);
  return balance < 0 ? `Left ${pct}%` : `Right ${pct}%`;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  settings,
  trackCount,
  downloadedCount,
  previewTrack,
  isPlaying,
  currentTime,
  duration,
  audioOutputDevices,
  castState,
  castSupported,
  airPlaySupported,
  outputStatusMessage,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onToggleMute,
  onSelectFromDevice,
  onSelectFolderFromDevice,
  isInstallable = false,
  isInstalled = false,
  isIOS = false,
  onInstallApp,
  onThemeChange,
  onWallpaperChange,
  onAlbumArtModeChange,
  onInterfaceStyleChange,
  onButtonStyleChange,
  onButtonPositionChange,
  onWidgetStyleChange,
  onWidgetPositionChange,
  onUpdateCustomWidget,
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
  onSelectOutputProfile,
  onRefreshOutputDevices,
  onChooseSystemOutput,
  onSelectOutputDevice,
  onCastChromecast,
  onAirPlay,
  onShareDevice,
  onClearOutputStatus,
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
  onSpeedChange,
  onVolumeChange,
  onBalanceChange,
  onResetVolumeAndBalance,
}) => {
  const isLightTheme = settings.themeId === 'day' || settings.themeId === 'day_warm';

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-display font-bold text-[var(--rp-text)]">
          Raees Player Settings
        </h2>
        <p className="text-xs text-[var(--rp-muted)] mt-1">
          Customize Day/Night themes, wallpapers, artwork visibility, widget builder, button styles, and amplifier audio DSP.
        </p>
      </div>

      {/* Device Music Selection */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
              Device Audio Library
            </h3>
            <p className="text-xs text-[var(--rp-muted)]">
              {trackCount} total tracks · {downloadedCount} offline downloads saved
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSelectFromDevice}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Upload className="w-4 h-4" />
            Select Songs from Device
          </button>

          <button
            type="button"
            onClick={onSelectFolderFromDevice}
            className="min-h-[44px] flex items-center gap-2 px-4 py-2.5 text-xs font-medium rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <FolderOpen className="w-4 h-4" />
            Select Folder from Device
          </button>
        </div>
      </section>

      {/* Install App Guide (Pixel / Android, Laptop / Windows, iPhone / iPad) */}
      {!isInstalled && (
        <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
              <div>
                <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                  Install Raees Player on Your Device
                </h3>
                <p className="text-xs text-[var(--rp-muted)]">
                  Works full-screen and offline on Google Pixel 7 Pro (Android 17), Laptop / Windows, and iOS
                </p>
              </div>
            </div>

            {isInstallable && onInstallApp && (
              <button
                type="button"
                onClick={onInstallApp}
                className="min-h-[42px] flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                Install App Now
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="p-3 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-1">
              <span className="font-semibold text-[var(--rp-text)]">Android / Pixel 7 Pro</span>
              <span className="text-[11px] text-[var(--rp-muted)] leading-relaxed">
                Open the app link in Chrome, tap the menu (<strong>⋮</strong>), then tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-1">
              <span className="font-semibold text-[var(--rp-text)]">Laptop / Windows</span>
              <span className="text-[11px] text-[var(--rp-muted)] leading-relaxed">
                Open in Chrome or Edge and click the <strong>Install</strong> icon on the right side of the address bar.
              </span>
            </div>
            <div className={`p-3 rounded-xl bg-[var(--rp-bg)] border flex flex-col gap-1 ${isIOS ? 'border-[var(--rp-accent)]/60' : 'border-[var(--rp-border)]'}`}>
              <span className="font-semibold text-[var(--rp-text)]">iPhone / iPad (Safari)</span>
              <span className="text-[11px] text-[var(--rp-muted)] leading-relaxed">
                Tap the <strong>Share</strong> icon, scroll down, and tap <strong>Add to Home Screen</strong>.
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Theme Mode: Day / Night + 5 Extra Themes */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-[var(--rp-accent)]" />
            <div>
              <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                Themes — Day, Night &amp; 5 Custom Styles
              </h3>
              <p className="text-xs text-[var(--rp-muted)]">
                Changes player surfaces, transport buttons, and accent colors
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
            <button
              type="button"
              onClick={() => onThemeChange('day')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                isLightTheme
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Day
            </button>
            <button
              type="button"
              onClick={() => onThemeChange('night')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !isLightTheme
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Night
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {APP_THEMES.map((t) => {
            const active = settings.themeId === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onThemeChange(t.id)}
                className={`min-h-[46px] flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors ${
                  active
                    ? 'border-[var(--rp-accent)] bg-[var(--rp-surface-2)] text-[var(--rp-text)] font-semibold'
                    : 'border-[var(--rp-border)] bg-[var(--rp-bg)] text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                }`}
              >
                <span
                  className="w-5 h-5 rounded-full border border-white/25 shrink-0 flex items-center justify-center"
                  style={{ background: t.swatchBg }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ background: t.swatchAccent }}
                  />
                </span>
                <span className="text-xs truncate">{t.name}</span>
              </button>
            );
          })}
        </div>

        {/* Singer / Album Artwork Options (Allowed, Did Not Allowed, Music 🎵 Logo) + Wallpaper Selection */}
        <div className="pt-4 border-t border-[var(--rp-border)] flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <ImageOff className="w-4 h-4 text-[var(--rp-accent)]" />
              <div>
                <h4 className="text-xs font-semibold text-[var(--rp-text)]">
                  Song / Singer Picture Artwork
                </h4>
                <p className="text-[11px] text-[var(--rp-muted)]">
                  Choose Allowed (singer photo), Did not allowed (remove), or Music 🎵 Logo
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'photo', label: 'Allowed (Singer Picture)' },
                { id: 'hidden', label: 'Did Not Allowed (Remove)' },
                { id: 'logo', label: 'Music 🎵 Logo' },
              ].map((opt) => {
                const active = settings.albumArtMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onAlbumArtModeChange(opt.id as AlbumArtMode)}
                    className={`min-h-[44px] px-3 py-2 text-xs font-medium rounded-xl border text-center transition-colors ${
                      active
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                        : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:opacity-90'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--rp-text)]">
              Player Wallpaper (4 Clean Styles)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {WALLPAPER_OPTIONS.map((wp) => {
                const active = settings.wallpaperMode === wp.id;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => onWallpaperChange(wp.id)}
                    className={`min-h-[54px] p-2.5 rounded-xl border text-left flex flex-col justify-center gap-0.5 transition-colors ${
                      active
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                        : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:opacity-90'
                    }`}
                  >
                    <span className="text-xs font-semibold truncate">{wp.name}</span>
                    <span
                      className={`text-[10px] truncate ${
                        active ? 'opacity-85' : 'text-[var(--rp-muted)]'
                      }`}
                    >
                      {wp.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interface Style, Button Style & Button Position */}
        <div className="pt-4 border-t border-[var(--rp-border)] flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--rp-text)]">Interface Style</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {INTERFACE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onInterfaceStyleChange(opt.id)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    settings.interfaceStyle === opt.id
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                      : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--rp-text)]">Media Button Style</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BUTTON_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onButtonStyleChange(opt.id)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    settings.buttonStyle === opt.id
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                      : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--rp-text)]">Button Position</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {BUTTON_POSITION_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onButtonPositionChange(opt.id)}
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    settings.buttonPosition === opt.id
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                      : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Music Player Widget Studio (4 Styles + Build My Own, No Album Wallpaper) */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[var(--rp-accent)]" />
            <div>
              <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                Music Player Widget (4 Styles &amp; Custom Builder)
              </h3>
              <p className="text-xs text-[var(--rp-muted)]">
                Shows only music name, push/back/next buttons, time liner &amp; volume liner (no album wallpaper)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)]">
            {WIDGET_POSITION_OPTIONS.map((pos) => (
              <button
                key={pos.id}
                type="button"
                onClick={() => onWidgetPositionChange(pos.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  settings.widgetPosition === pos.id
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] font-semibold'
                    : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                }`}
              >
                {pos.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {WIDGET_STYLE_OPTIONS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onWidgetStyleChange(w.id)}
              className={`min-h-[40px] px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                settings.widgetStyle === w.id
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                  : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>

        {/* Custom Widget Builder Options */}
        {settings.widgetStyle === 'custom' && (
          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-3">
            <span className="text-xs font-semibold text-[var(--rp-text)]">
              Build My Own Widget Controls
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomWidget({ showBackButton: !settings.customWidget.showBackButton })
                }
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                  settings.customWidget.showBackButton
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)]'
                }`}
              >
                Back Button: {settings.customWidget.showBackButton ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomWidget({ showTimeLabels: !settings.customWidget.showTimeLabels })
                }
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                  settings.customWidget.showTimeLabels
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)]'
                }`}
              >
                Time Text: {settings.customWidget.showTimeLabels ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomWidget({
                    showVolumeButtons: !settings.customWidget.showVolumeButtons,
                  })
                }
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                  settings.customWidget.showVolumeButtons
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)]'
                }`}
              >
                Vol -/+: {settings.customWidget.showVolumeButtons ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomWidget({ compactLayout: !settings.customWidget.compactLayout })
                }
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border ${
                  settings.customWidget.compactLayout
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)]'
                }`}
              >
                Compact: {settings.customWidget.compactLayout ? 'On' : 'Off'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(['rounded', 'pill', 'sharp'] as const).map((corner) => (
                <button
                  key={corner}
                  type="button"
                  onClick={() => onUpdateCustomWidget({ cornerStyle: corner })}
                  className={`py-1.5 text-xs font-medium rounded-md border capitalize ${
                    settings.customWidget.cornerStyle === corner
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                      : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)]'
                  }`}
                >
                  {corner} Box
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  onUpdateCustomWidget({
                    controlsOrder:
                      settings.customWidget.controlsOrder === 'controls_first'
                        ? 'timeline_first'
                        : 'controls_first',
                  })
                }
                className="sm:col-span-2 py-1.5 text-xs font-medium rounded-md border bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]"
              >
                Order: {settings.customWidget.controlsOrder === 'controls_first' ? 'Buttons Top' : 'Time Liner Top'}
              </button>
            </div>
          </div>
        )}

        {/* Live Widget Preview */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] text-[var(--rp-muted)]">Live Widget Preview</span>
          <PlayerWidget
            track={previewTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            duration={duration}
            volume={settings.volume}
            muted={settings.muted}
            widgetStyle={settings.widgetStyle}
            customConfig={settings.customWidget}
            buttonStyle={settings.buttonStyle}
            buttonPosition={settings.buttonPosition}
            onTogglePlayPause={onTogglePlayPause}
            onNext={onNext}
            onPrevious={onPrevious}
            onSeek={onSeek}
            onVolumeChange={onVolumeChange}
            onToggleMute={onToggleMute}
          />
        </div>
      </section>

      {/* Audio Output, Bluetooth Headphones, Line Headphones, Car Bluetooth, Cast & AirPlay */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bluetooth className="w-4 h-4 text-[var(--rp-accent)]" />
            <div>
              <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                Bluetooth, Headphones, Car Audio, Cast &amp; AirPlay
              </h3>
              <p className="text-xs text-[var(--rp-muted)]">
                Play through Bluetooth headphones, wired line headphones, Car Bluetooth, Laptop / Windows, Android, Chromecast, or AirPlay
              </p>
            </div>
          </div>
        </div>

        <DeviceOutputSection
          activeProfile={settings.outputProfile}
          activeDeviceId={settings.outputDeviceId}
          devices={audioOutputDevices}
          castState={castState}
          castSupported={castSupported}
          airPlaySupported={airPlaySupported}
          statusMessage={outputStatusMessage}
          onSelectProfile={onSelectOutputProfile}
          onRefreshDevices={onRefreshOutputDevices}
          onChooseSystemOutput={onChooseSystemOutput}
          onSelectDevice={onSelectOutputDevice}
          onCastChromecast={onCastChromecast}
          onAirPlay={onAirPlay}
          onShareDevice={onShareDevice}
          onClearStatus={onClearOutputStatus}
        />
      </section>

      {/* Volume & Speaker Left / Right Balance */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--rp-accent)]" />
            <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
              Volume &amp; Speaker Left / Right Balance
            </h3>
          </div>
          <button
            type="button"
            onClick={onResetVolumeAndBalance}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Volume
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Output Volume</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                {Math.round((settings.muted ? 0 : settings.volume) * 100)}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onVolumeChange(settings.volume - 0.1)}
                aria-label="Decrease volume"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md bg-[var(--rp-surface)] border border-[var(--rp-border)] text-[var(--rp-text)]"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={settings.muted ? 0 : settings.volume}
                aria-label="Output volume"
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="studio-slider flex-1"
              />
              <button
                type="button"
                onClick={() => onVolumeChange(settings.volume + 0.1)}
                aria-label="Increase volume"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-md bg-[var(--rp-surface)] border border-[var(--rp-border)] text-[var(--rp-text)]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Speaker L / R Balance</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                {formatBalanceLabel(settings.balance)}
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
                className={`py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  settings.balance <= -0.8
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                Left
              </button>
              <button
                type="button"
                onClick={() => onBalanceChange(0)}
                className={`py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  Math.abs(settings.balance) < 0.04
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                Center
              </button>
              <button
                type="button"
                onClick={() => onBalanceChange(1)}
                className={`py-1.5 text-xs font-medium rounded-md border transition-colors ${
                  settings.balance >= 0.8
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                Right
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bass, Tones & Sound Enhance */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[var(--rp-accent)]" />
            <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
              Bass, Tones &amp; Sound Enhance
            </h3>
          </div>
          <button
            type="button"
            onClick={onResetBassAndTone}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Bass &amp; Tone
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-medium text-[var(--rp-muted)]">
            Quick Bass, Tone &amp; Enhance Buttons
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                  className={`min-h-[40px] px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                      : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  {btn.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Bass</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                {settings.bassGain > 0 ? `+${settings.bassGain.toFixed(1)}` : settings.bassGain.toFixed(1)} dB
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
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>-12 dB</span>
              <span>0 dB</span>
              <span>+18 dB</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Sub-Bass Punch</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                +{settings.subBassBoost.toFixed(1)} dB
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
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>0 dB</span>
              <span>Deep</span>
              <span>+12 dB Heavy</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Tones (Treble)</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                {settings.toneGain > 0 ? `+${settings.toneGain.toFixed(1)}` : settings.toneGain.toFixed(1)} dB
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
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>Warm</span>
              <span>Neutral</span>
              <span>Bright</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Sound Enhance</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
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
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>Off</span>
              <span>Clear</span>
              <span>100% HD</span>
            </div>
          </div>
        </div>
      </section>

      {/* Spatial Audio, Louder Amplifier Gain & Effects */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[var(--rp-accent)]" />
            <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
              Spatial Audio &amp; Louder Effects
            </h3>
          </div>
          <button
            type="button"
            onClick={onResetSpatialAndEnhance}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Spatial
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {SOUND_EFFECT_MODES.map((effect) => {
            const active = settings.soundEffectMode === effect.id;
            return (
              <button
                key={effect.id}
                type="button"
                onClick={() => onSelectSoundEffect(effect.id)}
                className={`min-h-[40px] px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                    : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                {effect.name}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">Louder Amp Preamp</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                +{settings.loudnessBoost.toFixed(1)} dB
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
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>0 dB</span>
              <span>+9 dB</span>
              <span>+18 dB Max</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--rp-text)]">3D Spatial Audio</span>
              <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                {Math.round(settings.surroundWidth)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.surroundWidth}
              aria-label="3D spatial audio width"
              onChange={(e) => onSurroundChange(parseFloat(e.target.value))}
              className="studio-slider w-full"
            />
            <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
              <span>Off</span>
              <span>Wide Room</span>
              <span>100% Spatial</span>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--rp-text)]">Playback Speed</span>
            <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
              {settings.playbackSpeed}x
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
                    : 'bg-[var(--rp-surface)] text-[var(--rp-muted)] border-[var(--rp-border)] hover:text-[var(--rp-text)]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* High-Power Amplifier & 31-Band Equalizer System */}
      <section className="p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[var(--rp-accent)]" />
            <div>
              <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                High-Quality Amplifier &amp; 31-Band Equalizer
              </h3>
              <p className="text-xs text-[var(--rp-muted)]">
                20 Hz – 20 kHz · High-gain -18 dB to +24 dB amplifier stage with tube wave warmth &amp; HD clarity
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleAmpBoost}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                settings.ampBoostMode
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                  : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
              }`}
            >
              {settings.ampBoostMode ? 'Amp High-Gain ON' : 'Amp High-Gain'}
            </button>
            <button
              type="button"
              onClick={onToggleHdQuality}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                settings.hdQualityMode
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                  : 'bg-[var(--rp-surface-2)] text-[var(--rp-text)] border-[var(--rp-border)]'
              }`}
            >
              {settings.hdQualityMode ? 'HD Sound ON' : 'HD Sound'}
            </button>
            <button
              type="button"
              onClick={onResetAmpSystem}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] whitespace-nowrap shrink-0"
            >
              Reset Amp
            </button>
            <button
              type="button"
              onClick={() => onSelectPreset('flat')}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] whitespace-nowrap shrink-0"
            >
              Reset EQ
            </button>
            <button
              type="button"
              onClick={onToggleEq}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                settings.eqEnabled
                  ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                  : 'bg-[var(--rp-surface-2)] text-[var(--rp-muted)] border-[var(--rp-border)]'
              }`}
            >
              {settings.eqEnabled ? 'Enabled' : 'Off'}
            </button>
          </div>
        </div>

        {/* Amp High-Gain Sound Types for Louder Output, Rich Sound Waves, Bass & HD Quality */}
        <div className="p-4 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-[var(--rp-muted)]">
              Amp High-Gain Sound Modes (Louder, Wave Warmth, Bass &amp; HD Quality)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {AMP_SOUND_PROFILES.map((profile) => {
                const active = settings.ampBoostMode && settings.ampSoundMode === profile.id;
                return (
                  <button
                    key={profile.id}
                    type="button"
                    onClick={() => onSelectAmpSoundMode(profile.id)}
                    className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                        : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]'
                    }`}
                  >
                    <p className="text-xs font-semibold truncate">{profile.name}</p>
                    <p className={`text-[11px] truncate ${active ? 'opacity-85' : 'text-[var(--rp-muted)]'}`}>
                      {profile.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--rp-text)]">
                  Amp High-Gain Drive
                </span>
                <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                  +{settings.ampDriveDb.toFixed(1)} dB
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={0.5}
                value={settings.ampDriveDb}
                aria-label="Amp high gain drive"
                onChange={(e) => onAmpDriveChange(parseFloat(e.target.value))}
                className="studio-slider w-full"
              />
              <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
                <span>0 dB</span>
                <span>+6 dB Studio</span>
                <span>+12 dB Max Loud</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[var(--rp-text)]">
                  Sound Wave Warmth (Tube Harmonic)
                </span>
                <span className="font-mono tabular-nums text-xs text-[var(--rp-accent)]">
                  {Math.round(settings.ampWarmth)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.ampWarmth}
                aria-label="Sound wave warmth"
                onChange={(e) => onAmpWarmthChange(parseFloat(e.target.value))}
                className="studio-slider w-full"
              />
              <div className="flex justify-between text-[11px] text-[var(--rp-muted)] font-mono">
                <span>Pure Linear</span>
                <span>Analog Wave</span>
                <span>100% Tube</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {AMPLIFIER_EQ_SHAPES.map((shape) => {
            const active = settings.eqPresetId === shape.id && settings.eqEnabled;
            return (
              <button
                key={shape.id}
                type="button"
                onClick={() => onSelectAmpShape(shape.id)}
                className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                {shape.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNudgeAllEqBands(-3)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] whitespace-nowrap shrink-0"
          >
            All -3 dB
          </button>
          <button
            type="button"
            onClick={() => onNudgeAllEqBands(3)}
            className="min-h-[38px] px-3 py-1.5 text-xs font-mono font-semibold rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-accent)] text-[var(--rp-accent)] whitespace-nowrap shrink-0"
          >
            All +3 dB
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {EQ_PRESETS.map((preset) => {
            const active = settings.eqPresetId === preset.id && settings.eqEnabled;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`min-h-[38px] px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors truncate ${
                  active
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)] font-semibold'
                    : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-[11px] text-[var(--rp-muted)]">
            <span>31 Amplifier Bands (-18 to +24 dB)</span>
            <span>Swipe left/right · 20 Hz – 20 kHz</span>
          </div>
          <div className="overflow-x-auto p-3.5 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)]">
            <div className="flex items-center gap-2 min-w-max">
              {EQ_BANDS.map((band, idx) => {
                const gain = settings.eqGains[idx] ?? 0;
                return (
                  <div key={band.frequency} className="w-9 shrink-0 flex flex-col items-center gap-2">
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
      </section>
    </div>
  );
};
