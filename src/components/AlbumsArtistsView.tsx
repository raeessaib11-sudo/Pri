import React from 'react';
import { ArrowLeft, Play, User } from 'lucide-react';
import type { Track } from '../types/audio';
import { formatDuration } from '../utils/formatters';
import { CoverArt } from './CoverArt';

interface AlbumsViewProps {
  tracks: Track[];
  selectedAlbum: string | null;
  onSelectAlbum: (album: string | null) => void;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  currentTrackId: string | null;
}

export const AlbumsView: React.FC<AlbumsViewProps> = ({
  tracks,
  selectedAlbum,
  onSelectAlbum,
  onPlayTrack,
  currentTrackId,
}) => {
  const albumMap = new Map<
    string,
    { name: string; artist: string; coverUrl?: string; tracks: Track[] }
  >();

  for (const track of tracks) {
    const key = track.album || 'Local Library';
    const existing = albumMap.get(key);
    if (existing) {
      existing.tracks.push(track);
      if (!existing.coverUrl && track.coverUrl) {
        existing.coverUrl = track.coverUrl;
      }
    } else {
      albumMap.set(key, {
        name: key,
        artist: track.artist,
        coverUrl: track.coverUrl,
        tracks: [track],
      });
    }
  }

  const albums = Array.from(albumMap.values()).sort((a, b) => a.name.localeCompare(b.name));

  if (selectedAlbum && albumMap.has(selectedAlbum)) {
    const album = albumMap.get(selectedAlbum)!;
    const sortedTracks = [...album.tracks].sort(
      (a, b) => (a.trackNumber || 999) - (b.trackNumber || 999) || a.title.localeCompare(b.title)
    );
    const queueIds = sortedTracks.map((t) => t.id);
    const totalDur = sortedTracks.reduce((acc, t) => acc + t.duration, 0);

    return (
      <div className="flex flex-col gap-6">
        <button
          type="button"
          onClick={() => onSelectAlbum(null)}
          className="self-start flex items-center gap-1.5 text-xs font-medium text-[#9BA1AD] hover:text-[#F4F4F0] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Albums
        </button>

        <div className="flex flex-col sm:flex-row sm:items-end gap-5 pb-6 border-b border-white/10">
          <CoverArt src={album.coverUrl} alt={album.name} size="lg" className="w-32 h-32" />
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className="text-xs text-[#9BA1AD]">
              <span>{album.artist}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{sortedTracks.length} tracks</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="font-mono">{formatDuration(totalDur)}</span>
            </div>
            <h2 className="text-2xl font-display font-bold text-[#F4F4F0] truncate">
              {album.name}
            </h2>
            <button
              type="button"
              onClick={() => onPlayTrack(queueIds[0], queueIds)}
              className="self-start mt-1 flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#E86A33] text-[#111214] hover:bg-[#f07b47] transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Album
            </button>
          </div>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {sortedTracks.map((track, idx) => {
            const isCurrent = track.id === currentTrackId;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onPlayTrack(track.id, queueIds)}
                className={`w-full flex items-center gap-4 px-3 py-2.5 text-left transition-colors ${
                  isCurrent ? 'bg-[#E86A33]/10' : 'hover:bg-white/[0.04]'
                }`}
              >
                <span className="font-mono text-xs text-[#8D93A0] w-6 text-right shrink-0">
                  {track.trackNumber > 0 ? track.trackNumber : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium truncate ${isCurrent ? 'text-[#E86A33]' : 'text-[#F4F4F0]'}`}>
                    {track.title}
                  </p>
                  <p className="text-xs text-[#9BA1AD] truncate">
                    {track.artist} · {track.format}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#9BA1AD] shrink-0">
                  {formatDuration(track.duration)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
      {albums.map((album) => {
        const queueIds = album.tracks.map((t) => t.id);
        return (
          <div key={album.name} className="group flex flex-col gap-2.5">
            <div className="relative">
              <button
                type="button"
                onClick={() => onSelectAlbum(album.name)}
                className="w-full block text-left"
              >
                <CoverArt src={album.coverUrl} alt={album.name} size="xl" />
              </button>
              <button
                type="button"
                onClick={() => onPlayTrack(queueIds[0], queueIds)}
                aria-label={`Play album ${album.name}`}
                className="absolute bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-[#E86A33] text-[#111214] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current ml-0.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => onSelectAlbum(album.name)}
              className="text-left min-w-0"
            >
              <p className="text-sm font-medium text-[#F4F4F0] truncate">
                {album.name}
              </p>
              <p className="text-xs text-[#9BA1AD] truncate">
                {album.artist} · {album.tracks.length} {album.tracks.length === 1 ? 'track' : 'tracks'}
              </p>
            </button>
          </div>
        );
      })}
    </div>
  );
};

interface ArtistsViewProps {
  tracks: Track[];
  selectedArtist: string | null;
  onSelectArtist: (artist: string | null) => void;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  currentTrackId: string | null;
}

export const ArtistsView: React.FC<ArtistsViewProps> = ({
  tracks,
  selectedArtist,
  onSelectArtist,
  onPlayTrack,
  currentTrackId,
}) => {
  const artistMap = new Map<string, Track[]>();
  for (const track of tracks) {
    const key = track.artist || 'Unknown Artist';
    const list = artistMap.get(key) || [];
    list.push(track);
    artistMap.set(key, list);
  }

  const artists = Array.from(artistMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

  if (selectedArtist && artistMap.has(selectedArtist)) {
    const artistTracks = artistMap.get(selectedArtist)!;
    const queueIds = artistTracks.map((t) => t.id);

    return (
      <div className="flex flex-col gap-5">
        <button
          type="button"
          onClick={() => onSelectArtist(null)}
          className="self-start flex items-center gap-1.5 text-xs font-medium text-[#9BA1AD] hover:text-[#F4F4F0] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All Artists
        </button>

        <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-display font-bold text-[#F4F4F0]">
              {selectedArtist}
            </h2>
            <p className="text-xs text-[#9BA1AD] tabular-nums mt-1">
              {artistTracks.length} {artistTracks.length === 1 ? 'track' : 'tracks'} in offline library
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPlayTrack(queueIds[0], queueIds)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-[#E86A33] text-[#111214] hover:bg-[#f07b47] transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play All
          </button>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {artistTracks.map((track) => {
            const isCurrent = track.id === currentTrackId;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onPlayTrack(track.id, queueIds)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
                  isCurrent ? 'bg-[#E86A33]/10' : 'hover:bg-white/[0.04]'
                }`}
              >
                <CoverArt src={track.coverUrl} alt={track.title} size="xs" />
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium truncate ${isCurrent ? 'text-[#E86A33]' : 'text-[#F4F4F0]'}`}>
                    {track.title}
                  </p>
                  <p className="text-xs text-[#9BA1AD] truncate">
                    {track.album} · {track.format}
                  </p>
                </div>
                <span className="font-mono text-xs text-[#9BA1AD] shrink-0">
                  {formatDuration(track.duration)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {artists.map(([name, artistTracks]) => {
        const cover = artistTracks.find((t) => t.coverUrl)?.coverUrl;
        const totalDur = artistTracks.reduce((acc, t) => acc + t.duration, 0);
        return (
          <button
            key={name}
            type="button"
            onClick={() => onSelectArtist(name)}
            className="flex items-center gap-3.5 p-3 rounded-lg bg-[#181A1E] border border-white/10 hover:border-white/20 hover:bg-[#1E2127] text-left transition-colors"
          >
            {cover ? (
              <CoverArt src={cover} alt={name} size="md" />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-[#22252C] border border-white/10 flex items-center justify-center text-[#8D93A0] shrink-0">
                <User className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#F4F4F0] truncate">{name}</p>
              <p className="text-xs text-[#9BA1AD] mt-0.5 tabular-nums">
                {artistTracks.length} {artistTracks.length === 1 ? 'track' : 'tracks'} · {formatDuration(totalDur)}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};
