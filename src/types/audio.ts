export type RepeatMode = 'off' | 'all' | 'one';

export type LibraryView =
  | 'tracks'
  | 'favorites'
  | 'online'
  | 'downloads'
  | 'drive'
  | 'playlist'
  | 'settings';

export type TrackSource = 'device' | 'downloaded' | 'sample';

export type SortKey =
  | 'default'
  | 'addedAt'
  | 'modifiedAt'
  | 'title'
  | 'artist'
  | 'album'
  | 'year'
  | 'composer'
  | 'albumArtist'
  | 'duration'
  | 'playCount';

export type SortDirection = 'asc' | 'desc';

export const SORT_ORDER_OPTIONS: { id: SortKey; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'artist', label: 'Artist' },
  { id: 'album', label: 'Album' },
  { id: 'year', label: 'Year' },
  { id: 'addedAt', label: 'Date added' },
  { id: 'modifiedAt', label: 'Date modified' },
  { id: 'composer', label: 'Composer' },
  { id: 'albumArtist', label: 'Album artist' },
];

export type VisualizerMode = 'spectrum' | 'oscilloscope';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  composer?: string;
  albumArtist?: string;
  trackNumber: number;
  duration: number;
  fileSize: number;
  format: string;
  sampleRate?: number;
  bitrate?: number;
  coverUrl?: string;
  waveform: number[];
  favorite: boolean;
  playCount: number;
  addedAt: number;
  modifiedAt?: number;
  lastPlayedAt?: number;
  isBuiltIn?: boolean;
  source?: TrackSource;
  sourceUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface EQBandConfig {
  frequency: number;
  label: string;
}

export interface EQPreset {
  id: string;
  name: string;
  gains: number[];
}

export const EQ_BANDS: EQBandConfig[] = [
  { frequency: 20, label: '20' },
  { frequency: 25, label: '25' },
  { frequency: 31.5, label: '31.5' },
  { frequency: 40, label: '40' },
  { frequency: 50, label: '50' },
  { frequency: 63, label: '63' },
  { frequency: 80, label: '80' },
  { frequency: 100, label: '100' },
  { frequency: 125, label: '125' },
  { frequency: 160, label: '160' },
  { frequency: 200, label: '200' },
  { frequency: 250, label: '250' },
  { frequency: 315, label: '315' },
  { frequency: 400, label: '400' },
  { frequency: 500, label: '500' },
  { frequency: 630, label: '630' },
  { frequency: 800, label: '800' },
  { frequency: 1000, label: '1K' },
  { frequency: 1250, label: '1.25K' },
  { frequency: 1600, label: '1.6K' },
  { frequency: 2000, label: '2K' },
  { frequency: 2500, label: '2.5K' },
  { frequency: 3150, label: '3.15K' },
  { frequency: 4000, label: '4K' },
  { frequency: 5000, label: '5K' },
  { frequency: 6300, label: '6.3K' },
  { frequency: 8000, label: '8K' },
  { frequency: 10000, label: '10K' },
  { frequency: 12500, label: '12.5K' },
  { frequency: 16000, label: '16K' },
  { frequency: 20000, label: '20K' },
];

export const EQ_PRESETS: EQPreset[] = [
  {
    id: 'flat',
    name: 'Flat',
    gains: Array(31).fill(0),
  },
  {
    id: 'bass',
    name: 'Bass Boost',
    gains: [
      6, 6, 5.5, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0,
      0, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 1, 1, 1, 1, 0.5, 0.5,
    ],
  },
  {
    id: 'rock',
    name: 'Rock',
    gains: [
      4.5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0, -0.5, -1, -1, -1,
      -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4, 4.5, 4.5, 4, 3.5, 3,
    ],
  },
  {
    id: 'pop',
    name: 'Pop',
    gains: [
      -1.5, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3, 3.5, 3.5, 3,
      2.5, 2, 1.5, 1, 0.5, 0, -0.5, -0.5, -1, -1, -1, -1.5, -1.5, -1, -1, -1,
    ],
  },
  {
    id: 'acoustic',
    name: 'Acoustic',
    gains: [
      2, 2, 2, 1.5, 1.5, 1, 1, 0.5, 0.5, 0, 0, 0, 0.5, 0.5, 1,
      1, 1.5, 1.5, 2, 2, 2, 2.5, 2.5, 2.5, 2, 2, 1.5, 1.5, 1, 1, 1,
    ],
  },
  {
    id: 'jazz',
    name: 'Jazz',
    gains: [
      2.5, 2.5, 2, 1.5, 1.5, 1, 1, 0.5, 0.5, 1, 1.5, 1.5, 1, 0, -1,
      -1, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2, 2.5, 2.5, 3, 3, 2.5, 2, 2,
    ],
  },
  {
    id: 'electronic',
    name: 'Electronic',
    gains: [
      5, 5, 4.5, 4.5, 4, 3.5, 2.5, 1.5, 1, 0.5, 0, -0.5, -1, -1.5, -1.5,
      -0.5, 0.5, 1, 1.5, 2, 2, 2.5, 2.5, 3, 3.5, 3.5, 4, 4, 3.5, 3, 2.5,
    ],
  },
  {
    id: 'vocal',
    name: 'Vocal',
    gains: [
      -2.5, -2.5, -2, -2, -1.5, -1.5, -1, -1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5,
      3, 3.5, 3.5, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0, -0.5, -1, -1, -1.5, -1.5,
    ],
  },
  {
    id: 'warm',
    name: 'Warm Studio',
    gains: [
      2.5, 2.5, 2.5, 2, 2, 1.5, 1.5, 1.5, 1, 1, 0.5, 0.5, 0, 0, 0,
      -0.5, -0.5, -0.5, 0, 0, 0.5, 0.5, 1, 1, 1.5, 1.5, 1.5, 1, 1, 0.5, 0.5,
    ],
  },
];

export type SoundEffectMode =
  | 'off'
  | 'loud_bass'
  | 'club'
  | 'concert'
  | 'headphone_3d';

export interface SoundEffectPreset {
  id: SoundEffectMode;
  name: string;
  loudnessBoost: number;
  subBassBoost: number;
  bassGain: number;
  toneGain: number;
  surroundWidth: number;
  soundEnhance: number;
}

export const SOUND_EFFECT_MODES: SoundEffectPreset[] = [
  {
    id: 'off',
    name: 'Normal',
    loudnessBoost: 0,
    subBassBoost: 0,
    bassGain: 0,
    toneGain: 0,
    surroundWidth: 0,
    soundEnhance: 0,
  },
  {
    id: 'loud_bass',
    name: 'Loud + Bass',
    loudnessBoost: 9,
    subBassBoost: 9,
    bassGain: 11,
    toneGain: 3.5,
    surroundWidth: 25,
    soundEnhance: 45,
  },
  {
    id: 'club',
    name: 'Club Punch',
    loudnessBoost: 12,
    subBassBoost: 11,
    bassGain: 14,
    toneGain: 5,
    surroundWidth: 50,
    soundEnhance: 65,
  },
  {
    id: 'concert',
    name: 'Concert Hall',
    loudnessBoost: 7,
    subBassBoost: 5,
    bassGain: 6,
    toneGain: 4.5,
    surroundWidth: 85,
    soundEnhance: 55,
  },
  {
    id: 'headphone_3d',
    name: '3D Spatial',
    loudnessBoost: 6,
    subBassBoost: 6,
    bassGain: 5,
    toneGain: 5.5,
    surroundWidth: 100,
    soundEnhance: 70,
  },
];

export interface TonePresetButton {
  id: string;
  label: string;
  bassGain: number;
  subBassBoost: number;
  toneGain: number;
  soundEnhance: number;
}

export const TONE_PRESET_BUTTONS: TonePresetButton[] = [
  { id: 'deep_bass', label: 'Deep Bass', bassGain: 9, subBassBoost: 8, toneGain: 1, soundEnhance: 25 },
  { id: 'mega_bass', label: 'Mega Bass', bassGain: 15, subBassBoost: 11, toneGain: 2, soundEnhance: 40 },
  { id: 'warm', label: 'Warm Tone', bassGain: 4, subBassBoost: 3, toneGain: -3, soundEnhance: 15 },
  { id: 'vocal', label: 'Vocal Clear', bassGain: -1, subBassBoost: 0, toneGain: 5, soundEnhance: 65 },
  { id: 'crisp', label: 'Crisp Highs', bassGain: 2, subBassBoost: 1, toneGain: 8.5, soundEnhance: 75 },
  { id: 'enhance', label: 'Sound Enhance', bassGain: 6, subBassBoost: 5, toneGain: 5, soundEnhance: 90 },
];

export type AmplifierEqShapeId =
  | 'sub_boom'
  | 'punch_mid'
  | 'crystal_hi'
  | 'max_amp'
  | 'ultra_bass'
  | 'hifi_wave'
  | 'concert_loud'
  | 'vocal_hd';

export const AMPLIFIER_EQ_SHAPES: { id: AmplifierEqShapeId; label: string; gains: number[] }[] = [
  {
    id: 'sub_boom',
    label: 'Sub Boom',
    gains: [
      18, 17, 16, 15, 13, 11, 9, 7, 5, 3, 1.5, 0, 0, 0, 0,
      0, 0, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4, 3.5, 3, 2, 2,
    ],
  },
  {
    id: 'ultra_bass',
    label: 'Ultra Bass',
    gains: [
      22, 21, 20, 18.5, 17, 15, 13, 10.5, 8, 6, 4, 2.5, 1.5, 1, 0.5,
      0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 5, 4.5, 4, 3, 2.5,
    ],
  },
  {
    id: 'punch_mid',
    label: 'Punch Mid',
    gains: [
      6, 6, 5, 5, 4, 3, 2, 2, 3, 4.5, 6, 7.5, 8.5, 9, 8.5,
      7.5, 6, 5, 4.5, 4, 3.5, 3, 3, 3.5, 4, 4.5, 5, 4.5, 4, 3, 2.5,
    ],
  },
  {
    id: 'crystal_hi',
    label: 'Crystal Hi',
    gains: [
      3, 3, 2.5, 2, 1.5, 1, 0.5, 0, 0, 0, 0.5, 1, 1.5, 2, 3,
      4, 5, 6.5, 8, 9.5, 11, 12.5, 14, 15, 16, 16.5, 17, 16, 15, 14, 13,
    ],
  },
  {
    id: 'hifi_wave',
    label: 'Hi-Fi Wave',
    gains: [
      12, 11.5, 11, 10, 9, 7.5, 6, 4.5, 3, 2, 1.5, 1, 1.5, 2, 3,
      4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 13.5, 14, 13, 12, 11, 10,
    ],
  },
  {
    id: 'vocal_hd',
    label: 'Vocal HD',
    gains: [
      2, 2, 1.5, 1, 0.5, 0, 0, 0.5, 1, 2, 3.5, 5, 6.5, 8, 9.5,
      10.5, 11.5, 12, 11.5, 10.5, 9.5, 8.5, 7.5, 7, 6.5, 6, 5.5, 5, 4.5, 4, 3.5,
    ],
  },
  {
    id: 'concert_loud',
    label: 'Concert Loud',
    gains: [
      15, 14.5, 14, 13, 12, 10.5, 9, 7.5, 6, 5, 4.5, 4, 4.5, 5, 5.5,
      6.5, 7.5, 8.5, 9.5, 10.5, 11.5, 12, 12.5, 13, 13.5, 13.5, 13, 12, 11, 10, 9,
    ],
  },
  {
    id: 'max_amp',
    label: 'Max Amp',
    gains: [
      18, 17.5, 17, 16, 15, 14, 12.5, 11, 9.5, 8, 7, 6.5, 6, 6, 6.5,
      7, 7.5, 8.5, 9.5, 10.5, 11.5, 12.5, 13.5, 14.5, 15.5, 16, 16.5, 16, 15, 14, 13,
    ],
  },
];

export type AmpSoundMode =
  | 'studio_hd'
  | 'tube_warm'
  | 'sub_thunder'
  | 'ultra_loud'
  | 'hifi_wave'
  | 'crystal_vocal';

export interface AmpSoundProfile {
  id: AmpSoundMode;
  name: string;
  description: string;
  ampDriveDb: number;
  ampWarmth: number;
  loudnessBoost: number;
  subBassBoost: number;
  bassGain: number;
  toneGain: number;
  soundEnhance: number;
  surroundWidth: number;
  hdQualityMode: boolean;
}

export const AMP_SOUND_PROFILES: AmpSoundProfile[] = [
  {
    id: 'studio_hd',
    name: 'HD Studio Amp',
    description: 'Clean hi-res headroom & crisp detail',
    ampDriveDb: 5,
    ampWarmth: 20,
    loudnessBoost: 6,
    subBassBoost: 3,
    bassGain: 3,
    toneGain: 3,
    soundEnhance: 60,
    surroundWidth: 20,
    hdQualityMode: true,
  },
  {
    id: 'tube_warm',
    name: 'Warm Tube Wave',
    description: 'Rich analog tube warmth & smooth body',
    ampDriveDb: 6,
    ampWarmth: 75,
    loudnessBoost: 8,
    subBassBoost: 5,
    bassGain: 6.5,
    toneGain: -1,
    soundEnhance: 40,
    surroundWidth: 35,
    hdQualityMode: true,
  },
  {
    id: 'sub_thunder',
    name: 'Thunder Bass',
    description: 'Deep sub-bass slam & heavy low waves',
    ampDriveDb: 8,
    ampWarmth: 45,
    loudnessBoost: 10,
    subBassBoost: 11,
    bassGain: 14,
    toneGain: 2.5,
    soundEnhance: 50,
    surroundWidth: 30,
    hdQualityMode: true,
  },
  {
    id: 'ultra_loud',
    name: 'Ultra Loud Max',
    description: 'Maximum clean amplifier power output',
    ampDriveDb: 12,
    ampWarmth: 35,
    loudnessBoost: 15,
    subBassBoost: 7,
    bassGain: 8,
    toneGain: 4.5,
    soundEnhance: 75,
    surroundWidth: 40,
    hdQualityMode: true,
  },
  {
    id: 'hifi_wave',
    name: 'Hi-Fi Sound Wave',
    description: 'Wide 3D wave depth & sparkling highs',
    ampDriveDb: 7,
    ampWarmth: 40,
    loudnessBoost: 8,
    subBassBoost: 5,
    bassGain: 5,
    toneGain: 6,
    soundEnhance: 90,
    surroundWidth: 75,
    hdQualityMode: true,
  },
  {
    id: 'crystal_vocal',
    name: 'Crystal Vocal HD',
    description: 'Front-stage voice clarity & air lift',
    ampDriveDb: 6,
    ampWarmth: 15,
    loudnessBoost: 7,
    subBassBoost: 2,
    bassGain: 2,
    toneGain: 7,
    soundEnhance: 95,
    surroundWidth: 45,
    hdQualityMode: true,
  },
];

export type OutputProfileId =
  | 'auto'
  | 'bluetooth_hp'
  | 'wired_hp'
  | 'car_bt'
  | 'laptop_windows'
  | 'android_speaker';

export interface OutputDeviceProfile {
  id: OutputProfileId;
  name: string;
  description: string;
  bassGain: number;
  subBassBoost: number;
  toneGain: number;
  soundEnhance: number;
  loudnessBoost: number;
  surroundWidth: number;
  ampBoostMode: boolean;
  ampDriveDb: number;
  hdQualityMode: boolean;
}

export const OUTPUT_DEVICE_PROFILES: OutputDeviceProfile[] = [
  {
    id: 'auto',
    name: 'Default / Auto',
    description: 'Neutral reference audio',
    bassGain: 0,
    subBassBoost: 0,
    toneGain: 0,
    soundEnhance: 25,
    loudnessBoost: 0,
    surroundWidth: 0,
    ampBoostMode: false,
    ampDriveDb: 5,
    hdQualityMode: true,
  },
  {
    id: 'bluetooth_hp',
    name: 'Bluetooth Headphones',
    description: 'Restores wireless bass & crisp treble',
    bassGain: 5.5,
    subBassBoost: 6,
    toneGain: 4.5,
    soundEnhance: 65,
    loudnessBoost: 6,
    surroundWidth: 35,
    ampBoostMode: true,
    ampDriveDb: 5,
    hdQualityMode: true,
  },
  {
    id: 'wired_hp',
    name: 'Line / Wired Headphones',
    description: 'Pure wide-stage audiophile detail',
    bassGain: 3,
    subBassBoost: 4,
    toneGain: 3.5,
    soundEnhance: 75,
    loudnessBoost: 4,
    surroundWidth: 55,
    ampBoostMode: true,
    ampDriveDb: 4,
    hdQualityMode: true,
  },
  {
    id: 'car_bt',
    name: 'Car Bluetooth',
    description: 'Deep cabin bass & loud road-noise drive',
    bassGain: 9.5,
    subBassBoost: 10,
    toneGain: 4,
    soundEnhance: 60,
    loudnessBoost: 11,
    surroundWidth: 25,
    ampBoostMode: true,
    ampDriveDb: 8,
    hdQualityMode: true,
  },
  {
    id: 'laptop_windows',
    name: 'Laptop / Windows',
    description: 'Full body & clear louder laptop speakers',
    bassGain: 6.5,
    subBassBoost: 3,
    toneGain: 5,
    soundEnhance: 75,
    loudnessBoost: 9,
    surroundWidth: 45,
    ampBoostMode: true,
    ampDriveDb: 7,
    hdQualityMode: true,
  },
  {
    id: 'android_speaker',
    name: 'Android / Pixel Speaker',
    description: 'Optimized for Pixel stereo speakers',
    bassGain: 4.5,
    subBassBoost: 2,
    toneGain: 4.5,
    soundEnhance: 70,
    loudnessBoost: 8,
    surroundWidth: 40,
    ampBoostMode: true,
    ampDriveDb: 6,
    hdQualityMode: true,
  },
];

export interface AudioOutputDeviceInfo {
  deviceId: string;
  label: string;
  kind: string;
}

export type CastConnectionState = 'disconnected' | 'connecting' | 'connected';

export type AppThemeId =
  | 'night'
  | 'day'
  | 'midnight_blue'
  | 'emerald_studio'
  | 'sunset_gold'
  | 'royal_purple'
  | 'day_warm';

export interface AppThemeOption {
  id: AppThemeId;
  name: string;
  mode: 'dark' | 'light';
  swatchBg: string;
  swatchAccent: string;
}

export const APP_THEMES: AppThemeOption[] = [
  { id: 'night', name: 'Night (Dark)', mode: 'dark', swatchBg: '#0D0D0F', swatchAccent: '#FA243C' },
  { id: 'day', name: 'Day (Light)', mode: 'light', swatchBg: '#F3F4F6', swatchAccent: '#FA243C' },
  { id: 'midnight_blue', name: 'Midnight Blue', mode: 'dark', swatchBg: '#07101F', swatchAccent: '#38BDF8' },
  { id: 'emerald_studio', name: 'Emerald Dark', mode: 'dark', swatchBg: '#06130E', swatchAccent: '#10B981' },
  { id: 'sunset_gold', name: 'Sunset Amber', mode: 'dark', swatchBg: '#130C08', swatchAccent: '#F59E0B' },
  { id: 'royal_purple', name: 'Royal Violet', mode: 'dark', swatchBg: '#0F0A1A', swatchAccent: '#C084FC' },
  { id: 'day_warm', name: 'Warm Day (Light)', mode: 'light', swatchBg: '#F3EDE2', swatchAccent: '#D93829' },
];

export type WallpaperMode = 'none' | 'music_logo' | 'studio_wave' | 'aurora_mesh';

export const WALLPAPER_OPTIONS: { id: WallpaperMode; name: string; description: string }[] = [
  { id: 'none', name: 'No Wallpaper', description: 'Clean solid background' },
  { id: 'music_logo', name: 'Music Logo', description: 'Raees Player audio mark' },
  { id: 'studio_wave', name: 'Sound Wave', description: 'Acoustic wave lines' },
  { id: 'aurora_mesh', name: 'Ambient Glow', description: 'Soft theme gradient' },
];

export type AlbumArtMode = 'photo' | 'logo' | 'hidden';

export type InterfaceStyle = 'ios_classic' | 'minimal_flat' | 'card_deck' | 'compact_pro';
export type ButtonStyle = 'ios_round' | 'pill_capsule' | 'square_amp' | 'outline_ring';
export type ButtonPosition = 'center' | 'left' | 'right' | 'split';

export type WidgetStyle =
  | 'classic_line'
  | 'pill_deck'
  | 'stacked_card'
  | 'minimal_strip'
  | 'custom';

export type WidgetPosition = 'top' | 'bottom' | 'off';

export interface CustomWidgetConfig {
  showBackButton: boolean;
  showTimeLabels: boolean;
  showVolumeButtons: boolean;
  compactLayout: boolean;
  cornerStyle: 'rounded' | 'pill' | 'sharp';
  controlsOrder: 'controls_first' | 'timeline_first';
}

export interface PersistedAudioSettings {
  volume: number;
  muted: boolean;
  balance: number;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackSpeed: number;
  eqEnabled: boolean;
  eqPresetId: string;
  eqGains: number[];
  ampBoostMode: boolean;
  ampSoundMode: AmpSoundMode;
  ampDriveDb: number;
  ampWarmth: number;
  hdQualityMode: boolean;
  outputProfile: OutputProfileId;
  outputDeviceId: string;
  bassGain: number;
  subBassBoost: number;
  toneGain: number;
  loudnessBoost: number;
  surroundWidth: number;
  soundEnhance: number;
  soundEffectMode: SoundEffectMode;
  visualizerMode: VisualizerMode;
  themeId: AppThemeId;
  wallpaperMode: WallpaperMode;
  albumArtMode: AlbumArtMode;
  interfaceStyle: InterfaceStyle;
  buttonStyle: ButtonStyle;
  buttonPosition: ButtonPosition;
  widgetStyle: WidgetStyle;
  widgetPosition: WidgetPosition;
  customWidget: CustomWidgetConfig;
}

export const DEFAULT_AUDIO_SETTINGS: PersistedAudioSettings = {
  volume: 0.85,
  muted: false,
  balance: 0,
  shuffle: false,
  repeat: 'all',
  playbackSpeed: 1,
  eqEnabled: true,
  eqPresetId: 'flat',
  eqGains: Array(31).fill(0),
  ampBoostMode: false,
  ampSoundMode: 'studio_hd',
  ampDriveDb: 5,
  ampWarmth: 20,
  hdQualityMode: true,
  outputProfile: 'auto',
  outputDeviceId: 'default',
  bassGain: 0,
  subBassBoost: 0,
  toneGain: 0,
  loudnessBoost: 0,
  surroundWidth: 0,
  soundEnhance: 0,
  soundEffectMode: 'off',
  visualizerMode: 'spectrum',
  themeId: 'night',
  wallpaperMode: 'none',
  albumArtMode: 'photo',
  interfaceStyle: 'ios_classic',
  buttonStyle: 'ios_round',
  buttonPosition: 'center',
  widgetStyle: 'classic_line',
  widgetPosition: 'top',
  customWidget: {
    showBackButton: true,
    showTimeLabels: true,
    showVolumeButtons: true,
    compactLayout: false,
    cornerStyle: 'rounded',
    controlsOrder: 'controls_first',
  },
};
