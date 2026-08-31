// ADC principles: dual-slope integration and successive approximation.

import type { WaveFn } from './types';

/** Dual-slope result: counts accumulated during de-integration. */
export function dualSlopeCounts(vin: number, vref: number, n1: number): number {
  if (vin < 0) return 0;
  return Math.round((n1 * vin) / vref);
}

/**
 * Integrator output over one conversion, for the scope: ramp up at slope
 * ∝ vin for t1, then down at slope ∝ vref until zero, then hold.
 * Periodic with the display period `t1 * 2.4` so several cycles fit a trace.
 */
export function dualSlopeWave(vin: number, vref: number, t1: number): WaveFn {
  const t2 = (t1 * vin) / vref;
  const period = t1 * 2.4;
  return (t) => {
    const p = ((t % period) + period) % period;
    if (p < t1) return (vin * p) / t1;
    if (p < t1 + t2) return vin - (vref * (p - t1)) / t1;
    return 0;
  };
}

export interface SarStep {
  /** Bit index being tested, MSB first (bits−1 … 0). */
  bit: number;
  trialCode: number;
  trialV: number;
  kept: boolean;
}

export interface SarResult {
  code: number;
  steps: SarStep[];
  /** DAC voltage of the final code. */
  vCode: number;
  /** Quantization error vin − vCode (0 … +1 LSB for an ideal floor ADC). */
  errorV: number;
  lsbV: number;
}

/** Successive-approximation conversion of vin against full-scale vref. */
export function sar(vin: number, vref: number, bits: number): SarResult {
  const lsbV = vref / 2 ** bits;
  let code = 0;
  const steps: SarStep[] = [];
  for (let bit = bits - 1; bit >= 0; bit--) {
    const trialCode = code | (1 << bit);
    const trialV = trialCode * lsbV;
    const kept = vin >= trialV;
    if (kept) code = trialCode;
    steps.push({ bit, trialCode, trialV, kept });
  }
  return { code, steps, vCode: code * lsbV, errorV: vin - code * lsbV, lsbV };
}

/** The SAR DAC output as a staircase waveform for the scope (one conversion,
 * one clock per bit, held after completion; periodic for display). */
export function sarDacWave(vin: number, vref: number, bits: number, tClock: number): WaveFn {
  const { steps, vCode } = sar(vin, vref, bits);
  const period = tClock * (bits + 2);
  // DAC value while testing step i is that step's trial voltage
  const levels = steps.map((s) => s.trialV);
  return (t) => {
    const p = ((t % period) + period) % period;
    const i = Math.floor(p / tClock);
    if (i < steps.length) return levels[i];
    return vCode;
  };
}
