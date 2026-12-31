import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cast,
  Download,
  FolderDown,
  FolderOpen,
  Globe,
  HardDrive,
  Heart,
  HelpCircle,
  ListMusic,
  Menu,
  Minus,
  Music,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Settings,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Upload,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import {
  EQ_PRESETS,
  type LibraryView,
  type Playlist,
  type SortDirection,
  type SortKey,
  type Track,
} from './types/audio';
import {
  deletePlaylist,
  deleteTrackFromVault,
  getAllPlaylists,
  getAllTracks,
  getSetting,
  savePlaylist,
  saveSetting,
  saveTrackWithBlob,
  updateTrackMeta,
} from './utils/audioStorage';
import { parseAudioFileToTrack } from './utils/id3Parser';
import { generateBuiltInStudioTracks } from './utils/studioSampler';
import { formatDuration, formatFileSize, formatSampleRate } from './utils/formatters';
import { sortTracks } from './utils/sortTracks';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { CoverArt } from './components/CoverArt';
import { SpectrumVisualizer } from './components/SpectrumVisualizer';
import { WaveformScrubber } from './components/WaveformScrubber';
import { EqualizerDrawer } from './components/EqualizerDrawer';
import { MobilePlayerSheet } from './components/MobilePlayerSheet';
import { TrackTable } from './components/TrackTable';
import { PlaylistView } from './components/PlaylistView';
import { OnlineMusicTab, type OnlineTrackCandidate } from './components/OnlineMusicTab';
import { GoogleDriveTab } from './components/GoogleDriveTab';
import type { DriveAudioFile } from './utils/googleDriveApi';
import { SettingsPanel } from './components/SettingsPanel';
import {
  PlayerWidget,
  getAlignmentClasses,
  getInterfaceCardClasses,
  getPlayButtonClasses,
  getStepButtonClasses,
} from './components/PlayerWidget';
import { WallpaperBackdrop } from './components/WallpaperBackdrop';
import { DeviceOutputModal } from './components/DeviceOutputModal';
import {
  AddTracksToPlaylistModal,
  CreatePlaylistModal,
  ShortcutsModal,
} from './components/Modals';

const AUDIO_EXT_RE = /\.(mp3|wav|flac|ogg|m4a|aac|opus|webm|aiff)$/i;

export default function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<{ done: number; total: number } | null>(null);
  const [importBanner, setImportBanner] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<LibraryView>('tracks');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [drawerTab, setDrawerTab] = useState<'eq' | 'queue'>('eq');
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const [createPlaylistModalOpen, setCreatePlaylistModalOpen] = useState(false);
  const [pendingTrackForNewPlaylist, setPendingTrackForNewPlaylist] = useState<string | null>(null);
  const [addTracksModalOpen, setAddTracksModalOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [outputModalOpen, setOutputModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const playlistImportTargetRef = useRef<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dragCounterRef = useRef(0);

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const handleTrackPlayed = useCallback((trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const updated = { ...t, playCount: t.playCount + 1, lastPlayedAt: Date.now() };
        updateTrackMeta(updated).catch(() => {});
        return updated;
      })
    );
  }, []);

  const engine = useAudioEngine({
    tracks,
    onTrackPlayed: handleTrackPlayed,
  });

  // Initialize IndexedDB library and seed built-in offline studio tracks on first launch
  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        const [storedTracks, storedPlaylists, seeded, savedSort] = await Promise.all([
          getAllTracks(),
          getAllPlaylists(),
          getSetting<boolean>('studioSamplesSeeded'),
          getSetting<{ key: SortKey; direction: SortDirection }>('librarySortOrder'),
        ]);

        let initialTracks = storedTracks;
        let initialPlaylists = storedPlaylists;

        if (!seeded && storedTracks.length === 0) {
          const generated = await generateBuiltInStudioTracks();
          for (const item of generated) {
            await saveTrackWithBlob(item.track, item.blob);
          }
          await saveSetting('studioSamplesSeeded', true);
          initialTracks = generated.map((g) => g.track);

          if (storedPlaylists.length === 0) {
            const starterPlaylist: Playlist = {
              id: 'playlist-studio-sessions',
              name: 'Studio Sessions',
              description: 'Curated offline ambient & analog demo recordings.',
              trackIds: initialTracks.map((t) => t.id),
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            await savePlaylist(starterPlaylist);
            initialPlaylists = [starterPlaylist];
          }
        }

        if (!mounted) return;
        if (savedSort && savedSort.key && (savedSort.direction === 'asc' || savedSort.direction === 'desc')) {
          setSortKey(savedSort.key);
          setSortDirection(savedSort.direction);
        }
        setTracks(initialTracks);
        setPlaylists(initialPlaylists);
        if (initialTracks.length > 0) {
          const ids = initialTracks.map((t) => t.id);
          engine.setQueueIds(ids);
          // Pre-stage first track so timeline, Back, Play/Pause, Next, and Volume are immediately ready
          setTimeout(() => {
            if (mounted) {
              engine.loadAndPlayTrack(initialTracks[0].id, ids, false).catch(() => {});
            }
          }, 0);
        }
      } catch {
        // Vault error handled gracefully via empty state
      } finally {
        if (mounted) setIsInitializing(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingText =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isEditingText) {
        if (e.key === 'Escape') {
          target.blur();
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        engine.togglePlayPause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        engine.seekTo(engine.currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        engine.seekTo(engine.currentTime - 5);
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        engine.playNext(false);
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        engine.playPrevious();
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        engine.toggleMute();
      } else if (e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine]);

  // Auto-dismiss import banner
  useEffect(() => {
    if (!importBanner) return;
    const timer = setTimeout(() => setImportBanner(null), 4200);
    return () => clearTimeout(timer);
  }, [importBanner]);

  // Import local audio files into IndexedDB (+ optional playlist assignment)
  const importAudioFiles = useCallback(
    async (fileList: FileList | File[], targetPlaylistId?: string | null) => {
      const files = Array.from(fileList).filter(
        (f) => f.type.startsWith('audio/') || AUDIO_EXT_RE.test(f.name)
      );
      if (files.length === 0) {
        setImportBanner('No supported audio files found (MP3, FLAC, WAV, OGG, M4A, AAC).');
        return;
      }

      setIsImporting(true);
      setImportProgress({ done: 0, total: files.length });

      let decodeCtx: AudioContext | undefined;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        decodeCtx = new AudioCtx();
      } catch {
        decodeCtx = undefined;
      }

      const newlyAddedTracks: Track[] = [];
      for (let i = 0; i < files.length; i++) {
        try {
          const parsed = await parseAudioFileToTrack(files[i], decodeCtx);
          await saveTrackWithBlob(parsed, files[i]);
          newlyAddedTracks.push(parsed);
        } catch {
          // Skip unreadable file while continuing batch
        }
        setImportProgress({ done: i + 1, total: files.length });
      }

      if (decodeCtx) {
        decodeCtx.close().catch(() => {});
      }

      if (newlyAddedTracks.length > 0) {
        setTracks((prev) => [...newlyAddedTracks, ...prev]);

        if (targetPlaylistId) {
          const addedIds = newlyAddedTracks.map((t) => t.id);
          setPlaylists((prev) =>
            prev.map((pl) => {
              if (pl.id !== targetPlaylistId) return pl;
              const updated: Playlist = {
                ...pl,
                trackIds: [...pl.trackIds, ...addedIds],
                updatedAt: Date.now(),
              };
              savePlaylist(updated).catch(() => {});
              return updated;
            })
          );
          setImportBanner(
            `Imported ${newlyAddedTracks.length} audio ${
              newlyAddedTracks.length === 1 ? 'file' : 'files'
            } to playlist.`
          );
        } else {
          setImportBanner(
            `Saved ${newlyAddedTracks.length} audio ${
              newlyAddedTracks.length === 1 ? 'file' : 'files'
            } to offline vault.`
          );
        }
      }

      setIsImporting(false);
      setImportProgress(null);
    },
    []
  );

  // Drag & Drop handlers on window
  const handleWindowDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDraggingFiles(true);
  };

  const handleWindowDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDraggingFiles(false);
    }
  };

  const handleWindowDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
  };

  const handleWindowDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    dragCounterRef.current = 0;
    setIsDraggingFiles(false);
    const targetPl = activeView === 'playlist' ? activePlaylistId : null;
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      importAudioFiles(e.dataTransfer.files, targetPl);
    }
  };

  const triggerFilePicker = (playlistId: string | null = null) => {
    playlistImportTargetRef.current = playlistId;
    fileInputRef.current?.click();
  };

  const handleRestoreSamples = async () => {
    setIsImporting(true);
    try {
      const generated = await generateBuiltInStudioTracks();
      const existingIds = new Set(tracks.map((t) => t.id));
      const added: Track[] = [];
      for (const item of generated) {
        if (!existingIds.has(item.track.id)) {
          await saveTrackWithBlob(item.track, item.blob);
          added.push(item.track);
        }
      }
      if (added.length > 0) {
        setTracks((prev) => [...prev, ...added]);
        setImportBanner(`Restored ${added.length} studio demo tracks.`);
      } else {
        setImportBanner('All studio demo tracks are already in your library.');
      }
    } finally {
      setIsImporting(false);
    }
  };

  const handleToggleFavorite = (trackId: string) => {
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== trackId) return t;
        const updated = { ...t, favorite: !t.favorite };
        updateTrackMeta(updated).catch(() => {});
        return updated;
      })
    );
  };

  const handleDeleteTrack = async (trackId: string) => {
    await deleteTrackFromVault(trackId);
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (!pl.trackIds.includes(trackId)) return pl;
        const updated = {
          ...pl,
          trackIds: pl.trackIds.filter((id) => id !== trackId),
          updatedAt: Date.now(),
        };
        savePlaylist(updated).catch(() => {});
        return updated;
      })
    );
  };

  // Playlist CRUD
  const handleCreatePlaylist = (name: string, description: string) => {
    const newPlaylist: Playlist = {
      id: `pl-${crypto.randomUUID()}`,
      name,
      description,
      trackIds: pendingTrackForNewPlaylist ? [pendingTrackForNewPlaylist] : [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    savePlaylist(newPlaylist).catch(() => {});
    setPlaylists((prev) => [...prev, newPlaylist]);
    setPendingTrackForNewPlaylist(null);
    setActivePlaylistId(newPlaylist.id);
    setActiveView('playlist');
  };

  const handleAddTracksToPlaylist = (playlistId: string, trackIds: string[]) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const updated: Playlist = {
          ...pl,
          trackIds: [...pl.trackIds, ...trackIds],
          updatedAt: Date.now(),
        };
        savePlaylist(updated).catch(() => {});
        return updated;
      })
    );
  };

  const handleReorderPlaylistTracks = (
    playlistId: string,
    fromIndex: number,
    toIndex: number
  ) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= pl.trackIds.length ||
          toIndex >= pl.trackIds.length
        ) {
          return pl;
        }
        const nextIds = [...pl.trackIds];
        const [moved] = nextIds.splice(fromIndex, 1);
        nextIds.splice(toIndex, 0, moved);
        const updated: Playlist = {
          ...pl,
          trackIds: nextIds,
          updatedAt: Date.now(),
        };
        savePlaylist(updated).catch(() => {});
        return updated;
      })
    );
  };

  const handleRemoveTrackFromPlaylist = (playlistId: string, trackIndex: number) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const nextIds = pl.trackIds.filter((_, idx) => idx !== trackIndex);
        const updated: Playlist = {
          ...pl,
          trackIds: nextIds,
          updatedAt: Date.now(),
        };
        savePlaylist(updated).catch(() => {});
        return updated;
      })
    );
  };

  const handleUpdatePlaylistMeta = (
    playlistId: string,
    name: string,
    description: string
  ) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const updated: Playlist = {
          ...pl,
          name,
          description,
          updatedAt: Date.now(),
        };
        savePlaylist(updated).catch(() => {});
        return updated;
      })
    );
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    await deletePlaylist(playlistId);
    setPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
    if (activePlaylistId === playlistId) {
      setActivePlaylistId(null);
      setActiveView('tracks');
    }
  };

  const handleShufflePlayPlaylist = (trackIds: string[]) => {
    if (trackIds.length === 0) return;
    const shuffled = [...trackIds].sort(() => Math.random() - 0.5);
    engine.loadAndPlayTrack(shuffled[0], shuffled, true);
  };

  const handleSortChange = (key: SortKey) => {
    let nextDirection: SortDirection = sortDirection;
    if (sortKey === key && key !== 'default') {
      nextDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else if (sortKey !== key) {
      nextDirection =
        key === 'addedAt' || key === 'modifiedAt' || key === 'playCount' || key === 'year'
          ? 'desc'
          : 'asc';
    }
    setSortKey(key);
    setSortDirection(nextDirection);
    saveSetting('librarySortOrder', { key, direction: nextDirection }).catch(() => {});
  };

  const handleSortDirectionChange = (direction: SortDirection) => {
    setSortDirection(direction);
    saveSetting('librarySortOrder', { key: sortKey, direction }).catch(() => {});
  };

  const handleDownloadOnlineMp3 = useCallback(async (candidate: OnlineTrackCandidate) => {
    const response = await fetch(candidate.mp3Url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} while downloading audio.`);
    }
    const blob = await response.blob();
    const ext = candidate.mp3Url.toLowerCase().includes('.wav')
      ? 'wav'
      : candidate.mp3Url.toLowerCase().includes('.ogg')
      ? 'ogg'
      : 'mp3';
    const file = new File([blob], `${candidate.title}.${ext}`, {
      type: blob.type || 'audio/mpeg',
    });

    const parsed = await parseAudioFileToTrack(file);
    const savedTrack: Track = {
      ...parsed,
      title: parsed.title || candidate.title,
      artist:
        parsed.artist && parsed.artist !== 'Unknown Artist'
          ? parsed.artist
          : candidate.artist,
      album:
        parsed.album && parsed.album !== 'Local Library'
          ? parsed.album
          : 'Offline Downloaded',
      coverUrl: parsed.coverUrl || candidate.coverUrl,
      duration: parsed.duration || candidate.duration,
      source: 'downloaded',
      sourceUrl: candidate.mp3Url,
    };

    await saveTrackWithBlob(savedTrack, blob);
    setTracks((prev) => [savedTrack, ...prev]);
    setImportBanner(`Downloaded "${savedTrack.title}" to Offline Downloaded.`);
  }, []);

  const handleImportDriveAudio = useCallback(
    async (driveFile: DriveAudioFile, blob: Blob, playNow: boolean) => {
      const sourceUrl = `gdrive://${driveFile.id}`;
      const existing = tracks.find((t) => t.sourceUrl === sourceUrl);
      if (existing) {
        if (playNow) {
          engine.loadAndPlayTrack(existing.id, [existing.id, ...tracks.map((t) => t.id)], true);
        } else {
          setImportBanner(`"${existing.title}" is already saved in Offline Downloaded.`);
        }
        return;
      }

      const file = new File([blob], driveFile.name, {
        type: driveFile.mimeType || blob.type || 'audio/mpeg',
      });
      const parsed = await parseAudioFileToTrack(file);
      const savedTrack: Track = {
        ...parsed,
        title: parsed.title || driveFile.name.replace(/\.[^/.]+$/, ''),
        album:
          parsed.album && parsed.album !== 'Local Library'
            ? parsed.album
            : 'Google Drive',
        source: 'downloaded',
        sourceUrl,
      };
      await saveTrackWithBlob(savedTrack, blob);
      setTracks((prev) => [savedTrack, ...prev]);
      setImportBanner(`Saved "${savedTrack.title}" from Google Drive to Offline Downloaded.`);
      if (playNow) {
        setPendingDrivePlayId(savedTrack.id);
      }
    },
    [engine, tracks]
  );

  const [pendingDrivePlayId, setPendingDrivePlayId] = useState<string | null>(null);
  useEffect(() => {
    if (!pendingDrivePlayId) return;
    if (!tracks.some((t) => t.id === pendingDrivePlayId)) return;
    engine.loadAndPlayTrack(
      pendingDrivePlayId,
      [pendingDrivePlayId, ...tracks.map((t) => t.id)],
      true
    );
    setPendingDrivePlayId(null);
  }, [pendingDrivePlayId, tracks, engine]);

  const handleBuildBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        app: 'Raees Player',
        exportedAt: new Date().toISOString(),
        playlists,
        favorites: tracks.filter((t) => t.favorite).map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist,
          album: t.album,
        })),
        tracks: tracks.map((t) => ({
          id: t.id,
          title: t.title,
          artist: t.artist,
          album: t.album,
          genre: t.genre,
          year: t.year,
          source: t.source,
          sourceUrl: t.sourceUrl,
        })),
      },
      null,
      2
    );
  }, [playlists, tracks]);

  const filteredAndSortedTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = tracks;
    if (activeView === 'favorites') {
      list = list.filter((t) => t.favorite);
    } else if (activeView === 'downloads') {
      list = list.filter((t) => t.source === 'downloaded');
    }
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q) ||
          t.genre.toLowerCase().includes(q) ||
          (t.composer || '').toLowerCase().includes(q) ||
          (t.albumArtist || '').toLowerCase().includes(q)
      );
    }

    return sortTracks(list, sortKey, sortDirection);
  }, [tracks, activeView, searchQuery, sortKey, sortDirection]);

  const activePlaylist = playlists.find((p) => p.id === activePlaylistId) || null;
  const favoriteCount = tracks.filter((t) => t.favorite).length;
  const downloadedTracks = useMemo(
    () => tracks.filter((t) => t.source === 'downloaded'),
    [tracks]
  );
  const downloadedSourceUrls = useMemo(
    () =>
      new Set(
        downloadedTracks.map((t) => t.sourceUrl).filter((u): u is string => Boolean(u))
      ),
    [downloadedTracks]
  );
  const totalBytes = tracks.reduce((acc, t) => acc + (t.fileSize || 0), 0);

  const trackLookup = useMemo(() => new Map(tracks.map((t) => [t.id, t])), [tracks]);
  const queueTracks = useMemo(
    () =>
      engine.queueIds
        .map((id) => trackLookup.get(id))
        .filter((t): t is Track => Boolean(t)),
    [engine.queueIds, trackLookup]
  );

  const activeEqPresetName =
    EQ_PRESETS.find((p) => p.id === engine.settings.eqPresetId)?.name || 'Custom';

  const viewBreadcrumb = useMemo(() => {
    if (activeView === 'tracks') return 'All Songs';
    if (activeView === 'favorites') return 'Favorite';
    if (activeView === 'online') return 'Online Music';
    if (activeView === 'downloads') return 'Offline Downloaded';
    if (activeView === 'drive') return 'Google Drive';
    if (activeView === 'settings') return 'Settings';
    if (activeView === 'playlist' && activePlaylist)
      return `Playlist / ${activePlaylist.name}`;
    return 'All Songs';
  }, [activeView, activePlaylist]);

  const pendingTrackObj = pendingTrackForNewPlaylist
    ? tracks.find((t) => t.id === pendingTrackForNewPlaylist)
    : undefined;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[var(--rp-header)] border-r border-[var(--rp-border)] select-none">
      {/* Brand Zone */}
      <div className="px-5 py-4 border-b border-[var(--rp-border)] flex items-center justify-between">
        <span className="font-display text-lg font-bold tracking-tight text-[var(--rp-text)] whitespace-nowrap">
          Raees Player
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1 text-[var(--rp-muted)] hover:text-[var(--rp-text)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-6">
        {/* 2 Primary Folders: All Songs & Favorite */}
        <div className="flex flex-col gap-1">
          <div className="px-2.5 pb-1 text-xs font-medium text-[var(--rp-muted)]">
            Folders
          </div>

          {(
            [
              { id: 'tracks', label: 'All Songs', icon: Music, count: tracks.length },
              { id: 'favorites', label: 'Favorite', icon: Heart, count: favoriteCount },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                    : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-[var(--rp-accent)]' : ''}`} />
                  {item.label}
                </span>
                <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)]">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Online & Offline Downloads */}
        <div className="flex flex-col gap-1">
          <div className="px-2.5 pb-1 text-xs font-medium text-[var(--rp-muted)]">
            Online &amp; Downloads
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveView('online');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              activeView === 'online'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Globe className={`w-4 h-4 ${activeView === 'online' ? 'text-[var(--rp-accent)]' : ''}`} />
              Online Music
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('downloads');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              activeView === 'downloads'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <FolderDown
                className={`w-4 h-4 ${activeView === 'downloads' ? 'text-[var(--rp-accent)]' : ''}`}
              />
              Offline Downloaded
            </span>
            <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)]">
              {downloadedTracks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveView('drive');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              activeView === 'drive'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <HardDrive
                className={`w-4 h-4 ${activeView === 'drive' ? 'text-[var(--rp-accent)]' : ''}`}
              />
              Google Drive
            </span>
          </button>
        </div>

        {/* Playlists Section */}
        <div className="flex flex-col gap-1">
          <div className="px-2.5 pb-1 flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--rp-muted)]">Playlists</span>
            <button
              type="button"
              onClick={() => {
                setPendingTrackForNewPlaylist(null);
                setCreatePlaylistModalOpen(true);
              }}
              aria-label="Create playlist"
              title="Create new playlist"
              className="p-1 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {playlists.length === 0 ? (
            <button
              type="button"
              onClick={() => {
                setPendingTrackForNewPlaylist(null);
                setCreatePlaylistModalOpen(true);
              }}
              className="mx-1 px-2.5 py-2 rounded-xl border border-dashed border-[var(--rp-border)] text-xs text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:border-[var(--rp-accent)] text-left transition-colors"
            >
              + Create playlist
            </button>
          ) : (
            playlists.map((pl) => {
              const active = activeView === 'playlist' && activePlaylistId === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    setActivePlaylistId(pl.id);
                    setActiveView('playlist');
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                      : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <ListMusic
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--rp-accent)]' : ''}`}
                    />
                    <span className="truncate">{pl.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)] shrink-0">
                    {pl.trackIds.length}
                  </span>
                </button>
              );
            })
          )}
        </div>

        {/* Settings */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setActiveView('settings');
              setMobileNavOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
              activeView === 'settings'
                ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface)]'
            }`}
          >
            <Settings
              className={`w-4 h-4 ${activeView === 'settings' ? 'text-[var(--rp-accent)]' : ''}`}
            />
            Settings &amp; Themes
          </button>
        </div>
      </div>

      {/* Device Picker & Offline Vault Summary */}
      <div className="p-3.5 border-t border-[var(--rp-border)] flex flex-col gap-2.5 bg-[var(--rp-bg)]">
        <div className="flex items-center justify-between text-[11px] text-[var(--rp-muted)]">
          <span>Device Library</span>
          <span className="font-mono tabular-nums">
            {tracks.length} files · {formatFileSize(totalBytes)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => triggerFilePicker(null)}
          className="w-full min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Upload className="w-3.5 h-3.5" />
          Select from Device
        </button>

        <button
          type="button"
          onClick={() => folderInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[11px] font-medium text-[var(--rp-text)] hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Select Folder
        </button>

        {isInstallable && (
          <button
            type="button"
            onClick={install}
            className="w-full flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-[var(--rp-surface-2)] border border-[var(--rp-accent)]/40 text-[11px] font-medium text-[var(--rp-accent)] hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Install App on Device
          </button>
        )}

        {!isOnline && (
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--rp-accent)] pt-0.5">
            <WifiOff className="w-3.5 h-3.5 shrink-0" />
            <span>Offline — Playing from device</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      onDragEnter={handleWindowDragEnter}
      onDragLeave={handleWindowDragLeave}
      onDragOver={handleWindowDragOver}
      onDrop={handleWindowDrop}
      className="h-[100dvh] w-screen overflow-hidden bg-[var(--rp-bg)] text-[var(--rp-text)] flex flex-col transition-colors duration-200"
    >
      {/* Hidden File Pickers */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            importAudioFiles(e.target.files, playlistImportTargetRef.current);
          }
          playlistImportTargetRef.current = null;
          e.target.value = '';
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        accept="audio/*,.mp3,.flac,.wav,.ogg,.m4a,.aac,.opus"
        webkitdirectory=""
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            importAudioFiles(e.target.files, null);
          }
          e.target.value = '';
        }}
      />

      {/* Main Workspace Split */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-60 shrink-0 h-full">{sidebarContent}</div>

        {/* Mobile Drawer Sidebar */}
        {mobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="w-64 h-full">{sidebarContent}</div>
            <button
              type="button"
              aria-label="Close menu backdrop"
              onClick={() => setMobileNavOpen(false)}
              className="flex-1 bg-black/60"
            />
          </div>
        )}

        {/* Center Viewport */}
        <div className="relative flex-1 min-w-0 flex flex-col h-full overflow-hidden">
          <WallpaperBackdrop mode={engine.settings.wallpaperMode} />

          {/* Desktop Top Workspace Header with 4 Primary Tabs */}
          <header className="relative z-10 hidden lg:flex h-14 shrink-0 px-6 border-b border-[var(--rp-border)] bg-[var(--rp-header)] items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)]">
              {(
                [
                  { id: 'tracks', label: 'All Songs' },
                  { id: 'favorites', label: 'Favorite' },
                  { id: 'online', label: 'Online Music' },
                  { id: 'downloads', label: 'Offline Downloaded' },
                  { id: 'drive', label: 'Google Drive' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveView(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    activeView === tab.id
                      ? 'bg-[var(--rp-surface-2)] text-[var(--rp-text)]'
                      : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-[var(--rp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search songs..."
                  className="w-full bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-xl pl-8 pr-7 py-1.5 text-xs text-[var(--rp-text)] placeholder:text-[var(--rp-muted)] focus:outline-none focus:border-[var(--rp-accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--rp-muted)] hover:text-[var(--rp-text)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  triggerFilePicker(activeView === 'playlist' ? activePlaylistId : null)
                }
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-full bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                Select from Device
              </button>

              {isInstallable && (
                <button
                  type="button"
                  onClick={install}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install
                </button>
              )}

              <button
                type="button"
                onClick={() => setActiveView(activeView === 'settings' ? 'tracks' : 'settings')}
                aria-label="Open Settings"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                  activeView === 'settings'
                    ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] border-[var(--rp-accent)]/50'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]/40'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setOutputModalOpen(true)}
                aria-label="Bluetooth, Headphones, Car & Cast Output"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                  engine.castState === 'connected' || engine.settings.outputProfile !== 'auto'
                    ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] border-[var(--rp-accent)]/50'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]/40'
                }`}
              >
                <Cast className="w-3.5 h-3.5" />
                <span>Cast / BT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (drawerOpen && drawerTab === 'eq') {
                    setDrawerOpen(false);
                  } else {
                    setDrawerTab('eq');
                    setDrawerOpen(true);
                  }
                }}
                aria-label="Toggle Equalizer panel"
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                  drawerOpen && drawerTab === 'eq'
                    ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] border-[var(--rp-accent)]/50'
                    : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)] hover:border-[var(--rp-accent)]/40'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Equalizer</span>
              </button>

              <button
                type="button"
                onClick={() => setShortcutsOpen(true)}
                aria-label="Keyboard shortcuts"
                title="Keyboard shortcuts (?)"
                className="p-1.5 rounded-full text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)] transition-colors"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Status / Error Notifications */}
          {(importBanner || isImporting || engine.audioError) && (
            <div className="relative z-10 px-4 md:px-6 py-2 bg-[var(--rp-surface)] border-b border-[var(--rp-border)] flex items-center justify-between gap-4 text-xs">
              <span className={engine.audioError ? 'text-[#ef4444]' : 'text-[var(--rp-accent)]'}>
                {isImporting && importProgress
                  ? `Importing audio files (${importProgress.done} / ${importProgress.total})...`
                  : engine.audioError || importBanner}
              </span>
              {!isImporting && (
                <button
                  type="button"
                  onClick={() => setImportBanner(null)}
                  className="text-[var(--rp-muted)] hover:text-[var(--rp-text)]"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {/* Main Scrollable Content */}
          <main className="relative z-10 flex-1 overflow-y-auto px-4 md:px-6 pt-3 pb-40 lg:py-6 flex flex-col gap-4 lg:gap-6">
            {/* Simple iOS-Style Mobile Top Bar */}
            <div className="flex lg:hidden items-center justify-between gap-2 pt-safe pb-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open navigation menu"
                  className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-full text-[var(--rp-accent)] active:bg-[var(--rp-surface-2)] shrink-0"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--rp-text)] truncate">
                  {activeView === 'tracks' ? 'Raees Player' : viewBreadcrumb}
                </h1>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    triggerFilePicker(activeView === 'playlist' ? activePlaylistId : null)
                  }
                  className="min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] active:scale-95 transition-transform whitespace-nowrap shrink-0"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Select
                </button>
                <button
                  type="button"
                  onClick={() => setOutputModalOpen(true)}
                  aria-label="Bluetooth, Car & Cast Output"
                  className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full border transition-colors ${
                    engine.castState === 'connected' || engine.settings.outputProfile !== 'auto'
                      ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] border-[var(--rp-accent)]/50'
                      : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  <Cast className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView(activeView === 'settings' ? 'tracks' : 'settings')}
                  aria-label="Settings"
                  className={`min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full border transition-colors ${
                    activeView === 'settings'
                      ? 'bg-[var(--rp-surface-2)] text-[var(--rp-accent)] border-[var(--rp-accent)]/50'
                      : 'bg-[var(--rp-surface)] text-[var(--rp-text)] border-[var(--rp-border)]'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Music Player Widget (Top Position — zero album wallpaper, controls + time + volume + song name only) */}
            {engine.settings.widgetPosition === 'top' && activeView !== 'settings' && (
              <PlayerWidget
                track={engine.currentTrack}
                isPlaying={engine.isPlaying}
                currentTime={engine.currentTime}
                duration={engine.duration}
                volume={engine.settings.volume}
                muted={engine.settings.muted}
                widgetStyle={engine.settings.widgetStyle}
                customConfig={engine.settings.customWidget}
                buttonStyle={engine.settings.buttonStyle}
                buttonPosition={engine.settings.buttonPosition}
                onTogglePlayPause={engine.togglePlayPause}
                onNext={() => engine.playNext(false)}
                onPrevious={engine.playPrevious}
                onSeek={engine.seekTo}
                onVolumeChange={engine.setVolume}
                onToggleMute={engine.toggleMute}
              />
            )}

            {/* Clean iOS-Style Active Now Playing Card */}
            {engine.currentTrack && (
              <section
                className={`grid grid-cols-1 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-stretch gap-5 ${
                  engine.settings.interfaceStyle === 'compact_pro'
                    ? 'p-3.5'
                    : 'p-4 md:p-5'
                } ${getInterfaceCardClasses(engine.settings.interfaceStyle)}`}
              >
                <div className="flex flex-col gap-3.5 min-w-0">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {engine.settings.albumArtMode !== 'hidden' && (
                      <button
                        type="button"
                        onClick={() => setMobileSheetOpen(true)}
                        className="lg:pointer-events-none shrink-0 text-left"
                        aria-label="Open full screen player"
                      >
                        <CoverArt
                          src={engine.currentTrack.coverUrl}
                          alt={engine.currentTrack.title}
                          size="lg"
                          className="rounded-xl shadow-lg"
                          albumArtMode={engine.settings.albumArtMode}
                        />
                      </button>
                    )}
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <div className="hidden lg:flex items-center gap-2 text-xs text-[var(--rp-muted)]">
                        <span>{engine.isPlaying ? 'Now Playing' : 'Ready'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{engine.currentTrack.format}</span>
                        {engine.currentTrack.sampleRate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">
                              {formatSampleRate(engine.currentTrack.sampleRate)}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setMobileSheetOpen(true)}
                        className="lg:pointer-events-none text-left min-w-0"
                      >
                        <h2 className="text-base md:text-xl font-display font-bold text-[var(--rp-text)] truncate">
                          {engine.currentTrack.title}
                        </h2>
                        <p className="text-xs md:text-sm text-[var(--rp-muted)] truncate">
                          {engine.currentTrack.artist}
                          <span className="hidden sm:inline"> · {engine.currentTrack.album}</span>
                        </p>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleFavorite(engine.currentTrack!.id)}
                      aria-label="Toggle favorite"
                      className={`lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shrink-0 ${
                        engine.currentTrack.favorite
                          ? 'text-[var(--rp-accent)]'
                          : 'text-[var(--rp-muted)]'
                      }`}
                    >
                      <Heart
                        className={`w-5 h-5 ${
                          engine.currentTrack.favorite ? 'fill-current' : ''
                        }`}
                      />
                    </button>
                  </div>

                  {/* Direct Simple iOS Mobile Song Timeline, Transport & Volume Line */}
                  <div className="flex lg:hidden flex-col gap-3 pt-1">
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)] w-9 shrink-0">
                        {formatDuration(engine.currentTime)}
                      </span>
                      <div className="relative h-6 flex-1 flex items-center">
                        <div className="w-full h-1.5 rounded-full bg-[var(--rp-track)] overflow-hidden pointer-events-none">
                          <div
                            style={{
                              width: `${
                                engine.duration > 0
                                  ? Math.min(100, (engine.currentTime / engine.duration) * 100)
                                  : 0
                              }%`,
                            }}
                            className="h-full bg-[var(--rp-accent)] rounded-full"
                          />
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={engine.duration || 1}
                          step={0.1}
                          value={Math.min(engine.currentTime, engine.duration || 1)}
                          aria-label="Song playing timeline"
                          onChange={(e) => engine.seekTo(parseFloat(e.target.value))}
                          className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
                        />
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-[var(--rp-muted)] w-9 text-right shrink-0">
                        {formatDuration(engine.duration)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div
                        className={`flex items-center gap-1 ${getAlignmentClasses(
                          engine.settings.buttonPosition
                        )} ${engine.settings.buttonPosition === 'split' ? 'flex-1 min-w-[170px]' : ''}`}
                      >
                        <button
                          type="button"
                          onClick={engine.playPrevious}
                          aria-label="Back song"
                          className={`${getStepButtonClasses(
                            engine.settings.buttonStyle
                          )} flex items-center justify-center active:scale-90 transition-transform`}
                        >
                          <SkipBack className="w-5 h-5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={engine.togglePlayPause}
                          aria-label={engine.isPlaying ? 'Pause' : 'Play'}
                          className={`${getPlayButtonClasses(
                            engine.settings.buttonStyle,
                            'md'
                          )} flex items-center justify-center active:scale-95 transition-transform`}
                        >
                          {engine.isPlaying ? (
                            <Pause className="w-5 h-5 fill-current" />
                          ) : (
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => engine.playNext(false)}
                          aria-label="Next song"
                          className={`${getStepButtonClasses(
                            engine.settings.buttonStyle
                          )} flex items-center justify-center active:scale-90 transition-transform`}
                        >
                          <SkipForward className="w-5 h-5 fill-current" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1 flex-1 min-w-[140px] max-w-[195px]">
                        <button
                          type="button"
                          onClick={engine.toggleMute}
                          aria-label={engine.settings.muted ? 'Unmute' : 'Mute'}
                          className="min-w-[32px] min-h-[36px] flex items-center justify-center text-[var(--rp-muted)]"
                        >
                          {engine.settings.muted || engine.settings.volume === 0 ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => engine.setVolume(engine.settings.volume - 0.1)}
                          aria-label="Volume down"
                          className="min-w-[28px] min-h-[36px] flex items-center justify-center text-[var(--rp-muted)] active:scale-95"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <div className="relative h-6 flex-1 flex items-center">
                          <div className="w-full h-1.5 rounded-full bg-[var(--rp-track)] overflow-hidden pointer-events-none">
                            <div
                              style={{
                                width: `${Math.round(
                                  (engine.settings.muted ? 0 : engine.settings.volume) * 100
                                )}%`,
                              }}
                              className="h-full bg-[var(--rp-accent)] rounded-full"
                            />
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.01}
                            value={engine.settings.muted ? 0 : engine.settings.volume}
                            aria-label="Volume line"
                            onChange={(e) => engine.setVolume(parseFloat(e.target.value))}
                            className="absolute inset-0 w-full opacity-0 cursor-pointer touch-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => engine.setVolume(engine.settings.volume + 0.1)}
                          aria-label="Volume up"
                          className="min-w-[28px] min-h-[36px] flex items-center justify-center text-[var(--rp-muted)] active:scale-95"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hidden lg:flex items-center">
                  <SpectrumVisualizer
                    analyser={engine.analyserNode}
                    isPlaying={engine.isPlaying}
                    mode={engine.settings.visualizerMode}
                    onModeChange={engine.setVisualizerMode}
                  />
                </div>
              </section>
            )}

            {/* Mobile Search Input */}
            <div className="sm:hidden relative">
              <Search className="w-4 h-4 text-[var(--rp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search songs, artists..."
                className="w-full bg-[var(--rp-surface)] border border-[var(--rp-border)] rounded-xl pl-9 pr-8 py-2.5 text-sm text-[var(--rp-text)] placeholder:text-[var(--rp-muted)] focus:outline-none focus:border-[var(--rp-accent)]"
              />
            </div>

            {/* Active Library View */}
            {isInitializing ? (
              <div className="py-16 flex flex-col gap-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-11 w-full rounded bg-[var(--rp-surface)] animate-pulse"
                  />
                ))}
              </div>
            ) : activeView === 'settings' ? (
              <SettingsPanel
                settings={engine.settings}
                trackCount={tracks.length}
                downloadedCount={downloadedTracks.length}
                previewTrack={engine.currentTrack}
                isPlaying={engine.isPlaying}
                currentTime={engine.currentTime}
                duration={engine.duration}
                audioOutputDevices={engine.audioOutputDevices}
                castState={engine.castState}
                castSupported={engine.castSupported}
                airPlaySupported={engine.airPlaySupported}
                outputStatusMessage={engine.outputStatusMessage}
                onTogglePlayPause={engine.togglePlayPause}
                onNext={() => engine.playNext(false)}
                onPrevious={engine.playPrevious}
                onSeek={engine.seekTo}
                onToggleMute={engine.toggleMute}
                onSelectFromDevice={() => triggerFilePicker(null)}
                onSelectFolderFromDevice={() => folderInputRef.current?.click()}
                isInstallable={isInstallable}
                isInstalled={isInstalled}
                isIOS={isIOS}
                onInstallApp={install}
                onThemeChange={engine.setThemeId}
                onWallpaperChange={engine.setWallpaperMode}
                onAlbumArtModeChange={engine.setAlbumArtMode}
                onInterfaceStyleChange={engine.setInterfaceStyle}
                onButtonStyleChange={engine.setButtonStyle}
                onButtonPositionChange={engine.setButtonPosition}
                onWidgetStyleChange={engine.setWidgetStyle}
                onWidgetPositionChange={engine.setWidgetPosition}
                onUpdateCustomWidget={engine.updateCustomWidget}
                onToggleEq={engine.toggleEqEnabled}
                onSelectPreset={engine.applyEqPreset}
                onBandChange={engine.setEqBandGain}
                onToggleAmpBoost={engine.toggleAmpBoostMode}
                onNudgeAllEqBands={engine.nudgeAllEqBands}
                onSelectAmpShape={engine.applyAmplifierEqShape}
                onSelectAmpSoundMode={engine.applyAmpSoundMode}
                onAmpDriveChange={engine.setAmpDriveDb}
                onAmpWarmthChange={engine.setAmpWarmth}
                onToggleHdQuality={engine.toggleHdQualityMode}
                onResetAmpSystem={engine.resetAmpSystem}
                onSelectOutputProfile={engine.applyOutputProfile}
                onRefreshOutputDevices={engine.refreshOutputDevices}
                onChooseSystemOutput={engine.chooseSystemOutputDevice}
                onSelectOutputDevice={engine.selectOutputDevice}
                onCastChromecast={engine.triggerChromecast}
                onAirPlay={engine.triggerAirPlay}
                onShareDevice={engine.shareToExternalDevice}
                onClearOutputStatus={engine.clearOutputStatus}
                onBassChange={engine.setBassGain}
                onSubBassChange={engine.setSubBassBoost}
                onToneChange={engine.setToneGain}
                onSoundEnhanceChange={engine.setSoundEnhance}
                onSelectTonePreset={engine.applyTonePresetButton}
                onResetBassAndTone={engine.resetBassAndTone}
                onLoudnessChange={engine.setLoudnessBoost}
                onSurroundChange={engine.setSurroundWidth}
                onSelectSoundEffect={engine.applySoundEffectMode}
                onResetSpatialAndEnhance={engine.resetSpatialAndEnhance}
                onSpeedChange={engine.setPlaybackSpeed}
                onVolumeChange={engine.setVolume}
                onBalanceChange={engine.setBalance}
                onResetVolumeAndBalance={engine.resetVolumeAndBalance}
              />
            ) : activeView === 'online' ? (
              <OnlineMusicTab
                isOnline={isOnline}
                downloadedSourceUrls={downloadedSourceUrls}
                currentTrackId={engine.currentTrackId}
                isPlaying={engine.isPlaying}
                onPlayStream={engine.playRemoteStream}
                onTogglePlayPause={engine.togglePlayPause}
                onDownloadMp3={handleDownloadOnlineMp3}
                onOpenDownloadsTab={() => setActiveView('downloads')}
              />
            ) : activeView === 'drive' ? (
              <GoogleDriveTab
                onImportDriveAudio={handleImportDriveAudio}
                onBuildBackupJson={handleBuildBackupJson}
                onStatusNotice={setImportBanner}
              />
            ) : activeView === 'playlist' && activePlaylist ? (
              <PlaylistView
                playlist={activePlaylist}
                tracks={tracks}
                currentTrackId={engine.currentTrackId}
                isPlaying={engine.isPlaying}
                onPlayTrack={(trackId, qIds) => engine.loadAndPlayTrack(trackId, qIds, true)}
                onTogglePlayPause={engine.togglePlayPause}
                onShufflePlaylist={handleShufflePlayPlaylist}
                onToggleFavorite={handleToggleFavorite}
                onReorderTracks={handleReorderPlaylistTracks}
                onRemoveTrackFromPlaylist={handleRemoveTrackFromPlaylist}
                onUpdatePlaylistMeta={handleUpdatePlaylistMeta}
                onDeletePlaylist={handleDeletePlaylist}
                onOpenAddTracksModal={() => setAddTracksModalOpen(true)}
                onImportFilesToPlaylist={(plId) => triggerFilePicker(plId)}
                albumArtMode={engine.settings.albumArtMode}
              />
            ) : (
              <TrackTable
                tracks={filteredAndSortedTracks}
                playlists={playlists}
                currentTrackId={engine.currentTrackId}
                isPlaying={engine.isPlaying}
                sortKey={sortKey}
                sortDirection={sortDirection}
                albumArtMode={engine.settings.albumArtMode}
                onSortChange={handleSortChange}
                onSelectSortDirection={handleSortDirectionChange}
                onPlayTrack={(trackId, qIds) => engine.loadAndPlayTrack(trackId, qIds, true)}
                onTogglePlayPause={engine.togglePlayPause}
                onToggleFavorite={handleToggleFavorite}
                onPlayNextInQueue={(trackId) => {
                  engine.playNextInQueue(trackId);
                  setImportBanner('Added track to play next in queue.');
                }}
                onAddToPlaylist={(plId, trackId) => {
                  handleAddTracksToPlaylist(plId, [trackId]);
                  const plName = playlists.find((p) => p.id === plId)?.name || 'playlist';
                  setImportBanner(`Added track to ${plName}.`);
                }}
                onCreatePlaylistWithTrack={(trackId) => {
                  setPendingTrackForNewPlaylist(trackId);
                  setCreatePlaylistModalOpen(true);
                }}
                onDeleteTrack={handleDeleteTrack}
                emptyTitle={
                  activeView === 'favorites'
                    ? 'No favorite songs yet'
                    : activeView === 'downloads'
                    ? 'No offline downloaded songs yet'
                    : searchQuery
                    ? 'No matching songs found'
                    : 'No songs in Raees Player yet'
                }
                emptySubtitle={
                  activeView === 'favorites'
                    ? 'Tap the heart icon on any song to save it to your Favorite folder.'
                    : activeView === 'downloads'
                    ? 'Open the Online Music tab and tap the Download MP3 icon to save songs here for offline playback.'
                    : searchQuery
                    ? 'Try clearing your search filter or selecting audio files from your device.'
                    : 'Tap Select from Device to choose MP3, FLAC, WAV, OGG, or M4A songs from your phone or computer.'
                }
                onImportFiles={
                  activeView === 'tracks' && !searchQuery
                    ? () => triggerFilePicker(null)
                    : activeView === 'downloads'
                    ? () => setActiveView('online')
                    : undefined
                }
              />
            )}

            {/* Music Player Widget (Bottom Position — zero album wallpaper) */}
            {engine.settings.widgetPosition === 'bottom' && activeView !== 'settings' && (
              <PlayerWidget
                track={engine.currentTrack}
                isPlaying={engine.isPlaying}
                currentTime={engine.currentTime}
                duration={engine.duration}
                volume={engine.settings.volume}
                muted={engine.settings.muted}
                widgetStyle={engine.settings.widgetStyle}
                customConfig={engine.settings.customWidget}
                buttonStyle={engine.settings.buttonStyle}
                buttonPosition={engine.settings.buttonPosition}
                onTogglePlayPause={engine.togglePlayPause}
                onNext={() => engine.playNext(false)}
                onPrevious={engine.playPrevious}
                onSeek={engine.seekTo}
                onVolumeChange={engine.setVolume}
                onToggleMute={engine.toggleMute}
              />
            )}
          </main>
        </div>

        {/* Right DSP Equalizer & Queue Drawer */}
        <EqualizerDrawer
          isOpen={drawerOpen}
          activeTab={drawerTab}
          onTabChange={setDrawerTab}
          onClose={() => setDrawerOpen(false)}
          settings={engine.settings}
          albumArtMode={engine.settings.albumArtMode}
          onToggleEq={engine.toggleEqEnabled}
          onSelectPreset={engine.applyEqPreset}
          onBandChange={engine.setEqBandGain}
          onToggleAmpBoost={engine.toggleAmpBoostMode}
          onNudgeAllEqBands={engine.nudgeAllEqBands}
          onSelectAmpShape={engine.applyAmplifierEqShape}
          onSelectAmpSoundMode={engine.applyAmpSoundMode}
          onAmpDriveChange={engine.setAmpDriveDb}
          onAmpWarmthChange={engine.setAmpWarmth}
          onToggleHdQuality={engine.toggleHdQualityMode}
          onResetAmpSystem={engine.resetAmpSystem}
          onOpenOutputModal={() => setOutputModalOpen(true)}
          onBassChange={engine.setBassGain}
          onSubBassChange={engine.setSubBassBoost}
          onToneChange={engine.setToneGain}
          onSoundEnhanceChange={engine.setSoundEnhance}
          onSelectTonePreset={engine.applyTonePresetButton}
          onResetBassAndTone={engine.resetBassAndTone}
          onLoudnessChange={engine.setLoudnessBoost}
          onSurroundChange={engine.setSurroundWidth}
          onSelectSoundEffect={engine.applySoundEffectMode}
          onResetSpatialAndEnhance={engine.resetSpatialAndEnhance}
          onVolumeChange={engine.setVolume}
          onBalanceChange={engine.setBalance}
          onResetVolumeAndBalance={engine.resetVolumeAndBalance}
          onSpeedChange={engine.setPlaybackSpeed}
          queueTracks={queueTracks}
          currentTrackId={engine.currentTrackId}
          onPlayFromQueue={(trackId) => engine.loadAndPlayTrack(trackId, engine.queueIds, true)}
          onRemoveFromQueue={engine.removeFromQueue}
        />
      </div>

      {/* Desktop Bottom Transport Deck */}
      <footer className="hidden lg:block shrink-0 border-t border-[var(--rp-border)] bg-[var(--rp-header)] px-6 py-3">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] items-center gap-4">
          {/* Left: Current Track Info */}
          <div className="flex items-center gap-3 min-w-0">
            {engine.currentTrack ? (
              <>
                {engine.settings.albumArtMode !== 'hidden' && (
                  <CoverArt
                    src={engine.currentTrack.coverUrl}
                    alt={engine.currentTrack.title}
                    size="sm"
                    className="rounded-lg"
                    albumArtMode={engine.settings.albumArtMode}
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[var(--rp-text)] truncate">
                    {engine.currentTrack.title}
                  </p>
                  <p className="text-xs text-[var(--rp-muted)] truncate">
                    {engine.currentTrack.artist}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(engine.currentTrack!.id)}
                  aria-label="Toggle favorite"
                  className={`p-1.5 rounded-full transition-colors shrink-0 ${
                    engine.currentTrack.favorite
                      ? 'text-[var(--rp-accent)]'
                      : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      engine.currentTrack.favorite ? 'fill-current' : ''
                    }`}
                  />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-3 min-w-0 text-xs text-[var(--rp-muted)]">
                {engine.settings.albumArtMode !== 'hidden' && (
                  <CoverArt alt="No track selected" size="sm" albumArtMode={engine.settings.albumArtMode} />
                )}
                <span className="truncate">Select a track to begin playback</span>
              </div>
            )}
          </div>

          {/* Center: Transport Controls + Song Playing Timeline */}
          <div className="flex flex-col items-center gap-1.5 min-w-0">
            <div
              className={`flex items-center gap-2.5 w-full ${getAlignmentClasses(
                engine.settings.buttonPosition
              )}`}
            >
              <button
                type="button"
                onClick={engine.toggleShuffle}
                aria-label="Toggle shuffle"
                title="Shuffle"
                className={`p-1.5 rounded transition-colors ${
                  engine.settings.shuffle
                    ? 'text-[var(--rp-accent)]'
                    : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                }`}
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={engine.playPrevious}
                aria-label="Back song"
                className={`${getStepButtonClasses(
                  engine.settings.buttonStyle
                )} !min-w-[34px] !min-h-[34px] flex items-center justify-center transition-colors`}
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={engine.togglePlayPause}
                aria-label={engine.isPlaying ? 'Pause' : 'Play'}
                className={`${getPlayButtonClasses(
                  engine.settings.buttonStyle,
                  'sm'
                )} flex items-center justify-center transition-transform active:scale-95 shrink-0`}
              >
                {engine.isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => engine.playNext(false)}
                aria-label="Next song"
                className={`${getStepButtonClasses(
                  engine.settings.buttonStyle
                )} !min-w-[34px] !min-h-[34px] flex items-center justify-center transition-colors`}
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>

              <button
                type="button"
                onClick={engine.cycleRepeat}
                aria-label={`Repeat mode: ${engine.settings.repeat}`}
                title={`Repeat: ${engine.settings.repeat}`}
                className={`p-1.5 rounded transition-colors ${
                  engine.settings.repeat !== 'off'
                    ? 'text-[var(--rp-accent)]'
                    : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                }`}
              >
                {engine.settings.repeat === 'one' ? (
                  <Repeat1 className="w-4 h-4" />
                ) : (
                  <Repeat className="w-4 h-4" />
                )}
              </button>
            </div>

            <WaveformScrubber
              waveform={engine.currentTrack?.waveform || []}
              currentTime={engine.currentTime}
              duration={engine.duration}
              disabled={!engine.currentTrack}
              onSeek={engine.seekTo}
            />
          </div>

          {/* Right: EQ, Queue, & Volume Line */}
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setDrawerTab('eq');
                setDrawerOpen((prev) => (drawerTab === 'eq' ? !prev : true));
              }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                engine.settings.eqEnabled
                  ? 'border-[var(--rp-accent)]/50 text-[var(--rp-accent)] bg-[var(--rp-surface-2)]'
                  : 'border-[var(--rp-border)] text-[var(--rp-muted)] bg-[var(--rp-surface)]'
              }`}
            >
              EQ · {engine.settings.eqEnabled ? activeEqPresetName : 'Off'}
            </button>

            <button
              type="button"
              onClick={() => setOutputModalOpen(true)}
              aria-label="Open Bluetooth, Car, Laptop & Cast output"
              title="Bluetooth, Headphones, Car BT, Laptop & Chromecast"
              className={`p-1.5 rounded transition-colors ${
                engine.castState === 'connected' || engine.settings.outputProfile !== 'auto'
                  ? 'text-[var(--rp-accent)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <Cast className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setDrawerTab('queue');
                setDrawerOpen((prev) => (drawerTab === 'queue' ? !prev : true));
              }}
              aria-label="Toggle playback queue"
              className={`p-1.5 rounded transition-colors ${
                drawerOpen && drawerTab === 'queue'
                  ? 'text-[var(--rp-accent)]'
                  : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 w-36">
              <button
                type="button"
                onClick={() => engine.setVolume(engine.settings.volume - 0.1)}
                aria-label="Volume down"
                className="p-1 text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors shrink-0"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={engine.toggleMute}
                aria-label={engine.settings.muted ? 'Unmute' : 'Mute'}
                className="text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors shrink-0"
              >
                {engine.settings.muted || engine.settings.volume === 0 ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={engine.settings.muted ? 0 : engine.settings.volume}
                aria-label="Master volume"
                onChange={(e) => engine.setVolume(parseFloat(e.target.value))}
                className="studio-slider w-full"
              />
              <button
                type="button"
                onClick={() => engine.setVolume(engine.settings.volume + 0.1)}
                aria-label="Volume up"
                className="p-1 text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile iOS Music Floating Mini-Player + 4 Primary Tabs */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe pointer-events-none">
        {engine.currentTrack && (
          <div className="pointer-events-auto mx-2.5 mb-1.5 relative h-14 px-3 rounded-2xl bg-[var(--rp-surface)]/95 backdrop-blur-xl border border-[var(--rp-border)] shadow-[0_8px_28px_rgba(0,0,0,0.3)] flex items-center justify-between gap-2 overflow-hidden">
            {/* Hairline Song Progress Indicator */}
            <div
              style={{
                width: `${
                  engine.duration > 0
                    ? Math.min(100, (engine.currentTime / engine.duration) * 100)
                    : 0
                }%`,
              }}
              className="absolute bottom-0 left-0 h-[2px] bg-[var(--rp-accent)] transition-all duration-150"
            />

            <button
              type="button"
              onClick={() => setMobileSheetOpen(true)}
              className="flex items-center gap-2.5 flex-1 min-w-0 text-left py-1"
            >
              {engine.settings.albumArtMode !== 'hidden' && (
                <CoverArt
                  src={engine.currentTrack.coverUrl}
                  alt={engine.currentTrack.title}
                  size="xs"
                  className="rounded-lg"
                  albumArtMode={engine.settings.albumArtMode}
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--rp-text)] truncate">
                  {engine.currentTrack.title}
                </p>
                <p className="text-[11px] text-[var(--rp-muted)] truncate">
                  {engine.currentTrack.artist}
                </p>
              </div>
            </button>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={engine.playPrevious}
                aria-label="Back song"
                className="min-w-[40px] min-h-[44px] flex items-center justify-center text-[var(--rp-text)] active:scale-90 transition-transform"
              >
                <SkipBack className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={engine.togglePlayPause}
                aria-label={engine.isPlaying ? 'Pause' : 'Play'}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[var(--rp-text)] active:scale-90 transition-transform"
              >
                {engine.isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => engine.playNext(false)}
                aria-label="Next song"
                className="min-w-[40px] min-h-[44px] flex items-center justify-center text-[var(--rp-text)] active:scale-90 transition-transform"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
            </div>
          </div>
        )}

        <nav className="pointer-events-auto grid grid-cols-5 h-13 items-center bg-[var(--rp-header)]/95 backdrop-blur-xl border-t border-[var(--rp-border)]">
          <button
            type="button"
            onClick={() => setActiveView('tracks')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'tracks' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
            }`}
          >
            <Music className="w-5 h-5" />
            <span className="text-[10px] font-medium">Songs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('favorites')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'favorites' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
            }`}
          >
            <Heart className="w-5 h-5" />
            <span className="text-[10px] font-medium">Favorite</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('online')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'online' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
            }`}
          >
            <Globe className="w-5 h-5" />
            <span className="text-[10px] font-medium">Online</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('downloads')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'downloads' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
            }`}
          >
            <FolderDown className="w-5 h-5" />
            <span className="text-[10px] font-medium">Offline</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('drive')}
            className={`h-full flex flex-col items-center justify-center gap-0.5 ${
              activeView === 'drive' ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)]'
            }`}
          >
            <HardDrive className="w-5 h-5" />
            <span className="text-[10px] font-medium">Drive</span>
          </button>
        </nav>
      </div>

      {/* Pixel 7 Pro Full-Screen Player Sheet */}
      <MobilePlayerSheet
        isOpen={mobileSheetOpen}
        onClose={() => setMobileSheetOpen(false)}
        track={engine.currentTrack}
        isPlaying={engine.isPlaying}
        currentTime={engine.currentTime}
        duration={engine.duration}
        volume={engine.settings.volume}
        muted={engine.settings.muted}
        shuffle={engine.settings.shuffle}
        repeat={engine.settings.repeat}
        playbackSpeed={engine.settings.playbackSpeed}
        albumArtMode={engine.settings.albumArtMode}
        wallpaperMode={engine.settings.wallpaperMode}
        buttonStyle={engine.settings.buttonStyle}
        buttonPosition={engine.settings.buttonPosition}
        analyser={engine.analyserNode}
        visualizerMode={engine.settings.visualizerMode}
        onVisualizerModeChange={engine.setVisualizerMode}
        onTogglePlayPause={engine.togglePlayPause}
        onNext={() => engine.playNext(false)}
        onPrevious={engine.playPrevious}
        onSeek={engine.seekTo}
        onVolumeChange={engine.setVolume}
        onToggleMute={engine.toggleMute}
        onToggleShuffle={engine.toggleShuffle}
        onCycleRepeat={engine.cycleRepeat}
        onToggleFavorite={handleToggleFavorite}
        onOpenEqualizer={() => {
          setDrawerTab('eq');
          setDrawerOpen(true);
        }}
        onOpenQueue={() => {
          setDrawerTab('queue');
          setDrawerOpen(true);
        }}
        onOpenOutputModal={() => setOutputModalOpen(true)}
      />

      {/* Drag & Drop Full-Window Import Overlay */}
      {isDraggingFiles && (
        <div className="fixed inset-0 z-50 bg-[var(--rp-bg)]/90 flex items-center justify-center p-6 pointer-events-none">
          <div className="w-full max-w-lg rounded-2xl border-2 border-dashed border-[var(--rp-accent)] bg-[var(--rp-surface)] p-10 flex flex-col items-center text-center gap-3">
            <Upload className="w-10 h-10 text-[var(--rp-accent)]" />
            <h2 className="text-xl font-display font-bold text-[var(--rp-text)]">
              {activeView === 'playlist' && activePlaylist
                ? `Drop Audio Files into "${activePlaylist.name}"`
                : 'Drop Audio Files to Store Offline'}
            </h2>
            <p className="text-sm text-[var(--rp-muted)]">
              Supports MP3, FLAC, WAV, OGG, M4A, and AAC. Tags and album artwork are parsed locally in your browser.
            </p>
          </div>
        </div>
      )}

      {/* Modals */}
      <DeviceOutputModal
        isOpen={outputModalOpen}
        onClose={() => setOutputModalOpen(false)}
        activeProfile={engine.settings.outputProfile}
        activeDeviceId={engine.settings.outputDeviceId}
        devices={engine.audioOutputDevices}
        castState={engine.castState}
        castSupported={engine.castSupported}
        airPlaySupported={engine.airPlaySupported}
        statusMessage={engine.outputStatusMessage}
        onSelectProfile={engine.applyOutputProfile}
        onRefreshDevices={engine.refreshOutputDevices}
        onChooseSystemOutput={engine.chooseSystemOutputDevice}
        onSelectDevice={engine.selectOutputDevice}
        onCastChromecast={engine.triggerChromecast}
        onAirPlay={engine.triggerAirPlay}
        onShareDevice={engine.shareToExternalDevice}
        onClearStatus={engine.clearOutputStatus}
      />

      <CreatePlaylistModal
        isOpen={createPlaylistModalOpen}
        initialTrackTitle={pendingTrackObj?.title}
        onClose={() => {
          setCreatePlaylistModalOpen(false);
          setPendingTrackForNewPlaylist(null);
        }}
        onCreate={handleCreatePlaylist}
      />

      <AddTracksToPlaylistModal
        isOpen={addTracksModalOpen}
        playlist={activePlaylist}
        tracks={tracks}
        onClose={() => setAddTracksModalOpen(false)}
        onAddTracks={handleAddTracksToPlaylist}
        onImportFilesToPlaylist={(plId) => triggerFilePicker(plId)}
      />

      <ShortcutsModal
        isOpen={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  );
}
