import type { PersistedAudioSettings, Playlist, Track } from '../types/audio';
import { DEFAULT_AUDIO_SETTINGS, EQ_BANDS, EQ_PRESETS } from '../types/audio';

const DB_NAME = 'vespera_offline_vault';
const DB_VERSION = 1;

const STORE_TRACKS = 'tracks';
const STORE_BLOBS = 'audioBlobs';
const STORE_PLAYLISTS = 'playlists';
const STORE_SETTINGS = 'settings';

let dbPromise: Promise<IDBDatabase> | null = null;

function openVault(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
        db.createObjectStore(STORE_PLAYLISTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

export async function getAllTracks(): Promise<Track[]> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readonly');
    const req = tx.objectStore(STORE_TRACKS).getAll();
    req.onsuccess = () => resolve((req.result as Track[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function saveTrackWithBlob(track: Track, blob: Blob): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_TRACKS, STORE_BLOBS], 'readwrite');
    tx.objectStore(STORE_TRACKS).put(track);
    tx.objectStore(STORE_BLOBS).put({ id: track.id, blob });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function updateTrackMeta(track: Track): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_TRACKS, 'readwrite');
    tx.objectStore(STORE_TRACKS).put(track);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getTrackBlob(id: string): Promise<Blob | null> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readonly');
    const req = tx.objectStore(STORE_BLOBS).get(id);
    req.onsuccess = () => {
      const record = req.result as { id: string; blob: Blob } | undefined;
      resolve(record ? record.blob : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteTrackFromVault(id: string): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_TRACKS, STORE_BLOBS], 'readwrite');
    tx.objectStore(STORE_TRACKS).delete(id);
    tx.objectStore(STORE_BLOBS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPlaylists(): Promise<Playlist[]> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readonly');
    const req = tx.objectStore(STORE_PLAYLISTS).getAll();
    req.onsuccess = () => resolve((req.result as Playlist[]) || []);
    req.onerror = () => reject(req.error);
  });
}

export async function savePlaylist(playlist: Playlist): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
    tx.objectStore(STORE_PLAYLISTS).put(playlist);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePlaylist(id: string): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PLAYLISTS, 'readwrite');
    tx.objectStore(STORE_PLAYLISTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getSetting<T>(key: string): Promise<T | null> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readonly');
    const req = tx.objectStore(STORE_SETTINGS).get(key);
    req.onsuccess = () => {
      const row = req.result as { key: string; value: T } | undefined;
      resolve(row ? row.value : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveSetting<T>(key: string, value: T): Promise<void> {
  const db = await openVault();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SETTINGS, 'readwrite');
    tx.objectStore(STORE_SETTINGS).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadAudioSettings(): Promise<PersistedAudioSettings> {
  const saved = await getSetting<Partial<PersistedAudioSettings>>('audioSettings');
  if (!saved) return DEFAULT_AUDIO_SETTINGS;

  let resolvedGains = DEFAULT_AUDIO_SETTINGS.eqGains;
  if (Array.isArray(saved.eqGains)) {
    if (saved.eqGains.length === EQ_BANDS.length) {
      resolvedGains = saved.eqGains;
    } else if (saved.eqPresetId && saved.eqPresetId !== 'custom') {
      const preset = EQ_PRESETS.find((p) => p.id === saved.eqPresetId);
      if (preset) resolvedGains = [...preset.gains];
    } else if (saved.eqGains.length > 1) {
      // Smoothly interpolate legacy 10-band custom curve to 31 bands
      const src = saved.eqGains;
      resolvedGains = EQ_BANDS.map((_, i) => {
        const pos = (i / (EQ_BANDS.length - 1)) * (src.length - 1);
        const lo = Math.floor(pos);
        const hi = Math.min(src.length - 1, Math.ceil(pos));
        const t = pos - lo;
        const val = src[lo] * (1 - t) + src[hi] * t;
        return Math.round(val * 2) / 2;
      });
    }
  }

  let resolvedAlbumArtMode = saved.albumArtMode;
  if (!resolvedAlbumArtMode && typeof (saved as unknown as { showAlbumArt?: boolean })?.showAlbumArt === 'boolean') {
    resolvedAlbumArtMode = (saved as unknown as { showAlbumArt?: boolean }).showAlbumArt ? 'photo' : 'hidden';
  }

  return {
    ...DEFAULT_AUDIO_SETTINGS,
    ...saved,
    albumArtMode: resolvedAlbumArtMode || DEFAULT_AUDIO_SETTINGS.albumArtMode,
    eqGains: resolvedGains,
    customWidget: {
      ...DEFAULT_AUDIO_SETTINGS.customWidget,
      ...(saved.customWidget || {}),
    },
  };
}

export async function saveAudioSettings(settings: PersistedAudioSettings): Promise<void> {
  await saveSetting('audioSettings', settings);
}
