import React, { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  Pause,
  Play,
  Search,
  WifiOff,
} from 'lucide-react';
import type { Track } from '../types/audio';
import { createDeterministicWaveform } from '../utils/id3Parser';
import { formatDuration } from '../utils/formatters';
import { CoverArt } from './CoverArt';

export interface OnlineTrackCandidate {
  id: string;
  identifier: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  mp3Url: string;
  coverUrl?: string;
}

interface OnlineMusicTabProps {
  isOnline: boolean;
  downloadedSourceUrls: Set<string>;
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayStream: (track: Track, streamUrl: string) => void;
  onTogglePlayPause: () => void;
  onDownloadMp3: (candidate: OnlineTrackCandidate) => Promise<void>;
  onOpenDownloadsTab: () => void;
}

const QUICK_TOPICS = ['Lo-Fi Beats', 'Acoustic Guitar', 'Ambient Synth', 'Jazz Piano'];

export const OnlineMusicTab: React.FC<OnlineMusicTabProps> = ({
  isOnline,
  downloadedSourceUrls,
  currentTrackId,
  isPlaying,
  onPlayStream,
  onTogglePlayPause,
  onDownloadMp3,
  onOpenDownloadsTab,
}) => {
  const [query, setQuery] = useState('');
  const [directUrl, setDirectUrl] = useState('');
  const [results, setResults] = useState<OnlineTrackCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = async (searchTerm: string) => {
    const trimmed = searchTerm.trim();
    if (!trimmed) return;
    if (!isOnline) {
      setErrorMsg('You are currently offline. Switch to Offline Downloaded or All Songs.');
      return;
    }

    setIsSearching(true);
    setErrorMsg(null);
    setHasSearched(true);

    try {
      const apiQuery = encodeURIComponent(
        `(${trimmed}) AND mediatype:(audio) AND format:(VBR MP3)`
      );
      const res = await fetch(
        `https://archive.org/advancedsearch.php?q=${apiQuery}&fl[]=identifier,title,creator&rows=12&page=1&output=json`
      );
      if (!res.ok) throw new Error('Search request failed');
      const data = (await res.json()) as {
        response?: { docs?: Array<{ identifier: string; title?: string; creator?: string | string[] }> };
      };
      const docs = data.response?.docs || [];

      const resolved: OnlineTrackCandidate[] = [];
      await Promise.all(
        docs.slice(0, 8).map(async (doc) => {
          try {
            const metaRes = await fetch(`https://archive.org/metadata/${doc.identifier}/files`);
            if (!metaRes.ok) return;
            const metaJson = (await metaRes.json()) as {
              result?: Array<{ name: string; format?: string; length?: string }>;
            };
            const mp3File = (metaJson.result || []).find(
              (f) => f.name.toLowerCase().endsWith('.mp3') && !f.name.includes('_64kb')
            );
            if (!mp3File) return;

            const creator = Array.isArray(doc.creator)
              ? doc.creator[0]
              : doc.creator || 'Internet Archive Audio';
            const parsedLen = mp3File.length ? parseFloat(mp3File.length) : 0;

            resolved.push({
              id: `online-${doc.identifier}`,
              identifier: doc.identifier,
              title: doc.title || mp3File.name.replace(/\.mp3$/i, ''),
              artist: creator || 'Public Audio',
              album: 'Online MP3 Library',
              duration: Number.isFinite(parsedLen) ? parsedLen : 0,
              mp3Url: `https://archive.org/download/${doc.identifier}/${encodeURIComponent(mp3File.name)}`,
              coverUrl: `https://archive.org/services/img/${doc.identifier}`,
            });
          } catch {
            // Skip individual metadata failure
          }
        })
      );

      setResults(resolved);
      if (resolved.length === 0) {
        setErrorMsg('No direct MP3 files matched that query. Try another keyword or open YouTube Music below.');
      }
    } catch {
      setErrorMsg('Could not reach online audio catalog. Check your internet connection or download a direct MP3 URL.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleDirectUrlDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = directUrl.trim();
    if (!url) return;
    if (!isOnline) {
      setErrorMsg('You are offline. Connect to download audio files.');
      return;
    }

    const fileName = url.split('/').pop()?.split('?')[0] || 'Downloaded Track.mp3';
    const candidate: OnlineTrackCandidate = {
      id: `url-${btoa(url).slice(0, 12)}`,
      identifier: 'direct',
      title: decodeURIComponent(fileName.replace(/\.[^/.]+$/, '')),
      artist: 'Online Download',
      album: 'Offline Downloaded',
      duration: 0,
      mp3Url: url,
    };

    setDownloadingIds((prev) => new Set(prev).add(candidate.id));
    setErrorMsg(null);
    try {
      await onDownloadMp3(candidate);
      setDirectUrl('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Download failed. Ensure the audio URL allows browser downloads (CORS).'
      );
    } finally {
      setDownloadingIds((prev) => {
        const next = new Set(prev);
        next.delete(candidate.id);
        return next;
      });
    }
  };

  const handleCandidateDownload = async (candidate: OnlineTrackCandidate) => {
    setDownloadingIds((prev) => new Set(prev).add(candidate.id));
    setErrorMsg(null);
    try {
      await onDownloadMp3(candidate);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to download this MP3 file.'
      );
    } finally {
      setDownloadingIds((prev) => {
        const next = new Set(prev);
        next.delete(candidate.id);
        return next;
      });
    }
  };

  const youtubeMusicHref = `https://music.youtube.com/search?q=${encodeURIComponent(
    query.trim() || 'trending music'
  )}`;

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Search */}
      <div className="p-4 md:p-5 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-display font-bold text-[var(--rp-text)]">
              Online Music &amp; MP3 Downloader
            </h2>
            <p className="text-xs text-[var(--rp-muted)] mt-0.5">
              Stream open-access MP3s and tap the Download MP3 icon to save songs to your Offline Downloaded tab, or open YouTube Music.
            </p>
          </div>
          <a
            href={youtubeMusicHref}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start sm:self-auto flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-md bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
            Open YouTube Music
          </a>
        </div>

        {!isOnline && (
          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-accent)]/40 text-xs text-[var(--rp-text)]">
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 text-[var(--rp-accent)] shrink-0" />
              You are offline. Play your saved songs in Offline Downloaded.
            </span>
            <button
              type="button"
              onClick={onOpenDownloadsTab}
              className="text-[var(--rp-accent)] font-semibold whitespace-nowrap"
            >
              View Offline Songs
            </button>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--rp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search online songs or genres..."
              className="w-full min-h-[44px] bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-lg pl-9 pr-3 py-2 text-sm text-[var(--rp-text)] placeholder:text-[#666C7A] focus:outline-none focus:border-[#FA243C]"
            />
          </div>
          <button
            type="submit"
            disabled={isSearching || !query.trim()}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {/* Quick Topic Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--rp-muted)]">Try:</span>
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setQuery(topic);
                runSearch(topic);
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:border-[var(--rp-accent)] transition-colors"
            >
              {topic}
            </button>
          ))}
        </div>

        {/* Direct Audio URL Downloader */}
        <form
          onSubmit={handleDirectUrlDownload}
          className="pt-3 border-t border-[var(--rp-border)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="relative flex-1">
            <Link2 className="w-4 h-4 text-[var(--rp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={directUrl}
              onChange={(e) => setDirectUrl(e.target.value)}
              placeholder="Or paste a direct MP3 / audio link to save offline..."
              className="w-full min-h-[40px] bg-[var(--rp-bg)] border border-[var(--rp-border)] rounded-lg pl-9 pr-3 py-1.5 text-xs text-[var(--rp-text)] placeholder:text-[var(--rp-muted)] focus:outline-none focus:border-[var(--rp-accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={!directUrl.trim()}
            className="min-h-[40px] flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:opacity-90 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[var(--rp-accent)]" />
            Download MP3
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="px-4 py-3 rounded-xl bg-[var(--rp-surface-2)] border border-[#ef4444]/30 text-xs text-[#ef4444]">
          {errorMsg}
        </div>
      )}

      {/* Results List */}
      {isSearching ? (
        <div className="flex flex-col gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-[var(--rp-surface-2)] animate-pulse" />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="divide-y divide-[var(--rp-border)] rounded-xl bg-[var(--rp-surface)] border border-[var(--rp-border)] overflow-hidden">
          {results.map((item) => {
            const isCurrent = currentTrackId === item.id;
            const isDownloaded = downloadedSourceUrls.has(item.mp3Url);
            const isDownloading = downloadingIds.has(item.id);

            return (
              <div
                key={item.id}
                className={`flex items-center gap-3 px-3.5 py-3 transition-colors ${
                  isCurrent ? 'bg-[var(--rp-surface-2)]' : 'hover:bg-[var(--rp-surface-2)]/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isCurrent) {
                      onTogglePlayPause();
                    } else {
                      const previewTrack: Track = {
                        id: item.id,
                        title: item.title,
                        artist: item.artist,
                        album: item.album,
                        genre: 'Online MP3',
                        year: '',
                        trackNumber: 0,
                        duration: item.duration,
                        fileSize: 0,
                        format: 'MP3',
                        coverUrl: item.coverUrl,
                        waveform: createDeterministicWaveform(item.id, 80),
                        favorite: false,
                        playCount: 0,
                        addedAt: Date.now(),
                        sourceUrl: item.mp3Url,
                      };
                      onPlayStream(previewTrack, item.mp3Url);
                    }
                  }}
                  aria-label={isCurrent && isPlaying ? `Pause ${item.title}` : `Play ${item.title}`}
                  className="relative shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center"
                >
                  <CoverArt src={item.coverUrl} alt={item.title} size="sm" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/45 rounded-md">
                    {isCurrent && isPlaying ? (
                      <Pause className="w-4 h-4 text-[var(--rp-accent)] fill-current" />
                    ) : (
                      <Play className="w-4 h-4 text-[var(--rp-text)] fill-current ml-0.5" />
                    )}
                  </div>
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      isCurrent ? 'text-[var(--rp-accent)]' : 'text-[var(--rp-text)]'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="text-xs text-[var(--rp-muted)] truncate">
                    {item.artist}
                    {item.duration > 0 ? ` · ${formatDuration(item.duration)}` : ''}
                    {' · MP3'}
                  </p>
                </div>

                {isDownloaded ? (
                  <button
                    type="button"
                    onClick={onOpenDownloadsTab}
                    className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-[var(--rp-surface-2)] border border-[var(--rp-accent)]/40 text-[var(--rp-accent)] whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Saved
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={isDownloading}
                    onClick={() => handleCandidateDownload(item)}
                    aria-label={`Download ${item.title} MP3`}
                    title="Download MP3 for offline playback"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-lg bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:bg-[#ff3b52] disabled:opacity-60 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    {isDownloading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                      {isDownloading ? 'Saving...' : 'Download MP3'}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        !hasSearched && (
          <div className="py-12 px-6 rounded-xl border border-dashed border-[var(--rp-border)] bg-[var(--rp-surface)]/60 text-center flex flex-col items-center gap-2">
            <p className="text-sm font-semibold text-[var(--rp-text)]">
              Search online music or pick a quick genre above
            </p>
            <p className="text-xs text-[var(--rp-muted)] max-w-md">
              Tap the Download MP3 icon on any result to store the audio file offline in your Offline Downloaded tab.
            </p>
          </div>
        )
      )}
    </div>
  );
};
