import React from 'react';
import { Speaker, X } from 'lucide-react';
import type {
  AudioOutputDeviceInfo,
  CastConnectionState,
  OutputProfileId,
} from '../types/audio';
import { DeviceOutputSection } from './DeviceOutputSection';

interface DeviceOutputModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeProfile: OutputProfileId;
  activeDeviceId: string;
  devices: AudioOutputDeviceInfo[];
  castState: CastConnectionState;
  castSupported: boolean;
  airPlaySupported: boolean;
  statusMessage: string | null;
  onSelectProfile: (profileId: OutputProfileId) => void;
  onRefreshDevices: () => void;
  onChooseSystemOutput: () => void;
  onSelectDevice: (deviceId: string) => void;
  onCastChromecast: () => void;
  onAirPlay: () => void;
  onShareDevice: () => void;
  onClearStatus: () => void;
}

export const DeviceOutputModal: React.FC<DeviceOutputModalProps> = ({
  isOpen,
  onClose,
  ...sectionProps
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rp-border)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Speaker className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-display font-semibold text-[var(--rp-text)] truncate">
                Play Output, Bluetooth, Car &amp; Cast
              </h2>
              <p className="text-xs text-[var(--rp-muted)] truncate">
                Bluetooth Headphones, Line Headphones, Car BT, Laptop / Windows, Chromecast &amp; AirPlay
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close output modal"
            className="p-1.5 rounded-full text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <DeviceOutputSection {...sectionProps} compact />
        </div>
      </div>
    </div>
  );
};
