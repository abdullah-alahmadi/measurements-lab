// Bridge circuits: Wheatstone detector solution (Thévenin) and the balance
// equations of the classic AC bridges.
//
// Topology convention (all bridges): source across TOP–BOTTOM;
// Z1 top-left, Z3 bottom-left (detector node L between them);
// Z2 top-right, Z4 bottom-right (detector node R between them).
// Balance: Z1·Z4 = Z2·Z3.

import { abs, add, div, mul, sub, type C } from './math/complex';

export interface WheatstoneInputs {
  v: number;
  r1: number;
  r2: number;
  r3: number;
  rx: number;
  rGalvo: number;
}

export interface WheatstoneOutputs {
  /** Open-circuit detector voltage (node L − node R). */
  vThevenin: number;
  rThevenin: number;
  iGalvo: number;
  /** The unknown implied by the current settings if the bridge were balanced. */
  rxAtBalance: number;
}

export function wheatstone(u: WheatstoneInputs): WheatstoneOutputs {
  const vL = (u.v * u.r3) / (u.r1 + u.r3);
  const vR = (u.v * u.rx) / (u.r2 + u.rx);
  const vThevenin = vL - vR;
  const rThevenin =
    (u.r1 * u.r3) / (u.r1 + u.r3) + (u.r2 * u.rx) / (u.r2 + u.rx);
  return {
    vThevenin,
    rThevenin,
    iGalvo: vThevenin / (rThevenin + u.rGalvo),
    rxAtBalance: (u.r2 * u.r3) / u.r1,
  };
}

/** Complex detector voltage of a four-arm AC bridge (open-circuit). */
export function acDetector(v: number, z1: C, z2: C, z3: C, z4: C): C {
  const vL = div(mul({ re: v, im: 0 }, z3), add(z1, z3));
  const vR = div(mul({ re: v, im: 0 }, z4), add(z2, z4));
  return sub(vL, vR);
}

export function acDetectorMag(v: number, z1: C, z2: C, z3: C, z4: C): number {
  return abs(acDetector(v, z1, z2, z3, z4));
}

// ── Balance equations ────────────────────────────────────────────────────

/** Maxwell–Wien bridge (Z1 = R1‖C1, Z2 = R2, Z3 = R3, Z4 = Rx + jωLx). */
export function maxwellBalance(r1: number, r2: number, r3: number, c1: number) {
  return { lx: r2 * r3 * c1, rx: (r2 * r3) / r1 };
}

/** Hay bridge (Z1 = R1 in series with C1) — for high-Q inductors. */
export function hayBalance(r1: number, r2: number, r3: number, c1: number, w: number) {
  const d = 1 + (w * r1 * c1) ** 2;
  return {
    lx: (r2 * r3 * c1) / d,
    rx: (w * w * c1 * c1 * r1 * r2 * r3) / d,
  };
}

/**
 * Schering bridge (Z1 = Rx + 1/jωCx unknown, Z2 = 1/jωC2 standard,
 * Z3 = R3, Z4 = R4‖C4): Cx = C2·R4/R3, Rx = R3·C4/C2, tanδ = ωR4C4.
 */
export function scheringBalance(r3: number, r4: number, c2: number, c4: number, w: number) {
  return { cx: (c2 * r4) / r3, rx: (r3 * c4) / c2, tanDelta: w * r4 * c4 };
}

/**
 * Wien bridge (Z1 = R1 + 1/jωC1, Z3 = R2‖C2, Z2 = R3, Z4 = R4):
 * at balance f = 1/(2π√(R1R2C1C2)) and R3/R4 = R1/R2 + C2/C1.
 */
export function wienBalance(r1: number, r2: number, c1: number, c2: number) {
  return {
    freq: 1 / (2 * Math.PI * Math.sqrt(r1 * r2 * c1 * c2)),
    ratioRequired: r1 / r2 + c2 / c1,
  };
}
