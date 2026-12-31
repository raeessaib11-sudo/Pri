import type { Track } from '../types/audio';
import { extractWaveformFromBuffer } from './id3Parser';

interface StudioPresetSpec {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  year: string;
  trackNumber: number;
  duration: number;
  coverUrl: string;
  rootHz: number;
  chords: number[][];
  tempoBpm: number;
  style: 'rhodes' | 'lofi' | 'analog' | 'piano';
}

const SAMPLE_SPECS: StudioPresetSpec[] = [
  {
    id: 'sample-solstice',
    title: 'Solstice Architecture',
    artist: 'Kaelen Vance',
    album: 'Travertine Sessions',
    genre: 'Ambient',
    year: '2026',
    trackNumber: 1,
    duration: 42,
    coverUrl: '/src/assets/images/album_cover_solstice_1797212838440.jpg',
    rootHz: 220,
    chords: [
      [220, 261.63, 329.63, 392.0],
      [174.61, 220, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 329.63],
    ],
    tempoBpm: 76,
    style: 'rhodes',
  },
  {
    id: 'sample-nocturne',
    title: 'Midnight Tape Drift',
    artist: 'Sora Takahashi',
    album: 'C60 Nocturnes',
    genre: 'Downtempo',
    year: '2026',
    trackNumber: 2,
    duration: 44,
    coverUrl: '/src/assets/images/album_cover_nocturne_1797212837772.jpg',
    rootHz: 146.83,
    chords: [
      [146.83, 220, 261.63, 349.23],
      [130.81, 196.0, 246.94, 329.63],
      [116.54, 174.61, 220, 293.66],
      [130.81, 196.0, 233.08, 293.66],
    ],
    tempoBpm: 84,
    style: 'lofi',
  },
  {
    id: 'sample-meridian',
    title: 'Tube Harmonics No. 4',
    artist: 'Elena Rostova',
    album: 'Anodized Studio',
    genre: 'Analog Electronic',
    year: '2025',
    trackNumber: 3,
    duration: 40,
    coverUrl: '/src/assets/images/album_cover_meridian_1797212838761.jpg',
    rootHz: 110,
    chords: [
      [110, 164.81, 220, 293.66],
      [130.81, 196.0, 246.94, 329.63],
      [98.0, 146.83, 196.0, 246.94],
      [110, 164.81, 220, 261.63],
    ],
    tempoBpm: 96,
    style: 'analog',
  },
  {
    id: 'sample-drift',
    title: 'Nordic Dawn Stillness',
    artist: 'Henrik Lind',
    album: 'Fjord Fieldworks',
    genre: 'Modern Classical',
    year: '2026',
    trackNumber: 4,
    duration: 46,
    coverUrl: '/src/assets/images/album_cover_drift_1797212837707.jpg',
    rootHz: 196.0,
    chords: [
      [196.0, 293.66, 392.0, 493.88],
      [164.81, 246.94, 329.63, 440.0],
      [146.83, 220.0, 293.66, 392.0],
      [130.81, 196.0, 261.63, 392.0],
    ],
    tempoBpm: 68,
    style: 'piano',
  },
];

function encodeWavFromAudioBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length;
  const bytesPerSample = 2;
  const dataSize = length * numChannels * bytesPerSample;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true);
  view.setUint16(32, numChannels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

async function synthesizeStudioTrack(spec: StudioPresetSpec): Promise<{
  track: Track;
  blob: Blob;
}> {
  const sampleRate = 22050;
  const totalSamples = spec.duration * sampleRate;
  const offline = new OfflineAudioContext(2, totalSamples, sampleRate);

  const master = offline.createGain();
  master.gain.setValueAtTime(0.001, 0);
  master.gain.linearRampToValueAtTime(0.75, 1.5);
  master.gain.setValueAtTime(0.75, spec.duration - 2.5);
  master.gain.linearRampToValueAtTime(0.0001, spec.duration);

  const lowpass = offline.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = spec.style === 'analog' ? 2800 : 3400;
  lowpass.Q.value = 0.7;

  // Stereo delay for ambient depth
  const delayL = offline.createDelay(1.0);
  const delayR = offline.createDelay(1.0);
  delayL.delayTime.value = 0.28;
  delayR.delayTime.value = 0.41;
  const feedbackL = offline.createGain();
  const feedbackR = offline.createGain();
  feedbackL.gain.value = 0.32;
  feedbackR.gain.value = 0.28;
  const wetGain = offline.createGain();
  wetGain.gain.value = 0.28;

  lowpass.connect(master);
  lowpass.connect(delayL);
  lowpass.connect(delayR);
  delayL.connect(feedbackL);
  feedbackL.connect(delayR);
  delayR.connect(feedbackR);
  feedbackR.connect(delayL);
  delayL.connect(wetGain);
  delayR.connect(wetGain);
  wetGain.connect(master);
  master.connect(offline.destination);

  const beatDur = 60 / spec.tempoBpm;
  const barDur = beatDur * 4;
  const totalBars = Math.floor(spec.duration / barDur);

  for (let bar = 0; bar < totalBars; bar++) {
    const chord = spec.chords[bar % spec.chords.length];
    const barStart = bar * barDur;

    // Warm pad / Rhodes chord
    chord.forEach((freq, idx) => {
      const osc = offline.createOscillator();
      const g = offline.createGain();
      const panner = offline.createStereoPanner();
      panner.pan.value = (idx - 1.5) * 0.25;

      osc.type =
        spec.style === 'analog'
          ? 'sawtooth'
          : spec.style === 'lofi'
          ? 'triangle'
          : 'sine';
      osc.frequency.setValueAtTime(freq, barStart);
      if (spec.style === 'lofi') {
        osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 7, barStart);
      }

      const peakGain = spec.style === 'analog' ? 0.055 : 0.095;
      g.gain.setValueAtTime(0.0001, barStart);
      g.gain.linearRampToValueAtTime(peakGain, barStart + (spec.style === 'piano' ? 0.06 : 0.45));
      g.gain.exponentialRampToValueAtTime(peakGain * 0.45, barStart + barDur * 0.85);
      g.gain.linearRampToValueAtTime(0.0001, barStart + barDur - 0.05);

      osc.connect(g);
      g.connect(panner);
      panner.connect(lowpass);
      osc.start(barStart);
      osc.stop(barStart + barDur);
    });

    // Sub bass note on root
    const bassOsc = offline.createOscillator();
    const bassGain = offline.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(chord[0] / 2, barStart);
    bassGain.gain.setValueAtTime(0.0001, barStart);
    bassGain.gain.linearRampToValueAtTime(0.18, barStart + 0.08);
    bassGain.gain.exponentialRampToValueAtTime(0.06, barStart + barDur * 0.9);
    bassGain.gain.linearRampToValueAtTime(0.0001, barStart + barDur);
    bassOsc.connect(bassGain);
    bassGain.connect(lowpass);
    bassOsc.start(barStart);
    bassOsc.stop(barStart + barDur);

    // Melodic arpeggio notes
    const steps = spec.style === 'analog' ? 8 : 4;
    for (let s = 0; s < steps; s++) {
      const noteTime = barStart + s * (barDur / steps);
      if (noteTime >= spec.duration - 0.5) break;
      const noteFreq = chord[(s + bar) % chord.length] * (s % 3 === 2 ? 2 : 1);
      const pluck = offline.createOscillator();
      const pluckGain = offline.createGain();
      const pan = offline.createStereoPanner();
      pan.pan.value = Math.sin(s * 1.4) * 0.45;

      pluck.type = spec.style === 'rhodes' ? 'sine' : 'triangle';
      pluck.frequency.setValueAtTime(noteFreq, noteTime);

      const amp = spec.style === 'piano' ? 0.09 : 0.065;
      pluckGain.gain.setValueAtTime(0.0001, noteTime);
      pluckGain.gain.linearRampToValueAtTime(amp, noteTime + 0.02);
      pluckGain.gain.exponentialRampToValueAtTime(0.0005, noteTime + (barDur / steps) * 1.2);

      pluck.connect(pluckGain);
      pluckGain.connect(pan);
      pan.connect(lowpass);
      pluck.start(noteTime);
      pluck.stop(noteTime + (barDur / steps) * 1.25);
    }

    // Soft rhythmic pulse on beats 1 & 3 for lofi / analog
    if (spec.style === 'lofi' || spec.style === 'analog') {
      for (let b = 0; b < 4; b++) {
        const kickTime = barStart + b * beatDur;
        if (kickTime >= spec.duration - 0.5) break;
        if (b === 0 || b === 2) {
          const kick = offline.createOscillator();
          const kGain = offline.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(115, kickTime);
          kick.frequency.exponentialRampToValueAtTime(42, kickTime + 0.14);
          kGain.gain.setValueAtTime(0.24, kickTime);
          kGain.gain.exponentialRampToValueAtTime(0.001, kickTime + 0.22);
          kick.connect(kGain);
          kGain.connect(master);
          kick.start(kickTime);
          kick.stop(kickTime + 0.25);
        }
      }
    }
  }

  const rendered = await offline.startRendering();
  const blob = encodeWavFromAudioBuffer(rendered);
  const waveform = extractWaveformFromBuffer(rendered, 80);

  const track: Track = {
    id: spec.id,
    title: spec.title,
    artist: spec.artist,
    album: spec.album,
    genre: spec.genre,
    year: spec.year,
    trackNumber: spec.trackNumber,
    duration: spec.duration,
    fileSize: blob.size,
    format: 'WAV',
    sampleRate,
    bitrate: Math.round((blob.size * 8) / spec.duration / 1000),
    coverUrl: spec.coverUrl,
    waveform,
    favorite: spec.trackNumber === 1,
    playCount: 0,
    addedAt: Date.now() - (5 - spec.trackNumber) * 60000,
    isBuiltIn: true,
  };

  return { track, blob };
}

export async function generateBuiltInStudioTracks(): Promise<
  Array<{ track: Track; blob: Blob }>
> {
  return Promise.all(SAMPLE_SPECS.map((spec) => synthesizeStudioTrack(spec)));
}
