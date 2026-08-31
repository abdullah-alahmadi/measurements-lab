// AC meter math: numeric integration of a periodic waveform over one period
// to get rectified average, true RMS, form factor, and the reading of a
// full-wave rectifier meter whose scale is calibrated for sine waves.

import type { WaveFn } from './types';

const N = 4096;

/** Mean of |v(t)| over one period T (full-wave rectified average). */
export function rectifiedAverage(fn: WaveFn, T: number): number {
  let s = 0;
  for (let i = 0; i < N; i++) s += Math.abs(fn(((i + 0.5) / N) * T));
  return s / N;
}

/** True RMS over one period T. */
export function trueRms(fn: WaveFn, T: number): number {
  let s = 0;
  for (let i = 0; i < N; i++) {
    const v = fn(((i + 0.5) / N) * T);
    s += v * v;
  }
  return Math.sqrt(s / N);
}

/** Form factor = RMS / rectified average. Sine: π/(2√2) ≈ 1.1107. */
export function formFactor(fn: WaveFn, T: number): number {
  return trueRms(fn, T) / rectifiedAverage(fn, T);
}

/** The sine form factor a rectifier meter's scale is drawn with. */
export const SINE_FORM_FACTOR = Math.PI / (2 * Math.SQRT2);

/**
 * What a full-wave rectifier-type AC meter indicates: it responds to the
 * rectified average but its scale multiplies by the sine form factor — so it
 * reads true RMS only for sine waves.
 */
export function rectifierMeterReading(fn: WaveFn, T: number): number {
  return SINE_FORM_FACTOR * rectifiedAverage(fn, T);
}
