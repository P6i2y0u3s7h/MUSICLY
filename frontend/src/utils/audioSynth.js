/**
 * Generates a real playable WAV Blob URL in-memory using a musical chord progression
 * so HTML5 Audio API playback, seeking, duration, and volume work reliably offline.
 */
const audioUrlCache = new Map();

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i += 1) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

export function getPlayableAudioUrl(trackId, rootFreq = 220, durationSec = 28) {
  if (audioUrlCache.has(trackId)) {
    return audioUrlCache.get(trackId);
  }

  if (typeof window === 'undefined') return '';

  const sampleRate = 22050;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  // RIFF WAV header
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  // Pleasant ambient synth chord progression (4 chords cycling every 4 seconds)
  const ratios = [1, 1.25, 1.5, 1.125];
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const chordIdx = Math.floor(t / 4) % ratios.length;
    const base = rootFreq * ratios[chordIdx];
    const barPos = t % 4;
    const env = Math.min(1, barPos * 3) * Math.min(1, (4 - barPos) * 2);
    const fadeOut = t > durationSec - 1.5 ? Math.max(0, (durationSec - t) / 1.5) : 1;

    const pad =
      Math.sin(2 * Math.PI * base * t) * 0.35 +
      Math.sin(2 * Math.PI * base * 1.25 * t) * 0.25 +
      Math.sin(2 * Math.PI * base * 1.5 * t) * 0.2 +
      Math.sin(2 * Math.PI * (base * 0.5) * t) * 0.2;

    const pulse = 0.75 + 0.25 * Math.sin(2 * Math.PI * 2 * t);
    const sample = Math.max(-1, Math.min(1, pad * env * pulse * fadeOut * 0.35));
    view.setInt16(44 + i * 2, sample * 32767, true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  audioUrlCache.set(trackId, url);
  return url;
}
