import type { PomodoroMode } from '../types/pomodoro';

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  if (!sharedAudioContext) {
    const AudioCtx =
      window.AudioContext ?? (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * Must be called inside a user gesture handler so browsers allow subsequent alerts.
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume();
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  peakGain: number
): void {
  const startTime = ctx.currentTime + startOffset;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, startTime);

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(0.001, peakGain), startTime + 0.03);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

/**
 * Plays a gentle harmonic chime tailored to the completed block.
 */
export function playCompletionChime(mode: PomodoroMode, volume: number): void {
  const clampedVolume = Math.max(0, Math.min(1, volume));
  if (clampedVolume === 0) {
    return;
  }

  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }

  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const peak = clampedVolume * 0.25;

  if (mode === 'focus') {
    // Ascending three-note chime signaling a well-earned break
    playTone(ctx, 523.25, 0, 0.35, peak); // C5
    playTone(ctx, 659.25, 0.14, 0.4, peak); // E5
    playTone(ctx, 783.99, 0.28, 0.65, peak); // G5
  } else {
    // Calm two-note bell signaling return to focus
    playTone(ctx, 587.33, 0, 0.35, peak); // D5
    playTone(ctx, 880.0, 0.16, 0.55, peak * 0.9); // A5
  }
}
