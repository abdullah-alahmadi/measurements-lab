// Grounding, Shielding & Noise — experiment model.
//
// A small sensor signal travels down a cable to an amplifier. Interference:
//  - 50 Hz hum, coupled in proportion to the ground-loop area (magnetic) —
//    reduced by twisting the pair, broken entirely by removing the loop;
//    the shield attenuates the capacitively-coupled part.
//  - wideband gaussian noise — reduced by the amplifier's low-pass filter.

import { sine, sum, whiteNoise } from '../../../engine/math/waveforms';
import type { WaveFn } from '../../../engine/types';

export const NOISE_FS = 20000; // sample-and-hold rate of the noise process
export const HUM_FREQ = 50;

export interface GroundingInputs {
  signalAmp: number; // volts peak
  signalFreq: number; // Hz
  /** Ground-loop area factor 0..1 (0 = single-point ground, no loop). */
  loopArea: number;
  shield: boolean;
  twisted: boolean;
  /** Low-pass filter on the amplifier input. */
  filter: boolean;
  /** Ambient wideband noise level 0..1. */
  noiseLevel: number;
}

export interface GroundingOutputs {
  humAmp: number; // volts peak of 50 Hz hum reaching the amp
  noiseSigma: number; // std-dev of wideband noise reaching the amp
  snrDb: number;
  wave: WaveFn;
  cleanWave: WaveFn;
}

export const HUM_COUPLING = 2.0; // volts peak at loopArea = 1, unprotected
export const SHIELD_ATTENUATION = 0.05; // capacitive pickup residual
export const TWIST_ATTENUATION = 0.1; // magnetic pickup residual
export const NOISE_BASE_SIGMA = 0.4; // volts at noiseLevel = 1
export const FILTER_ATTENUATION = 0.12;

export function solveGrounding(u: GroundingInputs): GroundingOutputs {
  const humAmp =
    HUM_COUPLING *
    u.loopArea *
    (u.shield ? SHIELD_ATTENUATION : 1) *
    (u.twisted ? TWIST_ATTENUATION : 1);
  const noiseSigma = NOISE_BASE_SIGMA * u.noiseLevel * (u.filter ? FILTER_ATTENUATION : 1);

  const signalRms = u.signalAmp / Math.SQRT2;
  const interferenceRms = Math.sqrt((humAmp * humAmp) / 2 + noiseSigma * noiseSigma);
  const snrDb =
    interferenceRms === 0
      ? Infinity
      : 20 * Math.log10(signalRms / Math.max(interferenceRms, 1e-12));

  const cleanWave = sine(u.signalFreq, u.signalAmp);
  const wave = sum(cleanWave, sine(HUM_FREQ, humAmp), whiteNoise(1234, NOISE_FS, noiseSigma));
  return { humAmp, noiseSigma, snrDb, wave, cleanWave };
}
