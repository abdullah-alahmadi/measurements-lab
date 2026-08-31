// Infrared link: received signal falls with distance squared; an obstruction
// blocks it; ambient light adds a DC level and low-frequency flicker.

import { sine, square, sum, whiteNoise } from '../math/waveforms';
import type { WaveFn } from '../types';

export const MOD_FREQ = 1000;

export interface IrLinkInputs {
  /** Emitter drive, 0..100 %. */
  drivePct: number;
  /** Separation, cm. */
  distanceCm: number;
  mode: 'dc' | 'modulated';
  obstructed: boolean;
  /** Ambient IR level 0..100 % (sunlight/incandescent). */
  ambientPct: number;
}

/** Path gain: volts of receiver signal per % drive at this distance. */
export function pathGain(distanceCm: number): number {
  return 0.05 / (1 + (distanceCm / 10) ** 2);
}

export interface IrLinkOutputs {
  /** Received signal amplitude from the LED (V, peak for modulated / DC level). */
  signalV: number;
  /** Ambient DC at the receiver, V. */
  ambientV: number;
  /** Raw receiver waveform. */
  rxWave: WaveFn;
  /** After the 1 kHz band-pass demodulator (modulated mode only). */
  demodWave: WaveFn;
}

export function solveIrLink(u: IrLinkInputs): IrLinkOutputs {
  const gain = u.obstructed ? 0 : pathGain(u.distanceCm);
  const signalV = u.drivePct * gain;
  const ambientV = u.ambientPct * 0.04;
  // ambient = DC + 100 Hz mains flicker + wideband noise
  const ambient = sum(
    () => ambientV,
    sine(100, ambientV * 0.3),
    whiteNoise(77, 20000, 0.01 + ambientV * 0.05),
  );
  const led: WaveFn =
    u.mode === 'dc'
      ? () => signalV
      : (t) => (square(MOD_FREQ, 0.5, 0.5)(t)) * signalV; // 0..signalV burst
  const rxWave = sum(led, ambient);
  // ideal band-pass at the modulation frequency: ambient DC/flicker rejected
  const demodWave: WaveFn =
    u.mode === 'modulated'
      ? sum((t) => (square(MOD_FREQ, 0.5, 0.5)(t)) * signalV, () => -signalV / 2, whiteNoise(78, 20000, 0.004))
      : () => 0;
  return { signalV, ambientV, rxWave, demodWave };
}
