export type SoundEventType =
  | 'generated'
  | 'validation_passed'
  | 'validation_failed'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'notification';

const SOUND_PREF_KEY = 'promolocal_sound_enabled';
const HAPTIC_PREF_KEY = 'promolocal_haptics_enabled';

let audioCtx: AudioContext | null = null;
let userInteracted = false;
let lastPlayedAt = 0;
let listenersBound = false;

export function bindUserInteractionForAudio(): void {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  const unlock = () => {
    userInteracted = true;
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
  window.addEventListener('keydown', unlock, { passive: true, capture: true });
}

export function getSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(SOUND_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setSoundEnabledPref(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function getHapticsEnabled(): boolean {
  try {
    const val = localStorage.getItem(HAPTIC_PREF_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setHapticsEnabledPref(enabled: boolean): void {
  try {
    localStorage.setItem(HAPTIC_PREF_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

function getOrCreateAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended' && userInteracted) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine'
): void {
  const start = ctx.currentTime + startOffsetSec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playFeedbackSound(event: SoundEventType, force = false): void {
  if (!force && !getSoundEnabled()) return;
  if (!userInteracted && !force) return;

  // Prevent simultaneous / overlapping sounds
  const now = Date.now();
  if (!force && now - lastPlayedAt < 260) return;
  lastPlayedAt = now;

  try {
    if (force) userInteracted = true;
    const ctx = getOrCreateAudioContext();
    if (!ctx || ctx.state === 'suspended') return;

    switch (event) {
      case 'generated':
        playTone(ctx, 523.25, 0, 0.14, 0.045, 'sine'); // C5
        playTone(ctx, 659.25, 0.08, 0.18, 0.05, 'sine'); // E5
        break;
      case 'validation_passed':
      case 'approved':
        playTone(ctx, 523.25, 0, 0.12, 0.045, 'sine'); // C5
        playTone(ctx, 659.25, 0.07, 0.13, 0.05, 'sine'); // E5
        playTone(ctx, 783.99, 0.14, 0.22, 0.055, 'sine'); // G5
        break;
      case 'published':
        playTone(ctx, 523.25, 0, 0.12, 0.045, 'sine'); // C5
        playTone(ctx, 659.25, 0.07, 0.12, 0.05, 'sine'); // E5
        playTone(ctx, 783.99, 0.14, 0.14, 0.055, 'sine'); // G5
        playTone(ctx, 1046.5, 0.22, 0.28, 0.05, 'triangle'); // C6
        break;
      case 'validation_failed':
      case 'rejected':
        playTone(ctx, 329.63, 0, 0.15, 0.04, 'triangle'); // E4
        playTone(ctx, 261.63, 0.11, 0.22, 0.045, 'triangle'); // C4
        break;
      case 'notification':
      default:
        playTone(ctx, 587.33, 0, 0.16, 0.035, 'sine'); // D5
        break;
    }
  } catch {
    // Audio playback safely ignored if browser blocks or lacks support
  }
}

export function triggerHapticFeedback(event: SoundEventType): void {
  if (!getHapticsEnabled()) return;
  if (!isVibrationSupported()) return;

  try {
    switch (event) {
      case 'generated':
      case 'validation_passed':
        navigator.vibrate(14);
        break;
      case 'approved':
      case 'published':
        navigator.vibrate([12, 35, 18]);
        break;
      case 'validation_failed':
      case 'rejected':
        navigator.vibrate([20, 40, 20]);
        break;
      case 'notification':
      default:
        navigator.vibrate(10);
        break;
    }
  } catch {
    // Safely ignore on unsupported environments
  }
}
