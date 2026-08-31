import type { WaveFn } from '../types';

export interface FgSettings {
  wave: 'sine' | 'square' | 'triangle';
  /** Hz */
  freq: number;
  /** Peak amplitude, volts. */
  amp: number;
  /** DC offset, volts. */
  offset: number;
  /** Square-wave duty cycle 0..1. */
  duty: number;
}

export function sine(freq: number, amp: number, offset = 0, phaseRad = 0): WaveFn {
  return (t) => offset + amp * Math.sin(2 * Math.PI * freq * t + phaseRad);
}

export function square(freq: number, amp: number, offset = 0, duty = 0.5): WaveFn {
  return (t) => {
    const p = ((t * freq) % 1 + 1) % 1;
    return offset + (p < duty ? amp : -amp);
  };
}

/** Triangle starting at 0, rising: 0→+A→−A→0 over one period. */
export function triangle(freq: number, amp: number, offset = 0): WaveFn {
  return (t) => {
    const p = ((t * freq) % 1 + 1) % 1;
    const tri = p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4;
    return offset + amp * tri;
  };
}

export function fromSettings(s: FgSettings): WaveFn {
  switch (s.wave) {
    case 'sine':
      return sine(s.freq, s.amp, s.offset);
    case 'square':
      return square(s.freq, s.amp, s.offset, s.duty);
    case 'triangle':
      return triangle(s.freq, s.amp, s.offset);
  }
}

export function sum(...fns: WaveFn[]): WaveFn {
  return (t) => fns.reduce((a, f) => a + f(t), 0);
}

// Integer hash → uniform (0,1]. Deterministic, so noise waveforms are
// reproducible functions of time (same t → same value).
function hash01(i: number, seed: number): number {
  let t = (i * 0x9e3779b1 + seed) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (((t ^ (t >>> 14)) >>> 0) + 1) / 4294967297;
}

/**
 * Gaussian white noise as a WaveFn: sample-and-hold at rate fs, standard
 * deviation sigma. Deterministic per (seed, t).
 */
export function whiteNoise(seed: number, fs: number, sigma: number): WaveFn {
  if (sigma === 0) return () => 0;
  return (t) => {
    const i = Math.floor(t * fs);
    const u1 = hash01(i, seed);
    const u2 = hash01(i, seed ^ 0x5bf03635);
    return sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
}
