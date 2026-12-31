import type { Track } from '../types/audio';

export interface ParsedAudioMeta {
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  composer?: string;
  albumArtist?: string;
  trackNumber: number;
  coverUrl?: string;
}

function readSynchsafeInt(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  );
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) >>> 0) +
    (bytes[offset + 1] << 16) +
    (bytes[offset + 2] << 8) +
    bytes[offset + 3]
  );
}

function decodeTextFrame(data: Uint8Array): string {
  if (data.length === 0) return '';
  const encoding = data[0];
  const payload = data.slice(1);
  try {
    if (encoding === 0) {
      return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 1) {
      return new TextDecoder('utf-16').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(payload).replace(/\0/g, '').trim();
    }
    return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return new TextDecoder('utf-8', { fatal: false }).decode(payload).replace(/\0/g, '').trim();
  }
}

function uint8ToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function extractApicCover(data: Uint8Array): string | undefined {
  if (data.length < 10) return undefined;
  const encoding = data[0];
  let pos = 1;

  // Read MIME type (null-terminated ASCII)
  let mimeEnd = pos;
  while (mimeEnd < data.length && data[mimeEnd] !== 0) {
    mimeEnd++;
  }
  let mime = new TextDecoder('ascii').decode(data.slice(pos, mimeEnd)).trim() || 'image/jpeg';
  if (!mime.includes('/')) mime = `image/${mime}`;
  pos = mimeEnd + 1;

  if (pos >= data.length) return undefined;
  // Picture type byte
  pos += 1;

  // Description (null-terminated according to encoding)
  if (encoding === 1 || encoding === 2) {
    while (pos + 1 < data.length && !(data[pos] === 0 && data[pos + 1] === 0)) {
      pos += 2;
    }
    pos += 2;
  } else {
    while (pos < data.length && data[pos] !== 0) {
      pos++;
    }
    pos += 1;
  }

  if (pos >= data.length) return undefined;
  const imgBytes = data.slice(pos);
  if (imgBytes.length < 32) return undefined;
  return uint8ToDataUrl(imgBytes, mime);
}

function parseID3v2(buffer: ArrayBuffer): Partial<ParsedAudioMeta> {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 10) return {};
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return {};
  }

  const majorVersion = bytes[3];
  const flags = bytes[5];
  const tagSize = readSynchsafeInt(bytes, 6);
  const end = Math.min(bytes.length, 10 + tagSize);
  let pos = 10;

  // Skip extended header if present
  if ((flags & 0x40) !== 0 && pos + 4 <= end) {
    const extSize = majorVersion === 4 ? readSynchsafeInt(bytes, pos) : readUint32BE(bytes, pos);
    pos += extSize;
  }

  const result: Partial<ParsedAudioMeta> = {};

  if (majorVersion === 2) {
    // ID3v2.2 uses 6-byte frame headers
    while (pos + 6 <= end) {
      const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2]);
      if (id === '\0\0\0') break;
      const size = (bytes[pos + 3] << 16) | (bytes[pos + 4] << 8) | bytes[pos + 5];
      pos += 6;
      if (size <= 0 || pos + size > end) break;
      const frame = bytes.slice(pos, pos + size);
      if (id === 'TT2') result.title = decodeTextFrame(frame);
      else if (id === 'TP1') result.artist = decodeTextFrame(frame);
      else if (id === 'TAL') result.album = decodeTextFrame(frame);
      else if (id === 'TYE') result.year = decodeTextFrame(frame);
      else if (id === 'TCO') result.genre = decodeTextFrame(frame);
      else if (id === 'TCM') result.composer = decodeTextFrame(frame);
      else if (id === 'TP2') result.albumArtist = decodeTextFrame(frame);
      else if (id === 'TRK') {
        const num = parseInt(decodeTextFrame(frame).split('/')[0], 10);
        if (!Number.isNaN(num)) result.trackNumber = num;
      }
      pos += size;
    }
    return result;
  }

  // ID3v2.3 & ID3v2.4 use 10-byte frame headers
  while (pos + 10 <= end) {
    const id = String.fromCharCode(bytes[pos], bytes[pos + 1], bytes[pos + 2], bytes[pos + 3]);
    if (id === '\0\0\0\0' || !/^[A-Z0-9]{4}$/.test(id)) break;
    const size =
      majorVersion === 4 ? readSynchsafeInt(bytes, pos + 4) : readUint32BE(bytes, pos + 4);
    pos += 10;
    if (size <= 0 || pos + size > end) break;
    const frame = bytes.slice(pos, pos + size);

    if (id === 'TIT2') result.title = decodeTextFrame(frame);
    else if (id === 'TPE1') result.artist = decodeTextFrame(frame);
    else if (id === 'TALB') result.album = decodeTextFrame(frame);
    else if (id === 'TCON') result.genre = decodeTextFrame(frame).replace(/^\(\d+\)/, '').trim();
    else if (id === 'TCOM') result.composer = decodeTextFrame(frame);
    else if (id === 'TPE2') result.albumArtist = decodeTextFrame(frame);
    else if (id === 'TYER' || id === 'TDRC') {
      const y = decodeTextFrame(frame).slice(0, 4);
      if (y) result.year = y;
    } else if (id === 'TRCK') {
      const num = parseInt(decodeTextFrame(frame).split('/')[0], 10);
      if (!Number.isNaN(num)) result.trackNumber = num;
    } else if (id === 'APIC' && !result.coverUrl) {
      result.coverUrl = extractApicCover(frame);
    }

    pos += size;
  }

  return result;
}

function parseFlacMetadata(buffer: ArrayBuffer): Partial<ParsedAudioMeta> {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 8) return {};
  if (
    bytes[0] !== 0x66 ||
    bytes[1] !== 0x4c ||
    bytes[2] !== 0x61 ||
    bytes[3] !== 0x43
  ) {
    return {};
  }

  const result: Partial<ParsedAudioMeta> = {};
  let pos = 4;

  while (pos + 4 <= bytes.length) {
    const header = bytes[pos];
    const isLast = (header & 0x80) !== 0;
    const blockType = header & 0x7f;
    const length = (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3];
    pos += 4;
    if (pos + length > bytes.length) break;

    if (blockType === 4) {
      // VORBIS_COMMENT
      const view = new DataView(bytes.buffer, bytes.byteOffset + pos, length);
      let offset = 0;
      if (offset + 4 <= length) {
        const vendorLen = view.getUint32(offset, true);
        offset += 4 + vendorLen;
        if (offset + 4 <= length) {
          const count = view.getUint32(offset, true);
          offset += 4;
          const decoder = new TextDecoder('utf-8');
          for (let i = 0; i < count && offset + 4 <= length; i++) {
            const commentLen = view.getUint32(offset, true);
            offset += 4;
            if (offset + commentLen > length) break;
            const text = decoder.decode(bytes.subarray(pos + offset, pos + offset + commentLen));
            offset += commentLen;
            const eqIdx = text.indexOf('=');
            if (eqIdx > 0) {
              const key = text.slice(0, eqIdx).toUpperCase();
              const val = text.slice(eqIdx + 1).trim();
              if (key === 'TITLE') result.title = val;
              else if (key === 'ARTIST') result.artist = val;
              else if (key === 'ALBUM') result.album = val;
              else if (key === 'GENRE') result.genre = val;
              else if (key === 'COMPOSER') result.composer = val;
              else if (key === 'ALBUMARTIST' || key === 'ALBUM ARTIST') result.albumArtist = val;
              else if (key === 'DATE' || key === 'YEAR') result.year = val.slice(0, 4);
              else if (key === 'TRACKNUMBER') {
                const n = parseInt(val.split('/')[0], 10);
                if (!Number.isNaN(n)) result.trackNumber = n;
              }
            }
          }
        }
      }
    } else if (blockType === 6 && !result.coverUrl) {
      // PICTURE block
      const view = new DataView(bytes.buffer, bytes.byteOffset + pos, length);
      let offset = 4; // skip picture type
      if (offset + 4 <= length) {
        const mimeLen = view.getUint32(offset, false);
        offset += 4;
        const mime = new TextDecoder('ascii').decode(
          bytes.subarray(pos + offset, pos + offset + mimeLen)
        );
        offset += mimeLen;
        if (offset + 4 <= length) {
          const descLen = view.getUint32(offset, false);
          offset += 4 + descLen + 16; // skip width, height, depth, colors
          if (offset + 4 <= length) {
            const picLen = view.getUint32(offset, false);
            offset += 4;
            if (offset + picLen <= length && picLen > 32) {
              result.coverUrl = uint8ToDataUrl(
                bytes.subarray(pos + offset, pos + offset + picLen),
                mime || 'image/jpeg'
              );
            }
          }
        }
      }
    }

    pos += length;
    if (isLast) break;
  }

  return result;
}

function parseFilenameFallback(fileName: string): {
  title: string;
  artist: string;
  trackNumber: number;
} {
  const base = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  let trackNumber = 0;
  let cleaned = base;

  const trackPrefixMatch = cleaned.match(/^(\d{1,3})\s*[-.\s]\s*(.+)$/);
  if (trackPrefixMatch) {
    trackNumber = parseInt(trackPrefixMatch[1], 10) || 0;
    cleaned = trackPrefixMatch[2].trim();
  }

  const dashSplit = cleaned.split(/\s+-\s+/);
  if (dashSplit.length >= 2) {
    return {
      artist: dashSplit[0].trim() || 'Unknown Artist',
      title: dashSplit.slice(1).join(' - ').trim() || cleaned,
      trackNumber,
    };
  }

  return {
    artist: 'Unknown Artist',
    title: cleaned || 'Untitled Track',
    trackNumber,
  };
}

export function extractWaveformFromBuffer(audioBuffer: AudioBuffer, bars = 80): number[] {
  const channel = audioBuffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / bars));
  const peaks: number[] = [];

  for (let i = 0; i < bars; i++) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let maxAmp = 0;
    const step = Math.max(1, Math.floor((end - start) / 64));
    for (let j = start; j < end; j += step) {
      const amp = Math.abs(channel[j]);
      if (amp > maxAmp) maxAmp = amp;
    }
    peaks.push(maxAmp);
  }

  const maxPeak = Math.max(...peaks, 0.01);
  return peaks.map((p) => Math.max(0.08, Math.min(1, Number((p / maxPeak).toFixed(3)))));
}

export function createDeterministicWaveform(seed: string, bars = 80): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const normalized = ((hash >>> 0) % 1000) / 1000;
    const envelope = Math.sin((i / bars) * Math.PI) * 0.45 + 0.45;
    out.push(Number(Math.max(0.12, Math.min(0.98, normalized * 0.5 + envelope * 0.5)).toFixed(3)));
  }
  return out;
}

async function probeDurationViaAudioElement(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.preload = 'metadata';
    const cleanup = () => URL.revokeObjectURL(url);

    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

export async function parseAudioFileToTrack(
  file: File,
  sharedDecodeCtx?: AudioContext
): Promise<Track> {
  const ext = (file.name.split('.').pop() || 'AUDIO').toUpperCase();
  const headerSlice = await file.slice(0, Math.min(file.size, 2 * 1024 * 1024)).arrayBuffer();

  const id3 = parseID3v2(headerSlice);
  const flac = ext === 'FLAC' ? parseFlacMetadata(headerSlice) : {};
  const fallback = parseFilenameFallback(file.name);

  let duration = 0;
  let sampleRate: number | undefined;
  let waveform: number[] | null = null;

  try {
    const ctx = sharedDecodeCtx || new AudioContext();
    const fullBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(fullBuffer.slice(0));
    duration = decoded.duration;
    sampleRate = decoded.sampleRate;
    waveform = extractWaveformFromBuffer(decoded, 80);
    if (!sharedDecodeCtx) {
      await ctx.close();
    }
  } catch {
    duration = await probeDurationViaAudioElement(file);
  }

  if (!waveform) {
    waveform = createDeterministicWaveform(file.name + file.size, 80);
  }

  const bitrate =
    duration > 0 ? Math.round((file.size * 8) / duration / 1000) : undefined;

  const track: Track = {
    id: crypto.randomUUID(),
    title: flac.title || id3.title || fallback.title,
    artist: flac.artist || id3.artist || fallback.artist,
    album: flac.album || id3.album || 'Local Library',
    genre: flac.genre || id3.genre || 'Audio',
    year: flac.year || id3.year || '',
    composer: flac.composer || id3.composer || undefined,
    albumArtist: flac.albumArtist || id3.albumArtist || undefined,
    trackNumber: flac.trackNumber || id3.trackNumber || fallback.trackNumber || 0,
    duration,
    fileSize: file.size,
    format: ext,
    sampleRate,
    bitrate,
    coverUrl: flac.coverUrl || id3.coverUrl,
    waveform,
    favorite: false,
    playCount: 0,
    addedAt: Date.now(),
    modifiedAt: file.lastModified || Date.now(),
    isBuiltIn: false,
  };

  return track;
}
