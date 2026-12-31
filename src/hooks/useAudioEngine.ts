import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AMPLIFIER_EQ_SHAPES,
  AMP_SOUND_PROFILES,
  APP_THEMES,
  DEFAULT_AUDIO_SETTINGS,
  EQ_BANDS,
  EQ_PRESETS,
  OUTPUT_DEVICE_PROFILES,
  SOUND_EFFECT_MODES,
  TONE_PRESET_BUTTONS,
  type AmpSoundMode,
  type AmplifierEqShapeId,
  type AppThemeId,
  type AudioOutputDeviceInfo,
  type ButtonPosition,
  type ButtonStyle,
  type CastConnectionState,
  type CustomWidgetConfig,
  type InterfaceStyle,
  type OutputProfileId,
  type PersistedAudioSettings,
  type RepeatMode,
  type SoundEffectMode,
  type Track,
  type VisualizerMode,
  type WallpaperMode,
  type WidgetPosition,
  type WidgetStyle,
  type AlbumArtMode,
} from '../types/audio';
import { getTrackBlob, loadAudioSettings, saveAudioSettings } from '../utils/audioStorage';

interface UseAudioEngineOptions {
  tracks: Track[];
  onTrackPlayed: (trackId: string) => void;
}

function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function buildWarmthCurve(warmthPct: number): Float32Array<ArrayBuffer> {
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const drive = 1 + (Math.max(0, Math.min(100, warmthPct)) / 100) * 2.4;
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = warmthPct <= 1 ? x : Math.tanh(x * drive) / norm;
  }
  return curve;
}

export function useAudioEngine({ tracks, onTrackPlayed }: UseAudioEngineOptions) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const subBassFilterRef = useRef<BiquadFilterNode | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const toneFilterRef = useRef<BiquadFilterNode | null>(null);
  const enhanceMidFilterRef = useRef<BiquadFilterNode | null>(null);
  const enhanceAirFilterRef = useRef<BiquadFilterNode | null>(null);
  const hdBodyFilterRef = useRef<BiquadFilterNode | null>(null);
  const hdAirFilterRef = useRef<BiquadFilterNode | null>(null);
  const eqFiltersRef = useRef<BiquadFilterNode[]>([]);
  const loudnessGainRef = useRef<GainNode | null>(null);
  const tubeShaperRef = useRef<WaveShaperNode | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const surroundWetGainRef = useRef<GainNode | null>(null);
  const stereoPannerRef = useRef<StereoPannerNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const currentObjectUrlRef = useRef<string | null>(null);

  const [settings, setSettings] = useState<PersistedAudioSettings>(DEFAULT_AUDIO_SETTINGS);
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [isLoadingTrack, setIsLoadingTrack] = useState(false);

  const [audioOutputDevices, setAudioOutputDevices] = useState<AudioOutputDeviceInfo[]>([]);
  const [castSupported, setCastSupported] = useState(false);
  const [castState, setCastState] = useState<CastConnectionState>('disconnected');
  const [airPlaySupported, setAirPlaySupported] = useState(false);
  const [outputStatusMessage, setOutputStatusMessage] = useState<string | null>(null);

  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;

  const queueIdsRef = useRef(queueIds);
  queueIdsRef.current = queueIds;

  const currentTrackIdRef = useRef(currentTrackId);
  currentTrackIdRef.current = currentTrackId;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onTrackPlayedRef = useRef(onTrackPlayed);
  onTrackPlayedRef.current = onTrackPlayed;

  const [remotePreviewTrack, setRemotePreviewTrack] = useState<Track | null>(null);
  const currentTrack =
    tracks.find((t) => t.id === currentTrackId) ||
    (remotePreviewTrack && remotePreviewTrack.id === currentTrackId
      ? remotePreviewTrack
      : null);

  // Load persisted settings from IndexedDB
  useEffect(() => {
    let active = true;
    loadAudioSettings().then((loaded) => {
      if (!active) return;
      setSettings(loaded);
      setSettingsLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist settings whenever updated after initial load
  useEffect(() => {
    if (!settingsLoaded) return;
    saveAudioSettings(settings).catch(() => {});
  }, [settings, settingsLoaded]);

  // Sync active theme palette to <html data-theme="..."> and .dark class
  useEffect(() => {
    const themeMeta = APP_THEMES.find((t) => t.id === settings.themeId) || APP_THEMES[0];
    const root = document.documentElement;
    root.setAttribute('data-theme', themeMeta.id);
    if (themeMeta.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', themeMeta.swatchBg);
    }
  }, [settings.themeId]);

  const ensureAudioGraph = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.crossOrigin = 'anonymous';
      audio.setAttribute('playsinline', '');
      audioRef.current = audio;
    }

    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaElementSource(audioRef.current);
      sourceNodeRef.current = source;

      // Dedicated Sub-Bass Punch filter (45 Hz)
      const subBassFilter = ctx.createBiquadFilter();
      subBassFilter.type = 'lowshelf';
      subBassFilter.frequency.value = 45;
      subBassFilter.gain.value = settingsRef.current.subBassBoost ?? 0;
      subBassFilterRef.current = subBassFilter;

      // Bass shelf filter (90 Hz)
      const bassFilter = ctx.createBiquadFilter();
      bassFilter.type = 'lowshelf';
      bassFilter.frequency.value = 90;
      bassFilter.gain.value = settingsRef.current.bassGain ?? 0;
      bassFilterRef.current = bassFilter;

      // Tones / Treble shelf filter (6.5 kHz)
      const toneFilter = ctx.createBiquadFilter();
      toneFilter.type = 'highshelf';
      toneFilter.frequency.value = 6500;
      toneFilter.gain.value = settingsRef.current.toneGain ?? 0;
      toneFilterRef.current = toneFilter;

      // Sound Enhance clarity & air exciter filters (2.8 kHz presence + 10.5 kHz air)
      const enhanceLevel = (settingsRef.current.soundEnhance ?? 0) / 100;
      const enhanceMidFilter = ctx.createBiquadFilter();
      enhanceMidFilter.type = 'peaking';
      enhanceMidFilter.frequency.value = 2800;
      enhanceMidFilter.Q.value = 1.05;
      enhanceMidFilter.gain.value = enhanceLevel * 5.5;
      enhanceMidFilterRef.current = enhanceMidFilter;

      const enhanceAirFilter = ctx.createBiquadFilter();
      enhanceAirFilter.type = 'highshelf';
      enhanceAirFilter.frequency.value = 10500;
      enhanceAirFilter.gain.value = enhanceLevel * 7.5;
      enhanceAirFilterRef.current = enhanceAirFilter;

      // High-Definition Wave Body & Air Harmonics (125 Hz wave fullness + 14 kHz HD air)
      const hdEnabled = settingsRef.current.hdQualityMode ?? true;
      const hdBodyFilter = ctx.createBiquadFilter();
      hdBodyFilter.type = 'peaking';
      hdBodyFilter.frequency.value = 125;
      hdBodyFilter.Q.value = 0.85;
      hdBodyFilter.gain.value = hdEnabled ? 1.8 : 0;
      hdBodyFilterRef.current = hdBodyFilter;

      const hdAirFilter = ctx.createBiquadFilter();
      hdAirFilter.type = 'highshelf';
      hdAirFilter.frequency.value = 14000;
      hdAirFilter.gain.value = hdEnabled ? 2.5 : 0;
      hdAirFilterRef.current = hdAirFilter;

      // 31-Band 1/3-Octave Amplifier Graphic Equalizer (20 Hz - 20 kHz, -18 dB to +24 dB)
      const filters = EQ_BANDS.map((band, index) => {
        const filter = ctx.createBiquadFilter();
        filter.type = index === 0 ? 'lowshelf' : index === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = band.frequency;
        filter.Q.value = 4.32;
        filter.gain.value = settingsRef.current.eqEnabled
          ? settingsRef.current.eqGains[index] ?? 0
          : 0;
        return filter;
      });
      eqFiltersRef.current = filters;

      // Louder Preamp Gain + Amp High-Gain Drive feeding Tube Warmth WaveShaper & Protective Limiter
      const loudnessGain = ctx.createGain();
      const driveBoost = settingsRef.current.ampBoostMode
        ? settingsRef.current.ampDriveDb ?? 5
        : 0;
      const totalPreampDb = Math.min(24, (settingsRef.current.loudnessBoost ?? 0) + driveBoost);
      loudnessGain.gain.value = dbToLinear(totalPreampDb);
      loudnessGainRef.current = loudnessGain;

      const tubeShaper = ctx.createWaveShaper();
      tubeShaper.oversample = '2x';
      tubeShaper.curve = buildWarmthCurve(
        settingsRef.current.ampBoostMode ? settingsRef.current.ampWarmth ?? 20 : 0
      );
      tubeShaperRef.current = tubeShaper;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = settingsRef.current.ampBoostMode ? -5 : -3;
      compressor.knee.value = 8;
      compressor.ratio.value = settingsRef.current.ampBoostMode ? 10 : 8;
      compressor.attack.value = 0.002;
      compressor.release.value = 0.14;
      compressorRef.current = compressor;

      // Spatial 3D Surround Delay Path
      const dryGain = ctx.createGain();
      dryGain.gain.value = 1;

      const splitter = ctx.createChannelSplitter(2);
      const delayL = ctx.createDelay(0.1);
      const delayR = ctx.createDelay(0.1);
      delayL.delayTime.value = 0.013;
      delayR.delayTime.value = 0.021;
      const merger = ctx.createChannelMerger(2);

      const surroundWetGain = ctx.createGain();
      surroundWetGain.gain.value = ((settingsRef.current.surroundWidth ?? 0) / 100) * 0.45;
      surroundWetGainRef.current = surroundWetGain;

      // Speaker Left / Right Balance (StereoPannerNode)
      const stereoPanner = ctx.createStereoPanner();
      stereoPanner.pan.value = settingsRef.current.balance ?? 0;
      stereoPannerRef.current = stereoPanner;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;
      analyserRef.current = analyser;

      const masterGain = ctx.createGain();
      masterGain.gain.value = settingsRef.current.muted ? 0 : settingsRef.current.volume;
      gainNodeRef.current = masterGain;

      // Connect graph:
      // source -> subBass -> bass -> tone -> enhanceMid -> enhanceAir -> hdBody -> hdAir -> 31-band EQ -> loudnessGain -> tubeShaper -> compressor -> dry/surround -> analyser -> stereoPanner -> masterGain -> destination
      source.connect(subBassFilter);
      subBassFilter.connect(bassFilter);
      bassFilter.connect(toneFilter);
      toneFilter.connect(enhanceMidFilter);
      enhanceMidFilter.connect(enhanceAirFilter);
      enhanceAirFilter.connect(hdBodyFilter);
      hdBodyFilter.connect(hdAirFilter);

      let prevNode: AudioNode = hdAirFilter;
      for (const f of filters) {
        prevNode.connect(f);
        prevNode = f;
      }

      prevNode.connect(loudnessGain);
      loudnessGain.connect(tubeShaper);
      tubeShaper.connect(compressor);

      // Dry path
      compressor.connect(dryGain);
      dryGain.connect(analyser);

      // Cross-delayed 3D Surround spatial path
      compressor.connect(splitter);
      splitter.connect(delayL, 1); // R -> delayed L
      splitter.connect(delayR, 0); // L -> delayed R
      delayL.connect(merger, 0, 0);
      delayR.connect(merger, 0, 1);
      merger.connect(surroundWetGain);
      surroundWetGain.connect(analyser);

      analyser.connect(stereoPanner);
      stereoPanner.connect(masterGain);
      masterGain.connect(ctx.destination);
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }

    return audioRef.current;
  }, []);

  // Sync EQ, Sub-Bass, Bass, Tone, Sound Enhance, HD Quality, Amp Warmth, Louder Boost & 3D Surround
  useEffect(() => {
    const filters = eqFiltersRef.current;
    const now = audioCtxRef.current?.currentTime || 0;
    if (subBassFilterRef.current) {
      subBassFilterRef.current.gain.setTargetAtTime(settings.subBassBoost ?? 0, now, 0.02);
    }
    if (bassFilterRef.current) {
      bassFilterRef.current.gain.setTargetAtTime(settings.bassGain ?? 0, now, 0.02);
    }
    if (toneFilterRef.current) {
      toneFilterRef.current.gain.setTargetAtTime(settings.toneGain ?? 0, now, 0.02);
    }
    const enhanceLevel = (settings.soundEnhance ?? 0) / 100;
    if (enhanceMidFilterRef.current) {
      enhanceMidFilterRef.current.gain.setTargetAtTime(enhanceLevel * 5.5, now, 0.02);
    }
    if (enhanceAirFilterRef.current) {
      enhanceAirFilterRef.current.gain.setTargetAtTime(enhanceLevel * 7.5, now, 0.02);
    }
    const hdEnabled = settings.hdQualityMode ?? true;
    const warmthRatio = (settings.ampWarmth ?? 0) / 100;
    if (hdBodyFilterRef.current) {
      const bodyBoost = (hdEnabled ? 1.8 : 0) + (settings.ampBoostMode ? warmthRatio * 2.2 : 0);
      hdBodyFilterRef.current.gain.setTargetAtTime(bodyBoost, now, 0.02);
    }
    if (hdAirFilterRef.current) {
      hdAirFilterRef.current.gain.setTargetAtTime(hdEnabled ? 2.8 : 0, now, 0.02);
    }
    if (loudnessGainRef.current) {
      const driveBoost = settings.ampBoostMode ? settings.ampDriveDb ?? 5 : 0;
      const totalPreampDb = Math.min(24, (settings.loudnessBoost ?? 0) + driveBoost);
      loudnessGainRef.current.gain.setTargetAtTime(dbToLinear(totalPreampDb), now, 0.02);
    }
    if (tubeShaperRef.current) {
      tubeShaperRef.current.curve = buildWarmthCurve(
        settings.ampBoostMode ? settings.ampWarmth ?? 20 : 0
      );
    }
    if (compressorRef.current) {
      compressorRef.current.threshold.setTargetAtTime(settings.ampBoostMode ? -5 : -3, now, 0.02);
      compressorRef.current.ratio.setTargetAtTime(settings.ampBoostMode ? 10 : 8, now, 0.02);
    }
    if (surroundWetGainRef.current) {
      surroundWetGainRef.current.gain.setTargetAtTime(
        ((settings.surroundWidth ?? 0) / 100) * 0.45,
        now,
        0.02
      );
    }
    if (filters.length === 0) return;
    filters.forEach((filter, idx) => {
      const targetGain = settings.eqEnabled ? settings.eqGains[idx] ?? 0 : 0;
      filter.gain.setTargetAtTime(targetGain, now, 0.02);
    });
  }, [
    settings.eqEnabled,
    settings.eqGains,
    settings.ampBoostMode,
    settings.ampDriveDb,
    settings.ampWarmth,
    settings.hdQualityMode,
    settings.bassGain,
    settings.subBassBoost,
    settings.toneGain,
    settings.soundEnhance,
    settings.loudnessBoost,
    settings.surroundWidth,
  ]);

  // Sync Volume, Mute, Speaker Left/Right Balance & Playback Speed
  useEffect(() => {
    const now = audioCtxRef.current?.currentTime || 0;
    if (stereoPannerRef.current) {
      stereoPannerRef.current.pan.setTargetAtTime(settings.balance ?? 0, now, 0.015);
    }
    if (gainNodeRef.current) {
      const vol = settings.muted ? 0 : settings.volume;
      gainNodeRef.current.gain.setTargetAtTime(vol, now, 0.015);
    }
    if (audioRef.current) {
      audioRef.current.playbackRate = settings.playbackSpeed;
    }
  }, [settings.volume, settings.muted, settings.balance, settings.playbackSpeed]);

  const loadAndPlayTrack = useCallback(
    async (trackId: string, customQueue?: string[], autoPlay = true) => {
      const targetTrack = tracksRef.current.find((t) => t.id === trackId);
      if (!targetTrack) return;

      if (customQueue && customQueue.length > 0) {
        setQueueIds(customQueue);
      } else if (!queueIdsRef.current.includes(trackId)) {
        setQueueIds(tracksRef.current.map((t) => t.id));
      }

      setRemotePreviewTrack(null);
      setAudioError(null);
      setIsLoadingTrack(true);
      setCurrentTrackId(trackId);
      setCurrentTime(0);
      setDuration(targetTrack.duration || 0);

      try {
        const audio = ensureAudioGraph();
        const blob = await getTrackBlob(trackId);
        if (!blob) {
          setAudioError('Audio file could not be found in offline storage.');
          setIsLoadingTrack(false);
          setIsPlaying(false);
          return;
        }

        if (currentObjectUrlRef.current) {
          URL.revokeObjectURL(currentObjectUrlRef.current);
          currentObjectUrlRef.current = null;
        }

        const objectUrl = URL.createObjectURL(blob);
        currentObjectUrlRef.current = objectUrl;
        audio.src = objectUrl;
        audio.playbackRate = settingsRef.current.playbackSpeed;
        audio.load();

        if (autoPlay) {
          await audio.play();
          setIsPlaying(true);
          onTrackPlayedRef.current(trackId);
        } else {
          setIsPlaying(false);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to decode or play this audio format.';
        setAudioError(message);
        setIsPlaying(false);
      } finally {
        setIsLoadingTrack(false);
      }
    },
    [ensureAudioGraph]
  );

  const togglePlayPause = useCallback(async () => {
    if (!currentTrackIdRef.current) {
      const firstId = queueIdsRef.current[0] || tracksRef.current[0]?.id;
      if (firstId) {
        await loadAndPlayTrack(firstId, undefined, true);
      }
      return;
    }

    const audio = ensureAudioGraph();
    if (!audio.src) {
      await loadAndPlayTrack(currentTrackIdRef.current, undefined, true);
      return;
    }

    if (audio.paused) {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('Playback was blocked by browser audio policy. Click Play again.');
      }
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [ensureAudioGraph, loadAndPlayTrack]);

  const seekTo = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, Number.isFinite(audio.duration) ? audio.duration : seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const getActiveQueue = useCallback(() => {
    const availableIds = new Set(tracksRef.current.map((t) => t.id));
    const filtered = queueIdsRef.current.filter((id) => availableIds.has(id));
    return filtered.length > 0 ? filtered : tracksRef.current.map((t) => t.id);
  }, []);

  const playNext = useCallback(
    async (fromEnded = false) => {
      const queue = getActiveQueue();
      if (queue.length === 0) return;

      const curId = currentTrackIdRef.current;
      const repeatMode = settingsRef.current.repeat;

      if (fromEnded && repeatMode === 'one' && curId) {
        seekTo(0);
        const audio = audioRef.current;
        if (audio) {
          await audio.play().catch(() => {});
          setIsPlaying(true);
        }
        return;
      }

      if (settingsRef.current.shuffle && queue.length > 1) {
        const candidates = queue.filter((id) => id !== curId);
        const randomId = candidates[Math.floor(Math.random() * candidates.length)];
        await loadAndPlayTrack(randomId, queue, true);
        return;
      }

      const currentIdx = curId ? queue.indexOf(curId) : -1;
      const nextIdx = currentIdx + 1;

      if (nextIdx < queue.length) {
        await loadAndPlayTrack(queue[nextIdx], queue, true);
      } else if (repeatMode === 'all' || !fromEnded) {
        await loadAndPlayTrack(queue[0], queue, true);
      } else {
        setIsPlaying(false);
        seekTo(0);
      }
    },
    [getActiveQueue, loadAndPlayTrack, seekTo]
  );

  const playPrevious = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      seekTo(0);
      return;
    }

    const queue = getActiveQueue();
    if (queue.length === 0) return;

    const curId = currentTrackIdRef.current;
    const currentIdx = curId ? queue.indexOf(curId) : 0;
    const prevIdx = currentIdx <= 0 ? queue.length - 1 : currentIdx - 1;
    await loadAndPlayTrack(queue[prevIdx], queue, true);
  }, [getActiveQueue, loadAndPlayTrack, seekTo]);

  // Attach HTMLAudioElement listeners once audio element is initialized
  useEffect(() => {
    const audio = audioRef.current || new Audio();
    if (!audioRef.current) {
      audio.preload = 'auto';
      audio.crossOrigin = 'anonymous';
      audioRef.current = audio;
    }

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };

    const handleEnded = () => {
      playNext(true);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleError = () => {
      setIsPlaying(false);
      setIsLoadingTrack(false);
    };

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        audioCtxRef.current?.state === 'suspended' &&
        audioRef.current &&
        !audioRef.current.paused
      ) {
        audioCtxRef.current.resume().catch(() => {});
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Detect RemotePlayback (Chromecast) & AirPlay capabilities
    const remote = (audio as HTMLAudioElement & {
      remote?: {
        state?: CastConnectionState;
        addEventListener?: (evt: string, cb: () => void) => void;
        removeEventListener?: (evt: string, cb: () => void) => void;
      };
      webkitShowPlaybackTargetPicker?: () => void;
    }).remote;

    if (remote) {
      setCastSupported(true);
      if (remote.state) setCastState(remote.state);
    } else if ('PresentationRequest' in window) {
      setCastSupported(true);
    }

    const onCastStateChange = () => {
      if (remote?.state) setCastState(remote.state);
    };
    remote?.addEventListener?.('connecting', onCastStateChange);
    remote?.addEventListener?.('connect', onCastStateChange);
    remote?.addEventListener?.('disconnect', onCastStateChange);

    const webkitAudio = audio as HTMLAudioElement & {
      webkitShowPlaybackTargetPicker?: () => void;
    };
    setAirPlaySupported(typeof webkitAudio.webkitShowPlaybackTargetPicker === 'function');

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      remote?.removeEventListener?.('connecting', onCastStateChange);
      remote?.removeEventListener?.('connect', onCastStateChange);
      remote?.removeEventListener?.('disconnect', onCastStateChange);
    };
  }, [playNext]);

  // Enumerate available audio output devices (Bluetooth, Line Headphones, Car BT, Laptop/Windows)
  const refreshOutputDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices
        .filter((d) => d.kind === 'audiooutput')
        .map((d, index) => ({
          deviceId: d.deviceId || `output-${index}`,
          label:
            d.label ||
            (d.deviceId === 'default'
              ? 'System Default Output'
              : `Audio Output ${index + 1}`),
          kind: d.kind,
        }));
      setAudioOutputDevices(outputs);
    } catch {
      // Ignore permission errors before prompt
    }
  }, []);

  useEffect(() => {
    refreshOutputDevices();
    const md = navigator.mediaDevices;
    if (md?.addEventListener) {
      md.addEventListener('devicechange', refreshOutputDevices);
      return () => md.removeEventListener('devicechange', refreshOutputDevices);
    }
  }, [refreshOutputDevices]);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (currentObjectUrlRef.current) {
        URL.revokeObjectURL(currentObjectUrlRef.current);
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  // Media Session API for Google Pixel 7 Pro / Android 17 lock screen & notification controls
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack) return;

    try {
      const resolvedArtworkUrl = currentTrack.coverUrl
        ? currentTrack.coverUrl.startsWith('data:') || currentTrack.coverUrl.startsWith('blob:')
          ? currentTrack.coverUrl
          : new URL(currentTrack.coverUrl, window.location.origin).href
        : new URL('/icon.svg', window.location.origin).href;

      const artworkType = resolvedArtworkUrl.endsWith('.svg')
        ? 'image/svg+xml'
        : resolvedArtworkUrl.startsWith('data:image/png')
        ? 'image/png'
        : 'image/jpeg';

      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album || 'Raees Player',
        artwork: [{ src: resolvedArtworkUrl, sizes: '512x512', type: artworkType }],
      });

      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

      navigator.mediaSession.setActionHandler('play', async () => {
        const audio = ensureAudioGraph();
        if (audioCtxRef.current?.state === 'suspended') {
          await audioCtxRef.current.resume().catch(() => {});
        }
        if (audio.src && audio.paused) {
          await audio.play().catch(() => {});
          setIsPlaying(true);
        } else if (!audio.src && currentTrackIdRef.current) {
          await loadAndPlayTrack(currentTrackIdRef.current, undefined, true);
        }
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        const audio = audioRef.current;
        if (audio && !audio.paused) {
          audio.pause();
        }
        setIsPlaying(false);
      });

      navigator.mediaSession.setActionHandler('previoustrack', () => playPrevious());
      navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        const offset = details.seekOffset || 10;
        seekTo(Math.max(0, (audioRef.current?.currentTime || 0) - offset));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        const offset = details.seekOffset || 10;
        seekTo((audioRef.current?.currentTime || 0) + offset);
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          seekTo(details.seekTime);
        }
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.currentTime = 0;
        }
        setIsPlaying(false);
        setCurrentTime(0);
      });
    } catch {
      // Ignore unsupported media session actions
    }
  }, [
    currentTrack,
    ensureAudioGraph,
    isPlaying,
    loadAndPlayTrack,
    playNext,
    playPrevious,
    seekTo,
  ]);

  // Sync live timeline position to lock screen media card
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentTrack || duration <= 0) return;
    try {
      if (typeof navigator.mediaSession.setPositionState === 'function') {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate: settings.playbackSpeed,
          position: Math.min(duration, Math.max(0, currentTime)),
        });
      }
    } catch {
      // Ignore invalid position states during track switching
    }
  }, [currentTrack, currentTime, duration, settings.playbackSpeed]);

  // If active local track was removed from library, reset safely
  useEffect(() => {
    if (
      currentTrackId &&
      (!remotePreviewTrack || remotePreviewTrack.id !== currentTrackId) &&
      !tracks.some((t) => t.id === currentTrackId)
    ) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
      }
      setCurrentTrackId(null);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
    }
  }, [tracks, currentTrackId, remotePreviewTrack]);

  const setVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    setSettings((prev) => ({
      ...prev,
      volume: clamped,
      muted: clamped === 0 ? true : false,
    }));
  }, []);

  const toggleMute = useCallback(() => {
    setSettings((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const setBalance = useCallback((balance: number) => {
    const clamped = Math.max(-1, Math.min(1, balance));
    const snapped = Math.abs(clamped) < 0.04 ? 0 : Math.round(clamped * 100) / 100;
    setSettings((prev) => ({ ...prev, balance: snapped }));
  }, []);

  const resetVolumeAndBalance = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      volume: DEFAULT_AUDIO_SETTINGS.volume,
      muted: false,
      balance: 0,
    }));
  }, []);

  const toggleShuffle = useCallback(() => {
    setSettings((prev) => ({ ...prev, shuffle: !prev.shuffle }));
  }, []);

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    setSettings((prev) => {
      const next = order[(order.indexOf(prev.repeat) + 1) % order.length];
      return { ...prev, repeat: next };
    });
  }, []);

  const setPlaybackSpeed = useCallback((speed: number) => {
    setSettings((prev) => ({ ...prev, playbackSpeed: speed }));
  }, []);

  const toggleEqEnabled = useCallback(() => {
    setSettings((prev) => ({ ...prev, eqEnabled: !prev.eqEnabled }));
  }, []);

  const setEqBandGain = useCallback((index: number, gain: number) => {
    setSettings((prev) => {
      const nextGains = [...prev.eqGains];
      nextGains[index] = Math.max(-18, Math.min(24, gain));
      return {
        ...prev,
        eqEnabled: true,
        eqPresetId: 'custom',
        eqGains: nextGains,
      };
    });
  }, []);

  const applyEqPreset = useCallback((presetId: string) => {
    const found = EQ_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSettings((prev) => ({
      ...prev,
      eqEnabled: true,
      eqPresetId: found.id,
      eqGains: [...found.gains],
    }));
  }, []);

  const toggleAmpBoostMode = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      ampBoostMode: !prev.ampBoostMode,
      eqEnabled: true,
    }));
  }, []);

  const nudgeAllEqBands = useCallback((deltaDb: number) => {
    setSettings((prev) => ({
      ...prev,
      eqEnabled: true,
      eqPresetId: 'custom',
      eqGains: prev.eqGains.map((g) =>
        Math.max(-18, Math.min(24, Math.round((g + deltaDb) * 2) / 2))
      ),
    }));
  }, []);

  const applyAmplifierEqShape = useCallback((shapeId: AmplifierEqShapeId) => {
    const shape = AMPLIFIER_EQ_SHAPES.find((s) => s.id === shapeId);
    if (!shape) return;
    setSettings((prev) => ({
      ...prev,
      eqEnabled: true,
      ampBoostMode: true,
      eqPresetId: shape.id,
      eqGains: [...shape.gains],
    }));
  }, []);

  const setBassGain = useCallback((gain: number) => {
    const clamped = Math.max(-12, Math.min(18, gain));
    setSettings((prev) => ({ ...prev, bassGain: clamped }));
  }, []);

  const setSubBassBoost = useCallback((gain: number) => {
    const clamped = Math.max(0, Math.min(12, gain));
    setSettings((prev) => ({ ...prev, subBassBoost: clamped }));
  }, []);

  const setToneGain = useCallback((gain: number) => {
    const clamped = Math.max(-12, Math.min(12, gain));
    setSettings((prev) => ({ ...prev, toneGain: clamped }));
  }, []);

  const setSoundEnhance = useCallback((level: number) => {
    const clamped = Math.max(0, Math.min(100, level));
    setSettings((prev) => ({ ...prev, soundEnhance: clamped }));
  }, []);

  const applyTonePresetButton = useCallback((presetId: string) => {
    const preset = TONE_PRESET_BUTTONS.find((t) => t.id === presetId);
    if (!preset) return;
    setSettings((prev) => ({
      ...prev,
      bassGain: preset.bassGain,
      subBassBoost: preset.subBassBoost,
      toneGain: preset.toneGain,
      soundEnhance: preset.soundEnhance,
    }));
  }, []);

  const resetBassAndTone = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      bassGain: 0,
      subBassBoost: 0,
      toneGain: 0,
    }));
  }, []);

  const setLoudnessBoost = useCallback((gain: number) => {
    const clamped = Math.max(0, Math.min(18, gain));
    setSettings((prev) => ({ ...prev, loudnessBoost: clamped }));
  }, []);

  const setSurroundWidth = useCallback((width: number) => {
    const clamped = Math.max(0, Math.min(100, width));
    setSettings((prev) => ({ ...prev, surroundWidth: clamped }));
  }, []);

  const applySoundEffectMode = useCallback((mode: SoundEffectMode) => {
    const preset = SOUND_EFFECT_MODES.find((m) => m.id === mode);
    if (!preset) return;
    setSettings((prev) => ({
      ...prev,
      soundEffectMode: preset.id,
      loudnessBoost: preset.loudnessBoost,
      subBassBoost: preset.subBassBoost,
      bassGain: preset.bassGain,
      toneGain: preset.toneGain,
      surroundWidth: preset.surroundWidth,
      soundEnhance: preset.soundEnhance,
    }));
  }, []);

  const resetSpatialAndEnhance = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      soundEffectMode: 'off',
      surroundWidth: 0,
      soundEnhance: 0,
      loudnessBoost: 0,
      ampBoostMode: false,
    }));
  }, []);

  const playRemoteStream = useCallback(
    async (streamTrack: Track, streamUrl: string) => {
      setAudioError(null);
      setIsLoadingTrack(true);
      setRemotePreviewTrack(streamTrack);
      setCurrentTrackId(streamTrack.id);
      setCurrentTime(0);
      setDuration(streamTrack.duration || 0);

      try {
        const audio = ensureAudioGraph();
        if (currentObjectUrlRef.current) {
          URL.revokeObjectURL(currentObjectUrlRef.current);
          currentObjectUrlRef.current = null;
        }
        audio.src = streamUrl;
        audio.playbackRate = settingsRef.current.playbackSpeed;
        audio.load();
        await audio.play();
        setIsPlaying(true);
      } catch {
        setAudioError('Could not stream this audio URL directly. Try downloading or choosing another track.');
        setIsPlaying(false);
      } finally {
        setIsLoadingTrack(false);
      }
    },
    [ensureAudioGraph]
  );

  const setVisualizerMode = useCallback((mode: VisualizerMode) => {
    setSettings((prev) => ({ ...prev, visualizerMode: mode }));
  }, []);

  const setThemeId = useCallback((themeId: AppThemeId) => {
    setSettings((prev) => ({ ...prev, themeId }));
  }, []);

  const setWallpaperMode = useCallback((wallpaperMode: WallpaperMode) => {
    setSettings((prev) => ({ ...prev, wallpaperMode }));
  }, []);

  const setAlbumArtMode = useCallback((albumArtMode: AlbumArtMode) => {
    setSettings((prev) => ({ ...prev, albumArtMode }));
  }, []);

  const setInterfaceStyle = useCallback((interfaceStyle: InterfaceStyle) => {
    setSettings((prev) => ({ ...prev, interfaceStyle }));
  }, []);

  const setButtonStyle = useCallback((buttonStyle: ButtonStyle) => {
    setSettings((prev) => ({ ...prev, buttonStyle }));
  }, []);

  const setButtonPosition = useCallback((buttonPosition: ButtonPosition) => {
    setSettings((prev) => ({ ...prev, buttonPosition }));
  }, []);

  const setWidgetStyle = useCallback((widgetStyle: WidgetStyle) => {
    setSettings((prev) => ({
      ...prev,
      widgetStyle,
      widgetPosition: prev.widgetPosition === 'off' ? 'top' : prev.widgetPosition,
    }));
  }, []);

  const setWidgetPosition = useCallback((widgetPosition: WidgetPosition) => {
    setSettings((prev) => ({ ...prev, widgetPosition }));
  }, []);

  const updateCustomWidget = useCallback((patch: Partial<CustomWidgetConfig>) => {
    setSettings((prev) => ({
      ...prev,
      widgetStyle: 'custom',
      widgetPosition: prev.widgetPosition === 'off' ? 'top' : prev.widgetPosition,
      customWidget: {
        ...prev.customWidget,
        ...patch,
      },
    }));
  }, []);

  const applyAmpSoundMode = useCallback((mode: AmpSoundMode) => {
    const profile = AMP_SOUND_PROFILES.find((p) => p.id === mode);
    if (!profile) return;
    setSettings((prev) => ({
      ...prev,
      ampBoostMode: true,
      ampSoundMode: profile.id,
      ampDriveDb: profile.ampDriveDb,
      ampWarmth: profile.ampWarmth,
      loudnessBoost: profile.loudnessBoost,
      subBassBoost: profile.subBassBoost,
      bassGain: profile.bassGain,
      toneGain: profile.toneGain,
      soundEnhance: profile.soundEnhance,
      surroundWidth: profile.surroundWidth,
      hdQualityMode: profile.hdQualityMode,
    }));
  }, []);

  const setAmpDriveDb = useCallback((db: number) => {
    const clamped = Math.max(0, Math.min(12, db));
    setSettings((prev) => ({ ...prev, ampBoostMode: true, ampDriveDb: clamped }));
  }, []);

  const setAmpWarmth = useCallback((level: number) => {
    const clamped = Math.max(0, Math.min(100, level));
    setSettings((prev) => ({ ...prev, ampWarmth: clamped }));
  }, []);

  const toggleHdQualityMode = useCallback(() => {
    setSettings((prev) => ({ ...prev, hdQualityMode: !prev.hdQualityMode }));
  }, []);

  const resetAmpSystem = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      ampBoostMode: false,
      ampSoundMode: 'studio_hd',
      ampDriveDb: 5,
      ampWarmth: 20,
      hdQualityMode: true,
    }));
  }, []);

  const applyOutputProfile = useCallback((profileId: OutputProfileId) => {
    const profile = OUTPUT_DEVICE_PROFILES.find((p) => p.id === profileId);
    if (!profile) return;
    setSettings((prev) => ({
      ...prev,
      outputProfile: profile.id,
      bassGain: profile.bassGain,
      subBassBoost: profile.subBassBoost,
      toneGain: profile.toneGain,
      soundEnhance: profile.soundEnhance,
      loudnessBoost: profile.loudnessBoost,
      surroundWidth: profile.surroundWidth,
      ampBoostMode: profile.ampBoostMode,
      ampDriveDb: profile.ampDriveDb,
      hdQualityMode: profile.hdQualityMode,
    }));
    setOutputStatusMessage(`Sound tuned for ${profile.name}.`);
  }, []);

  const selectOutputDevice = useCallback(async (deviceId: string) => {
    const audio = ensureAudioGraph() as HTMLAudioElement & {
      setSinkId?: (id: string) => Promise<void>;
    };
    const ctx = audioCtxRef.current as (AudioContext & {
      setSinkId?: (id: string) => Promise<void>;
    }) | null;

    let routed = false;
    try {
      if (ctx && typeof ctx.setSinkId === 'function') {
        await ctx.setSinkId(deviceId === 'default' ? '' : deviceId);
        routed = true;
      } else if (typeof audio.setSinkId === 'function') {
        await audio.setSinkId(deviceId);
        routed = true;
      }
      setSettings((prev) => ({ ...prev, outputDeviceId: deviceId }));
      const matched = audioOutputDevices.find((d) => d.deviceId === deviceId);
      setOutputStatusMessage(
        routed
          ? `Playing sound through ${matched?.label || 'selected audio device'}.`
          : 'Device output selection is handled by your Android / Windows Media Output panel.'
      );
    } catch {
      setOutputStatusMessage(
        'Could not switch browser speaker directly. Use your Android / Windows Media Output bar or Choose System Output.'
      );
    }
  }, [audioOutputDevices, ensureAudioGraph]);

  const chooseSystemOutputDevice = useCallback(async () => {
    const mediaDevices = navigator.mediaDevices as MediaDevices & {
      selectAudioOutput?: (opts?: { deviceId?: string }) => Promise<MediaDeviceInfo>;
    };

    if (typeof mediaDevices?.selectAudioOutput === 'function') {
      try {
        const chosen = await mediaDevices.selectAudioOutput();
        await refreshOutputDevices();
        if (chosen?.deviceId) {
          await selectOutputDevice(chosen.deviceId);
        }
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'NotAllowedError') {
          setOutputStatusMessage('Device selection was cancelled.');
          return;
        }
      }
    }

    // Fallback: refresh list of connected Bluetooth, Wired, Laptop, or Windows outputs
    await refreshOutputDevices();
    setOutputStatusMessage(
      'Refreshed connected audio outputs. On Pixel 7 Pro / Android 17, tap the volume bar Media Output icon to switch Bluetooth, Car, or Line speakers.'
    );
  }, [refreshOutputDevices, selectOutputDevice]);

  const triggerChromecast = useCallback(async () => {
    const audio = ensureAudioGraph() as HTMLAudioElement & {
      remote?: { prompt: () => Promise<void>; state?: CastConnectionState };
    };

    if (audio.remote && typeof audio.remote.prompt === 'function') {
      try {
        setOutputStatusMessage('Opening Chromecast / Wireless device picker...');
        await audio.remote.prompt();
        if (audio.remote.state) setCastState(audio.remote.state);
        setOutputStatusMessage('Chromecast device connected.');
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.toLowerCase().includes('cancel') || (err instanceof Error && err.name === 'AbortError')) {
          setOutputStatusMessage('Chromecast picker closed.');
          return;
        }
      }
    }

    const PresentationReq = (window as unknown as {
      PresentationRequest?: new (urls: string[]) => { start: () => Promise<unknown> };
    }).PresentationRequest;
    if (PresentationReq) {
      try {
        const req = new PresentationReq([window.location.href]);
        await req.start();
        setCastState('connected');
        setOutputStatusMessage('Casting Raees Player to wireless display / Chromecast.');
        return;
      } catch {
        // Ignore user cancel or restricted frame
      }
    }

    setOutputStatusMessage(
      'Open Raees Player directly in Chrome (Android 17 / Windows / macOS) and tap Cast in Chrome to stream to Chromecast.'
    );
  }, [ensureAudioGraph]);

  const triggerAirPlay = useCallback(() => {
    const audio = ensureAudioGraph() as HTMLAudioElement & {
      webkitShowPlaybackTargetPicker?: () => void;
    };
    if (typeof audio.webkitShowPlaybackTargetPicker === 'function') {
      audio.webkitShowPlaybackTargetPicker();
      setOutputStatusMessage('Opened AirPlay speaker picker.');
    } else {
      setOutputStatusMessage(
        'AirPlay device picker appears natively in Safari on iPhone, iPad, or Mac. On Android/Windows, use Chromecast or Bluetooth Output.'
      );
    }
  }, [ensureAudioGraph]);

  const shareToExternalDevice = useCallback(async () => {
    const shareTitle = currentTrack ? `${currentTrack.title} — Raees Player` : 'Raees Player';
    const shareText = currentTrack
      ? `Listen to "${currentTrack.title}" on Raees Player`
      : 'Open Raees Player on your laptop, Android, or Windows device';
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url });
        setOutputStatusMessage('Sent Raees Player link to your selected device.');
        return;
      } catch {
        // Fall through to clipboard
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        setOutputStatusMessage('Player link copied — open it on your Laptop, Windows, or Android device to play.');
        return;
      } catch {
        // Ignore clipboard failure
      }
    }

    setOutputStatusMessage('Open this player URL in Chrome or Edge on your Laptop, Windows, or Android device.');
  }, [currentTrack]);

  const clearOutputStatus = useCallback(() => {
    setOutputStatusMessage(null);
  }, []);

  const appendToQueue = useCallback((trackIds: string[]) => {
    setQueueIds((prev) => {
      const next = [...prev];
      for (const id of trackIds) {
        if (!next.includes(id)) next.push(id);
      }
      return next;
    });
  }, []);

  const playNextInQueue = useCallback((trackId: string) => {
    setQueueIds((prev) => {
      const without = prev.filter((id) => id !== trackId);
      const curId = currentTrackIdRef.current;
      if (!curId) return [trackId, ...without];
      const idx = without.indexOf(curId);
      if (idx === -1) return [trackId, ...without];
      return [...without.slice(0, idx + 1), trackId, ...without.slice(idx + 1)];
    });
  }, []);

  const removeFromQueue = useCallback((trackId: string) => {
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
  }, []);

  return {
    currentTrack,
    currentTrackId,
    isPlaying,
    isLoadingTrack,
    currentTime,
    duration,
    audioError,
    queueIds,
    setQueueIds,
    settings,
    analyserNode: analyserRef.current,
    audioOutputDevices,
    castSupported,
    castState,
    airPlaySupported,
    outputStatusMessage,
    loadAndPlayTrack,
    playRemoteStream,
    togglePlayPause,
    seekTo,
    playNext,
    playPrevious,
    setVolume,
    toggleMute,
    setBalance,
    resetVolumeAndBalance,
    toggleShuffle,
    cycleRepeat,
    setPlaybackSpeed,
    toggleEqEnabled,
    setEqBandGain,
    applyEqPreset,
    toggleAmpBoostMode,
    nudgeAllEqBands,
    applyAmplifierEqShape,
    applyAmpSoundMode,
    setAmpDriveDb,
    setAmpWarmth,
    toggleHdQualityMode,
    resetAmpSystem,
    applyOutputProfile,
    refreshOutputDevices,
    chooseSystemOutputDevice,
    selectOutputDevice,
    triggerChromecast,
    triggerAirPlay,
    shareToExternalDevice,
    clearOutputStatus,
    setBassGain,
    setSubBassBoost,
    setToneGain,
    setSoundEnhance,
    applyTonePresetButton,
    resetBassAndTone,
    setLoudnessBoost,
    setSurroundWidth,
    applySoundEffectMode,
    resetSpatialAndEnhance,
    setVisualizerMode,
    setThemeId,
    setWallpaperMode,
    setAlbumArtMode,
    setInterfaceStyle,
    setButtonStyle,
    setButtonPosition,
    setWidgetStyle,
    setWidgetPosition,
    updateCustomWidget,
    appendToQueue,
    playNextInQueue,
    removeFromQueue,
  };
}
