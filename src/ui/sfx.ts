import type { SfxKind } from '@/domain/vfx';

export type CombatSfxKind = SfxKind | 'victory' | 'defeat';

interface ToneSpec {
  type: OscillatorType;
  startFreq: number;
  endFreq?: number;
  startOffset: number;
  duration: number;
  gain: number;
}

let sharedContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (sharedContext) return sharedContext;

  const win = window as Window & { webkitAudioContext?: typeof AudioContext };
  const AudioCtx = window.AudioContext ?? win.webkitAudioContext;
  if (!AudioCtx) return null;

  sharedContext = new AudioCtx();
  return sharedContext;
}

function scheduleTone(ctx: AudioContext, baseTime: number, spec: ToneSpec): void {
  const startTime = baseTime + spec.startOffset;
  const endTime = startTime + spec.duration;
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();

  osc.type = spec.type;
  osc.frequency.setValueAtTime(spec.startFreq, startTime);
  if (spec.endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, spec.endFreq), endTime);
  }

  gainNode.gain.setValueAtTime(0.0001, startTime);
  gainNode.gain.linearRampToValueAtTime(spec.gain, startTime + Math.min(0.015, spec.duration * 0.25));
  gainNode.gain.exponentialRampToValueAtTime(0.0001, endTime);

  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(endTime + 0.02);
}

const SFX_PATTERNS: Record<CombatSfxKind, ToneSpec[]> = {
  optimal: [
    { type: 'triangle', startFreq: 523.25, endFreq: 659.25, startOffset: 0, duration: 0.14, gain: 0.11 },
    { type: 'triangle', startFreq: 659.25, endFreq: 783.99, startOffset: 0.06, duration: 0.16, gain: 0.11 },
    { type: 'sine', startFreq: 1046.5, endFreq: 1318.5, startOffset: 0.12, duration: 0.24, gain: 0.09 },
  ],
  solid: [
    { type: 'sawtooth', startFreq: 280, endFreq: 540, startOffset: 0, duration: 0.11, gain: 0.065 },
    { type: 'triangle', startFreq: 480, endFreq: 720, startOffset: 0.07, duration: 0.14, gain: 0.08 },
  ],
  glancing: [
    { type: 'triangle', startFreq: 420, endFreq: 260, startOffset: 0, duration: 0.09, gain: 0.07 },
    { type: 'square', startFreq: 780, endFreq: 520, startOffset: 0.05, duration: 0.07, gain: 0.035 },
  ],
  counter: [
    { type: 'sawtooth', startFreq: 175, endFreq: 72, startOffset: 0, duration: 0.18, gain: 0.085 },
    { type: 'square', startFreq: 230, endFreq: 110, startOffset: 0.04, duration: 0.14, gain: 0.045 },
  ],
  fizzle: [
    { type: 'sine', startFreq: 260, endFreq: 120, startOffset: 0, duration: 0.16, gain: 0.06 },
  ],
  victory: [
    { type: 'triangle', startFreq: 523.25, startOffset: 0, duration: 0.12, gain: 0.09 },
    { type: 'triangle', startFreq: 659.25, startOffset: 0.09, duration: 0.12, gain: 0.09 },
    { type: 'triangle', startFreq: 783.99, startOffset: 0.18, duration: 0.14, gain: 0.09 },
    { type: 'sine', startFreq: 1046.5, startOffset: 0.28, duration: 0.3, gain: 0.1 },
  ],
  defeat: [
    { type: 'triangle', startFreq: 329.63, startOffset: 0, duration: 0.18, gain: 0.08 },
    { type: 'triangle', startFreq: 293.66, startOffset: 0.16, duration: 0.18, gain: 0.08 },
    { type: 'sine', startFreq: 220, endFreq: 164.81, startOffset: 0.32, duration: 0.32, gain: 0.08 },
  ],
};

export function playCombatSfx(kind: CombatSfxKind, enabled: boolean): void {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const baseTime = ctx.currentTime + 0.01;
    for (const tone of SFX_PATTERNS[kind]) {
      scheduleTone(ctx, baseTime, tone);
    }
  } catch {
    // Ignore browser audio restriction or unsupported Web Audio environments.
  }
}
