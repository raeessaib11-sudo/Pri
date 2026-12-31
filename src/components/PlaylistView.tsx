import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  FolderPlus,
  GripVertical,
  Heart,
  ListPlus,
  Pause,
  Pencil,
  Play,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type { AlbumArtMode, Playlist, SortDirection, SortKey, Track } from '../types/audio';
import { formatDuration } from '../utils/formatters';
import { sortTracks } from '../utils/sortTracks';
import { CoverArt } from './CoverArt';
import { SortOrderMenu } from './SortOrderMenu';

interface PlaylistViewProps {
  playlist: Playlist;
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  onTogglePlayPause: () => void;
  onShufflePlaylist: (trackIds: string[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onReorderTracks: (playlistId: string, fromIndex: number, toIndex: number) => void;
  onRemoveTrackFromPlaylist: (playlistId: string, trackIndex: number) => void;
  onUpdatePlaylistMeta: (playlistId: string, name: string, description: string) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onOpenAddTracksModal: () => void;
  onImportFilesToPlaylist: (playlistId: string) => void;
  albumArtMode?: AlbumArtMode;
}

export const PlaylistView: React.FC<PlaylistViewProps> = ({
  playlist,
  tracks,
  currentTrackId,
  isPlaying,
  onPlayTrack,
  onTogglePlayPause,
  onShufflePlaylist,
  onToggleFavorite,
  onReorderTracks,
  onRemoveTrackFromPlaylist,
  onUpdatePlaylistMeta,
  onDeletePlaylist,
  onOpenAddTracksModal,
  onImportFilesToPlaylist,
  albumArtMode = 'photo',
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState(playlist.name);
  const [draftDescription, setDraftDescription] = useState(playlist.description);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  const rawPlaylistTracks = playlist.trackIds
    .map((id, idx) => ({ track: trackMap.get(id), index: idx }))
    .filter((item): item is { track: Track; index: number } => Boolean(item.track));

  const canManualReorder = sortKey === 'default' && sortDirection === 'asc';
  const playlistTracks = canManualReorder
    ? rawPlaylistTracks
    : sortTracks(
        rawPlaylistTracks.map((item) => item.track),
        sortKey,
        sortDirection
      ).map((t, idx) => ({ track: t, index: idx }));

  const orderedIds = playlistTracks.map((item) => item.track.id);
  const totalDuration = playlistTracks.reduce((acc, item) => acc + (item.track.duration || 0), 0);
  const coverTracks = rawPlaylistTracks.slice(0, 4).map((item) => item.track);

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (!trimmed) return;
    onUpdatePlaylistMeta(playlist.id, trimmed, draftDescription.trim());
    setIsEditing(false);
  };

  const handleStartEdit = () => {
    setDraftName(playlist.name);
    setDraftDescription(playlist.description);
    setIsEditing(true);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      onReorderTracks(playlist.id, dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Playlist Header */}
      <div className="flex flex-col md:flex-row md:items-end gap-6 pb-6 border-b border-[var(--rp-border)]">
        {albumArtMode !== 'hidden' && (
          <div className="w-32 h-32 md:w-36 md:h-36 shrink-0 rounded-lg overflow-hidden border border-[var(--rp-border)] bg-[var(--rp-surface-2)]">
            {coverTracks.length >= 4 && albumArtMode === 'photo' ? (
              <div className="grid grid-cols-2 grid-rows-2 w-full h-full">
                {coverTracks.map((t, i) => (
                  <CoverArt
                    key={`${t.id}-${i}`}
                    src={t.coverUrl}
                    alt={t.title}
                    size="xl"
                    className="rounded-none border-0"
                    albumArtMode={albumArtMode}
                  />
                ))}
              </div>
            ) : (
              <CoverArt
                src={coverTracks[0]?.coverUrl}
                alt={playlist.name}
                size="xl"
                className="rounded-none border-0"
                albumArtMode={albumArtMode}
              />
            )}
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col gap-3">
          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="flex flex-col gap-2.5 max-w-xl">
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Playlist name"
                autoFocus
                className="bg-[var(--rp-bg)] border border-white/20 rounded-md px-3 py-2 text-lg font-display font-semibold text-[var(--rp-text)] focus:outline-none focus:border-[#FA243C]"
              />
              <input
                type="text"
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                placeholder="Optional description"
                className="bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-md px-3 py-1.5 text-sm text-[var(--rp-text)] focus:outline-none focus:border-[#FA243C]"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                  Save Details
                </button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] text-[var(--rp-text)] hover:text-[var(--rp-text)] transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center gap-2 text-xs text-[var(--rp-muted)]">
                <span>Custom Playlist</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{playlistTracks.length} {playlistTracks.length === 1 ? 'track' : 'tracks'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{formatDuration(totalDuration)}</span>
              </div>

              <div className="flex items-center gap-3">
                <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-[var(--rp-text)] truncate">
                  {playlist.name}
                </h1>
                <button
                  type="button"
                  onClick={handleStartEdit}
                  aria-label="Rename playlist"
                  title="Edit playlist name and description"
                  className="p-1.5 rounded-md text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-white/5 transition-colors shrink-0"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>

              {playlist.description && (
                <p className="text-sm text-[var(--rp-muted)] max-w-2xl">
                  {playlist.description}
                </p>
              )}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              disabled={orderedIds.length === 0}
              onClick={() => onPlayTrack(orderedIds[0], orderedIds)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Playlist
            </button>

            <button
              type="button"
              disabled={orderedIds.length < 2}
              onClick={() => onShufflePlaylist(orderedIds)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Shuffle
            </button>

            <button
              type="button"
              onClick={onOpenAddTracksModal}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
            >
              <ListPlus className="w-3.5 h-3.5" />
              Add from Library
            </button>

            <button
              type="button"
              onClick={() => onImportFilesToPlaylist(playlist.id)}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Add Local Files
            </button>

            {confirmDelete ? (
              <div className="flex items-center gap-1.5 ml-auto">
                <button
                  type="button"
                  onClick={() => onDeletePlaylist(playlist.id)}
                  className="px-3 py-2 text-xs font-medium rounded-md bg-[#DC2626] text-white hover:bg-[#b91c1c] transition-colors whitespace-nowrap shrink-0"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] text-[var(--rp-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md text-[var(--rp-muted)] hover:text-[#ef4444] hover:bg-white/5 transition-colors ml-auto whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Playlist
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Playlist Tracks List with Drag & Drop + Step Reordering */}
      {playlistTracks.length === 0 ? (
        <div className="py-16 px-6 rounded-lg border border-dashed border-[var(--rp-border)] bg-[var(--rp-surface)]/60 flex flex-col items-center text-center gap-3">
          <p className="text-base font-display font-semibold text-[var(--rp-text)]">
            This playlist has no tracks yet
          </p>
          <p className="text-sm text-[var(--rp-muted)] max-w-md">
            Add tracks from your offline library or import MP3, FLAC, WAV, OGG, or M4A audio files directly into this playlist.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenAddTracksModal}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] transition-colors whitespace-nowrap shrink-0"
            >
              <ListPlus className="w-4 h-4" />
              Add from Library
            </button>
            <button
              type="button"
              onClick={() => onImportFilesToPlaylist(playlist.id)}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:bg-[#2A2E37] transition-colors whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              Import Audio Files
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 md:px-3 pb-2.5 text-xs text-[var(--rp-muted)] border-b border-[var(--rp-border)]">
            <span>
              {canManualReorder
                ? 'Drag handles or use arrow buttons to reorder songs'
                : 'Switch Sort order back to Default to drag-reorder'}
            </span>
            <SortOrderMenu
              sortKey={sortKey}
              sortDirection={sortDirection}
              onSelectSortKey={setSortKey}
              onSelectDirection={setSortDirection}
            />
          </div>

          <div className="divide-y divide-[var(--rp-border)]">
            {playlistTracks.map(({ track, index }) => {
              const isCurrent = track.id === currentTrackId;
              const isDragged = dragIndex === index;
              const isDropTarget = dropIndex === index && dragIndex !== null && dragIndex !== index;

              return (
                <div
                  key={`${track.id}-${index}`}
                  draggable={canManualReorder}
                  onDragStart={(e) => {
                    if (!canManualReorder) return;
                    setDragIndex(index);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', String(index));
                  }}
                  onDragOver={(e) => {
                    if (!canManualReorder) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dropIndex !== index) {
                      setDropIndex(index);
                    }
                  }}
                  onDragLeave={() => {
                    if (dropIndex === index) setDropIndex(null);
                  }}
                  onDrop={(e) => {
                    if (!canManualReorder) return;
                    e.preventDefault();
                    handleDrop(index);
                  }}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                  className={`group flex items-center gap-3 px-3 py-2.5 transition-colors ${
                    isDropTarget ? 'border-t-2 border-t-[var(--rp-accent)]' : ''
                  } ${isDragged ? 'opacity-40 bg-[var(--rp-surface-2)]' : ''} ${
                    isCurrent ? 'bg-[var(--rp-surface-2)]' : 'hover:bg-[var(--rp-surface)]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={!canManualReorder}
                    aria-label={`Drag to reorder ${track.title}`}
                    className="p-1 text-[#6F7583] hover:text-[var(--rp-text)] disabled:opacity-25 disabled:cursor-default cursor-grab active:cursor-grabbing shrink-0"
                  >
                    <GripVertical className="w-4 h-4" />
                  </button>

                  <span className="font-mono text-xs text-[var(--rp-muted)] w-6 text-right shrink-0">
                    {index + 1}
                  </span>

                  {albumArtMode !== 'hidden' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isCurrent) onTogglePlayPause();
                        else onPlayTrack(track.id, orderedIds);
                      }}
                      aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                      className="relative shrink-0 group/cover"
                    >
                      <CoverArt
                        src={track.coverUrl}
                        alt={track.title}
                        size="xs"
                        albumArtMode={albumArtMode}
                      />
                      <div
                        className={`absolute inset-0 rounded bg-black/55 flex items-center justify-center transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        {isCurrent && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 text-[var(--rp-accent)] fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 text-[var(--rp-text)] fill-current ml-0.5" />
                        )}
                      </div>
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onPlayTrack(track.id, orderedIds)}
                      className={`block text-left text-sm font-medium truncate w-full ${
                        isCurrent ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-text)]'
                      }`}
                    >
                      {track.title}
                    </button>
                    <p className="text-xs text-[var(--rp-muted)] truncate">
                      {track.artist} · {track.album}
                    </p>
                  </div>

                  <span className="hidden sm:inline font-mono text-xs text-[var(--rp-muted)] shrink-0">
                    {track.format}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!canManualReorder || index === 0}
                      onClick={() => onReorderTracks(playlist.id, index, index - 1)}
                      aria-label={`Move ${track.title} up`}
                      title="Move up"
                      className="p-1.5 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!canManualReorder || index === playlistTracks.length - 1}
                      onClick={() => onReorderTracks(playlist.id, index, index + 1)}
                      aria-label={`Move ${track.title} down`}
                      title="Move down"
                      className="p-1.5 rounded text-[var(--rp-muted)] hover:text-[var(--rp-text)] hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(track.id)}
                    aria-label={track.favorite ? 'Remove from favorites' : 'Add to favorites'}
                    className={`p-1.5 rounded transition-colors shrink-0 ${
                      track.favorite
                        ? 'text-[var(--rp-accent)]'
                        : 'text-[var(--rp-muted)] hover:text-[var(--rp-text)]'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${track.favorite ? 'fill-current' : ''}`} />
                  </button>

                  <span className="font-mono text-xs text-[var(--rp-muted)] w-11 text-right shrink-0">
                    {formatDuration(track.duration)}
                  </span>

                  <button
                    type="button"
                    onClick={() => onRemoveTrackFromPlaylist(playlist.id, index)}
                    aria-label={`Remove ${track.title} from playlist`}
                    title="Remove from playlist"
                    className="p-1.5 rounded text-[var(--rp-muted)] hover:text-[#ef4444] hover:bg-white/10 transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
