// DC Bridges — experiment model.
import { wheatstone } from '../../../engine/bridges';

export const GALVO_FSD = [1e-3, 100e-6, 10e-6, 1e-6]; // A, selectable sensitivity
export const RATIO_OPTIONS = [0.01, 0.1, 1, 10, 100]; // R2/R1 multiplier
export const R1_FIXED = 1000;

export interface WheatstoneTabInputs {
  v: number;
  /** R2/R1 ratio (multiplier). */
  ratio: number;
  /** Standard arm R3 from the decade box. */
  r3: number;
  /** The unknown under test. */
  rx: number;
  galvoRangeIndex: number;
}

export interface WheatstoneTabOutputs {
  iGalvo: number;
  /** Center-zero deflection, −1..1 of the selected galvo range. */
  deflection: number;
  /** Rx implied by the dials (valid at balance): ratio × R3. */
  measured: number;
  errorPct: number;
}

export function solveWheatstone(u: WheatstoneTabInputs): WheatstoneTabOutputs {
  const out = wheatstone({
    v: u.v,
    r1: R1_FIXED,
    r2: R1_FIXED * u.ratio,
    r3: u.r3,
    rx: u.rx,
    rGalvo: 100,
  });
  const measured = u.ratio * u.r3;
  return {
    iGalvo: out.iGalvo,
    // convention: R3 dialed too high → needle deflects to the + side
    deflection: out.iGalvo / GALVO_FSD[u.galvoRangeIndex],
    measured,
    errorPct: u.rx === 0 ? 0 : ((measured - u.rx) / u.rx) * 100,
  };
}

// ── Kelvin tab: measuring milliohms, where lead resistance matters ──────
export const KELVIN_RATIO = 0.001; // R2/R1
/** Residual lead coupling of the Kelvin connection (yoke imperfection). */
export const KELVIN_RESIDUAL = 0.002;

export interface KelvinTabInputs {
  v: number;
  r3: number;
  /** True unknown, ohms (milliohm scale). */
  rx: number;
  /** Lead + contact resistance in series with the unknown. */
  rLead: number;
  connection: 'two-wire' | 'kelvin';
  galvoRangeIndex: number;
}

export function solveKelvin(u: KelvinTabInputs) {
  // Two-wire: the leads add fully to the unknown. Kelvin: sensing at the
  // unknown's potential terminals removes them (small residual remains).
  const rxSeen = u.rx + u.rLead * (u.connection === 'two-wire' ? 1 : KELVIN_RESIDUAL);
  const out = wheatstone({
    v: u.v,
    r1: R1_FIXED,
    r2: R1_FIXED * KELVIN_RATIO,
    r3: u.r3,
    rx: rxSeen,
    rGalvo: 100,
  });
  const measured = KELVIN_RATIO * u.r3;
  return {
    iGalvo: out.iGalvo,
    deflection: out.iGalvo / GALVO_FSD[u.galvoRangeIndex],
    rxSeen,
    measured,
    errorPct: u.rx === 0 ? 0 : ((measured - u.rx) / u.rx) * 100,
  };
}
