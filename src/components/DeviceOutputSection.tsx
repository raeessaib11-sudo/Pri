import React from 'react';
import {
  Airplay,
  Bluetooth,
  Cable,
  Car,
  Cast,
  Check,
  Laptop,
  MonitorSpeaker,
  RefreshCw,
  Share2,
  Smartphone,
  Speaker,
  X,
} from 'lucide-react';
import {
  OUTPUT_DEVICE_PROFILES,
  type AudioOutputDeviceInfo,
  type CastConnectionState,
  type OutputProfileId,
} from '../types/audio';

interface DeviceOutputSectionProps {
  activeProfile: OutputProfileId;
  activeDeviceId: string;
  devices: AudioOutputDeviceInfo[];
  castState: CastConnectionState;
  castSupported: boolean;
  airPlaySupported: boolean;
  statusMessage: string | null;
  compact?: boolean;
  onSelectProfile: (profileId: OutputProfileId) => void;
  onRefreshDevices: () => void;
  onChooseSystemOutput: () => void;
  onSelectDevice: (deviceId: string) => void;
  onCastChromecast: () => void;
  onAirPlay: () => void;
  onShareDevice: () => void;
  onClearStatus: () => void;
}

function getProfileIcon(id: OutputProfileId) {
  switch (id) {
    case 'bluetooth_hp':
      return Bluetooth;
    case 'wired_hp':
      return Cable;
    case 'car_bt':
      return Car;
    case 'laptop_windows':
      return Laptop;
    case 'android_speaker':
      return Smartphone;
    case 'auto':
    default:
      return Speaker;
  }
}

export const DeviceOutputSection: React.FC<DeviceOutputSectionProps> = ({
  activeProfile,
  activeDeviceId,
  devices,
  castState,
  castSupported,
  airPlaySupported,
  statusMessage,
  compact = false,
  onSelectProfile,
  onRefreshDevices,
  onChooseSystemOutput,
  onSelectDevice,
  onCastChromecast,
  onAirPlay,
  onShareDevice,
  onClearStatus,
}) => {
  return (
    <div className="flex flex-col gap-4">
      {/* Status feedback banner */}
      {statusMessage && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-accent)]/40 text-xs text-[var(--rp-text)]">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={onClearStatus}
            aria-label="Dismiss output notice"
            className="p-1 text-[var(--rp-muted)] hover:text-[var(--rp-text)] shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Cast to Chromecast, AirPlay & Play Through Laptop / Android / Windows */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-[var(--rp-muted)]">
          Cast, AirPlay &amp; Play Through Other Devices
        </span>
        <div className={`grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
          <button
            type="button"
            onClick={onCastChromecast}
            className={`min-h-[46px] px-3.5 py-2 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
              castState === 'connected'
                ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]'
            }`}
          >
            <Cast className={`w-4 h-4 shrink-0 ${castState === 'connected' ? '' : 'text-[var(--rp-accent)]'}`} />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">
                {castState === 'connected'
                  ? 'Chromecast Connected'
                  : castState === 'connecting'
                  ? 'Connecting Cast...'
                  : 'Cast to Chromecast'}
              </p>
              <p className={`text-[11px] truncate ${castState === 'connected' ? 'opacity-85' : 'text-[var(--rp-muted)]'}`}>
                {castSupported ? 'Chromecast & Google TV' : 'Chrome Cast speaker'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onAirPlay}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)] flex items-center gap-2.5 text-left transition-colors"
          >
            <Airplay className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">AirPlay</p>
              <p className="text-[11px] text-[var(--rp-muted)] truncate">
                {airPlaySupported ? 'Select AirPlay speaker' : 'Apple AirPlay audio'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onChooseSystemOutput}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)] flex items-center gap-2.5 text-left transition-colors"
          >
            <MonitorSpeaker className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">Play Through Device</p>
              <p className="text-[11px] text-[var(--rp-muted)] truncate">
                Laptop, Windows, Android, BT
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onShareDevice}
            className="min-h-[46px] px-3.5 py-2 rounded-xl border bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)] flex items-center gap-2.5 text-left transition-colors"
          >
            <Share2 className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">Send to Laptop / Phone</p>
              <p className="text-[11px] text-[var(--rp-muted)] truncate">
                Open player on another device
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Sound Tuning Profiles: Bluetooth Headphones, Line Headphones, Car Bluetooth, Laptop / Windows */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-[var(--rp-muted)]">
          Headphones, Car Bluetooth &amp; Speaker Tuning
        </span>
        <div className={`grid gap-2 ${compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'}`}>
          {OUTPUT_DEVICE_PROFILES.map((profile) => {
            const Icon = getProfileIcon(profile.id);
            const active = activeProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onSelectProfile(profile.id)}
                className={`min-h-[48px] px-3 py-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-colors ${
                  active
                    ? 'bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] border-[var(--rp-accent)]'
                    : 'bg-[var(--rp-bg)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? '' : 'text-[var(--rp-accent)]'}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold truncate">{profile.name}</p>
                  <p className={`text-[11px] truncate ${active ? 'opacity-85' : 'text-[var(--rp-muted)]'}`}>
                    {profile.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Connected Hardware Audio Output Selector */}
      <div className="p-3.5 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--rp-text)]">
            Connected Audio Outputs (Bluetooth / Line / Laptop / Windows)
          </span>
          <button
            type="button"
            onClick={onRefreshDevices}
            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh
          </button>
        </div>

        {devices.length === 0 ? (
          <p className="text-[11px] text-[var(--rp-muted)]">
            Pair Bluetooth headphones, Car Bluetooth, or plug in wired line headphones, then tap Play Through Device or use your Android / Windows Media Output bar.
          </p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {devices.map((dev) => {
              const selected = activeDeviceId === dev.deviceId;
              return (
                <button
                  key={dev.deviceId}
                  type="button"
                  onClick={() => onSelectDevice(dev.deviceId)}
                  className={`min-h-[40px] px-3 py-2 rounded-lg border flex items-center justify-between gap-2 text-left text-xs transition-colors ${
                    selected
                      ? 'bg-[var(--rp-surface-2)] border-[var(--rp-accent)] text-[var(--rp-text)] font-semibold'
                      : 'bg-[var(--rp-surface)] border-[var(--rp-border)] text-[var(--rp-text)] hover:border-[var(--rp-accent)]/60'
                  }`}
                >
                  <span className="truncate">{dev.label}</span>
                  {selected && <Check className="w-3.5 h-3.5 text-[var(--rp-accent)] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
