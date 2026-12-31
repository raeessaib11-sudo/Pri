import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Heart,
  ListEnd,
  ListPlus,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AlbumArtMode, Playlist, SortDirection, SortKey, Track } from '../types/audio';
import { formatDuration, formatFileSize } from '../utils/formatters';
import { CoverArt } from './CoverArt';
import { SortOrderMenu } from './SortOrderMenu';

interface TrackTableProps {
  tracks: Track[];
  playlists: Playlist[];
  currentTrackId: string | null;
  isPlaying: boolean;
  sortKey: SortKey;
  sortDirection: SortDirection;
  onSortChange: (key: SortKey) => void;
  onSelectSortDirection: (direction: SortDirection) => void;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  onTogglePlayPause: () => void;
  onToggleFavorite: (trackId: string) => void;
  onPlayNextInQueue: (trackId: string) => void;
  onAddToPlaylist: (playlistId: string, trackId: string) => void;
  onCreatePlaylistWithTrack: (trackId: string) => void;
  onDeleteTrack: (trackId: string) => void;
  emptyTitle: string;
  emptySubtitle: string;
  albumArtMode?: AlbumArtMode;
  onImportFiles?: () => void;
}

export const TrackTable: React.FC<TrackTableProps> = ({
  tracks,
  playlists,
  currentTrackId,
  isPlaying,
  sortKey,
  sortDirection,
  onSortChange,
  onSelectSortDirection,
  onPlayTrack,
  onTogglePlayPause,
  onToggleFavorite,
  onPlayNextInQueue,
  onAddToPlaylist,
  onCreatePlaylistWithTrack,
  onDeleteTrack,
  emptyTitle,
  emptySubtitle,
  albumArtMode = 'photo',
  onImportFiles,
}) => {
  const [openMenuTrackId, setOpenMenuTrackId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuTrackId) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuTrackId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenuTrackId]);

  const orderedQueueIds = tracks.map((t) => t.id);

  if (tracks.length === 0) {
    return (
      <div className="py-16 px-6 rounded-2xl border border-dashed border-[var(--rp-border)] bg-[var(--rp-surface)] flex flex-col items-center text-center gap-3">
        <p className="text-base font-display font-semibold text-[var(--rp-text)]">
          {emptyTitle}
        </p>
        <p className="text-sm text-[var(--rp-muted)] max-w-md">{emptySubtitle}</p>
        {onImportFiles && (
          <button
            type="button"
            onClick={onImportFiles}
            className="mt-1 flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-full bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Import Audio Files
          </button>
        )}
      </div>
    );
  }

  const renderSortBtn = (label: string, key: SortKey, align: 'left' | 'right' = 'left') => {
    const active = sortKey === key;
    return (
      <button
        type="button"
        onClick={() => onSortChange(key)}
        className={`flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap ${
          align === 'right' ? 'justify-end ml-auto' : ''
        } ${active ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'}`}
      >
        <span>{label}</span>
        {active && (
          <ArrowDownUp
            className={`w-3 h-3 ${sortDirection === 'asc' ? 'opacity-100' : 'opacity-65'}`}
          />
        )}
      </button>
    );
  };

  return (
    <div className="w-full overflow-visible">
      <div className="flex items-center justify-between gap-2 pb-3 mb-1">
        <span className="text-xs font-medium text-[var(--rp-muted)] font-mono tabular-nums">
          {tracks.length} {tracks.length === 1 ? 'song' : 'songs'}
        </span>
        <SortOrderMenu
          sortKey={sortKey}
          sortDirection={sortDirection}
          onSelectSortKey={onSortChange}
          onSelectDirection={onSelectSortDirection}
        />
      </div>

      <div className="hidden md:grid md:grid-cols-[2.25rem_minmax(0,1.6fr)_minmax(0,1fr)_5rem_4.5rem_5.5rem] items-center gap-3 px-3 pb-2.5 border-b border-[var(--rp-border)]">
        <span className="font-mono text-xs text-[var(--rp-muted)] text-right">#</span>
        {renderSortBtn('Title', 'title')}
        <div>{renderSortBtn('Album', 'album')}</div>
        <div className="text-right">
          {renderSortBtn('Plays', 'playCount', 'right')}
        </div>
        <div className="text-right">{renderSortBtn('Time', 'duration', 'right')}</div>
        <span className="sr-only">Actions</span>
      </div>

      <div className="divide-y divide-[var(--rp-border)]">
        {tracks.map((track, idx) => {
          const isCurrent = track.id === currentTrackId;
          const menuOpen = openMenuTrackId === track.id;

          return (
            <div
              key={track.id}
              onDoubleClick={() => onPlayTrack(track.id, orderedQueueIds)}
              className={`group relative grid grid-cols-[minmax(0,1fr)_3.25rem_5.25rem] md:grid-cols-[2.25rem_minmax(0,1.6fr)_minmax(0,1fr)_5rem_4.5rem_5.5rem] items-center gap-2.5 md:gap-3 px-2 md:px-3 py-2.5 md:py-2 min-h-[60px] md:min-h-0 rounded-xl md:rounded-none transition-colors ${
                isCurrent ? 'bg-[var(--rp-surface-2)]' : 'hover:bg-[var(--rp-surface)]'
              }`}
            >
              <div className="hidden md:flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrent) onTogglePlayPause();
                    else onPlayTrack(track.id, orderedQueueIds);
                  }}
                  aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                  className="w-7 h-7 flex items-center justify-center rounded hover:bg-[var(--rp-surface-2)] transition-colors"
                >
                  {isCurrent && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 text-[var(--rp-accent)] fill-current" />
                  ) : isCurrent ? (
                    <Play className="w-3.5 h-3.5 text-[var(--rp-accent)] fill-current ml-0.5" />
                  ) : (
                    <>
                      <span className="font-mono text-xs text-[var(--rp-muted)] group-hover:hidden">
                        {idx + 1}
                      </span>
                      <Play className="w-3.5 h-3.5 text-[var(--rp-text)] fill-current hidden group-hover:block ml-0.5" />
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (isCurrent) onTogglePlayPause();
                  else onPlayTrack(track.id, orderedQueueIds);
                }}
                className="flex items-center gap-3 min-w-0 text-left"
              >
                {albumArtMode !== 'hidden' && (
                  <div className="relative shrink-0">
                    <CoverArt src={track.coverUrl} alt={track.title} size="sm" className="rounded-lg" albumArtMode={albumArtMode} />
                    {isCurrent && (
                      <div className="md:hidden absolute inset-0 rounded-lg bg-black/50 flex items-center justify-center">
                        {isPlaying ? (
                          <Pause className="w-4 h-4 text-[var(--rp-accent)] fill-current" />
                        ) : (
                          <Play className="w-4 h-4 text-[var(--rp-accent)] fill-current ml-0.5" />
                        )}
                      </div>
                    )}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      isCurrent ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-text)]'
                    }`}
                  >
                    {track.title}
                  </p>
                  <p className="text-xs text-[var(--rp-muted)] truncate">
                    {track.artist}
                  </p>
                </div>
              </button>

              <div className="hidden md:block min-w-0">
                <p className="text-xs text-[var(--rp-muted)] truncate">{track.album}</p>
              </div>

              <div className="hidden md:block text-right">
                <span className="font-mono text-xs text-[var(--rp-muted)]">
                  {track.playCount}
                </span>
              </div>

              <div className="text-right">
                <span className="font-mono text-xs text-[var(--rp-muted)]">
                  {formatDuration(track.duration)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-0.5 relative">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track.id)}
                  aria-label={track.favorite ? 'Remove from favorites' : 'Add to favorites'}
                  className={`min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 p-1.5 flex items-center justify-center rounded-full transition-colors ${
                    track.favorite
                      ? 'text-[var(--rp-accent)]'
                      : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                  }`}
                >
                  <Heart className={`w-4 h-4 md:w-3.5 md:h-3.5 ${track.favorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => setOpenMenuTrackId(menuOpen ? null : track.id)}
                  aria-label={`More options for ${track.title}`}
                  className="min-w-[40px] min-h-[40px] md:min-w-0 md:min-h-0 p-1.5 flex items-center justify-center rounded-full text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)] transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div
                    ref={menuRef}
                    className="absolute right-0 top-10 z-40 w-56 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] shadow-2xl py-1.5 text-xs"
                  >
                    <div className="px-3 py-1.5 border-b border-[var(--rp-border)] text-[11px] text-[var(--rp-muted)]">
                      {track.format} · {formatFileSize(track.fileSize)}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onPlayNextInQueue(track.id);
                        setOpenMenuTrackId(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)] transition-colors"
                    >
                      <ListEnd className="w-3.5 h-3.5 text-[var(--rp-muted)]" />
                      Play Next in Queue
                    </button>

                    <div className="my-1 border-t border-[var(--rp-border)]" />
                    <div className="px-3 py-1 text-[11px] font-medium text-[var(--rp-muted)]">
                      Add to Playlist
                    </div>

                    {playlists.map((pl) => {
                      const alreadyIn = pl.trackIds.includes(track.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            onAddToPlaylist(pl.id, track.id);
                            setOpenMenuTrackId(null);
                          }}
                          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-[var(--rp-text)] hover:bg-[var(--rp-surface-2)] transition-colors"
                        >
                          <span className="flex items-center gap-2 truncate">
                            <ListPlus className="w-3.5 h-3.5 text-[var(--rp-muted)] shrink-0" />
                            <span className="truncate">{pl.name}</span>
                          </span>
                          {alreadyIn && (
                            <span className="text-[10px] text-[var(--rp-accent)] shrink-0">Added</span>
                          )}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        onCreatePlaylistWithTrack(track.id);
                        setOpenMenuTrackId(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-[var(--rp-accent)] hover:bg-[var(--rp-surface-2)] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      New Playlist with Track
                    </button>

                    <div className="my-1 border-t border-[var(--rp-border)]" />

                    <button
                      type="button"
                      onClick={() => {
                        onDeleteTrack(track.id);
                        setOpenMenuTrackId(null);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left text-[#ef4444] hover:bg-[var(--rp-surface-2)] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete from Device Vault
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
