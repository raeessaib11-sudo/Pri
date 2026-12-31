import React, { useMemo, useState } from 'react';
import { Check, FolderPlus, Search, X } from 'lucide-react';
import type { Playlist, Track } from '../types/audio';
import { formatDuration } from '../utils/formatters';
import { CoverArt } from './CoverArt';

interface CreatePlaylistModalProps {
  isOpen: boolean;
  initialTrackTitle?: string;
  onClose: () => void;
  onCreate: (name: string, description: string) => void;
}

export const CreatePlaylistModal: React.FC<CreatePlaylistModalProps> = ({
  isOpen,
  initialTrackTitle,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed, description.trim());
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rp-border)]">
          <h2 className="text-base font-display font-semibold text-[var(--rp-text)]">
            Create New Playlist
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          {initialTrackTitle && (
            <p className="text-xs text-[var(--rp-muted)]">
              Creating playlist with <span className="text-[var(--rp-text)] font-medium">{initialTrackTitle}</span>
            </p>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="playlist-name-input" className="text-xs font-medium text-[var(--rp-text)]">
              Playlist Name
            </label>
            <input
              id="playlist-name-input"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Late Night Vinyl"
              className="bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-md px-3 py-2 text-sm text-[var(--rp-text)] placeholder:text-[#666C7A] focus:outline-none focus:border-[#FA243C]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="playlist-desc-input" className="text-xs font-medium text-[var(--rp-text)]">
              Description (optional)
            </label>
            <input
              id="playlist-desc-input"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes, mood, or listening context"
              className="bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-md px-3 py-2 text-sm text-[var(--rp-text)] placeholder:text-[#666C7A] focus:outline-none focus:border-[#FA243C]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] text-[var(--rp-text)] hover:text-[var(--rp-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-md bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] transition-colors whitespace-nowrap shrink-0"
            >
              Create Playlist
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AddTracksToPlaylistModalProps {
  isOpen: boolean;
  playlist: Playlist | null;
  tracks: Track[];
  onClose: () => void;
  onAddTracks: (playlistId: string, trackIds: string[]) => void;
  onImportFilesToPlaylist: (playlistId: string) => void;
}

export const AddTracksToPlaylistModal: React.FC<AddTracksToPlaylistModalProps> = ({
  isOpen,
  playlist,
  tracks,
  onClose,
  onAddTracks,
  onImportFilesToPlaylist,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filteredTracks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    );
  }, [tracks, query]);

  if (!isOpen || !playlist) return null;

  const existingSet = new Set(playlist.trackIds);

  const toggleTrack = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirm = () => {
    if (selectedIds.length > 0) {
      onAddTracks(playlist.id, selectedIds);
    }
    setSelectedIds([]);
    setQuery('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl flex flex-col max-h-[82vh] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rp-border)]">
          <div className="min-w-0">
            <h2 className="text-base font-display font-semibold text-[var(--rp-text)] truncate">
              Add Tracks to {playlist.name}
            </h2>
            <p className="text-xs text-[var(--rp-muted)]">
              Select tracks from your offline library or import new local files
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedIds([]);
              onClose();
            }}
            aria-label="Close modal"
            className="p-1 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-[var(--rp-border)] flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[var(--rp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter library tracks..."
              className="w-full bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-md pl-8 pr-3 py-1.5 text-xs text-[var(--rp-text)] placeholder:text-[#666C7A] focus:outline-none focus:border-[#FA243C]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onImportFilesToPlaylist(playlist.id);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:bg-[#2A2E37] transition-colors whitespace-nowrap shrink-0"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Import Files
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[var(--rp-border)] px-2">
          {filteredTracks.length === 0 ? (
            <div className="py-12 text-center text-xs text-[var(--rp-muted)]">
              No matching tracks in your library.
            </div>
          ) : (
            filteredTracks.map((track) => {
              const isSelected = selectedIds.includes(track.id);
              const inPlaylist = existingSet.has(track.id);
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => toggleTrack(track.id)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-[var(--rp-surface-2)] transition-colors rounded-md"
                >
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-[var(--rp-accent)] border-[var(--rp-accent)] text-[var(--rp-accent-fg)]'
                        : 'border-[var(--rp-border)] bg-[var(--rp-bg)]'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                  <CoverArt src={track.coverUrl} alt={track.title} size="xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[var(--rp-text)] truncate">
                      {track.title}
                    </p>
                    <p className="text-[11px] text-[var(--rp-muted)] truncate">
                      {track.artist} · {track.album}
                    </p>
                  </div>
                  {inPlaylist && (
                    <span className="text-[11px] text-[var(--rp-muted)] shrink-0">In playlist</span>
                  )}
                  <span className="font-mono text-[11px] text-[var(--rp-muted)] shrink-0">
                    {formatDuration(track.duration)}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-3.5 border-t border-[var(--rp-border)] bg-[var(--rp-header)]">
          <span className="text-xs text-[var(--rp-muted)] tabular-nums">
            {selectedIds.length} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIds([]);
                onClose();
              }}
              className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] text-[var(--rp-text)] hover:text-[var(--rp-text)] transition-colors whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={handleConfirm}
              className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              Add to Playlist
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const shortcuts = [
    { key: 'Space', desc: 'Play / Pause active track' },
    { key: 'ArrowRight', desc: 'Seek forward 5 seconds' },
    { key: 'ArrowLeft', desc: 'Seek backward 5 seconds' },
    { key: 'N / P', desc: 'Next / Previous track' },
    { key: 'M', desc: 'Mute / Unmute audio output' },
    { key: '/', desc: 'Focus library search bar' },
    { key: '?', desc: 'Toggle keyboard shortcuts' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-sm rounded-xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--rp-border)]">
          <h2 className="text-base font-display font-semibold text-[var(--rp-text)]">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="p-1 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 flex flex-col gap-3">
          {shortcuts.map((item) => (
            <div key={item.key} className="flex items-center justify-between gap-4 text-xs">
              <span className="text-[var(--rp-text)]">{item.desc}</span>
              <kbd className="font-mono px-2 py-1 rounded bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-text)] whitespace-nowrap shrink-0">
                {item.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
