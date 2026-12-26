import type { IncomingMailSettings } from '@/types/perAccountSettings';

type SoundPrefs = Pick<IncomingMailSettings, 'soundType' | 'customSoundData'>;

/** Two-note chime made with Web Audio, so no sound file has to be shipped. */
function playChime(): void {
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(659.25, ctx.currentTime);
  osc.frequency.setValueAtTime(880, ctx.currentTime + 0.12);
  gain.gain.setValueAtTime(0.18, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.45);
  osc.onended = () => void ctx.close();
}

/**
 * Plays the new-mail sound: the uploaded file when one is set, otherwise the chime.
 * Browsers block audio until the user has interacted with the page; that failure is ignored.
 */
export function playNewMailSound(prefs: SoundPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    if (prefs.soundType === 'custom' && prefs.customSoundData) {
      void new Audio(prefs.customSoundData).play().catch(() => playChime());
      return;
    }
    playChime();
  } catch {
    // Audio unavailable (autoplay policy, no output device).
  }
}

/** Reads an audio file as a data: URL for storing with the account's settings. */
export function readSoundFile(file: File, maxBytes: number): Promise<string> {
  if (!file.type.startsWith('audio/')) return Promise.reject(new Error('Choose an audio file (MP3, WAV or OGG).'));
  if (file.size > maxBytes) {
    return Promise.reject(new Error(`Choose a file smaller than ${Math.round(maxBytes / 1024)} KB.`));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsDataURL(file);
  });
}
