// AC Bridges — experiment model. Topology: Z1 tl, Z2 tr, Z3 bl, Z4 br;
// balance Z1·Z4 = Z2·Z3 (see engine/bridges.ts).

import {
  acDetectorMag,
  hayBalance,
  maxwellBalance,
  scheringBalance,
  wienBalance,
} from '../../../engine/bridges';
import { parallel, series, zC, zL, zR } from '../../../engine/math/complex';

export type BridgeKind = 'maxwell' | 'hay' | 'schering' | 'wien';

export const SOURCE_V = 5;
export const R2_FIXED = 1000;
export const R3_FIXED = 1000;
export const C2_STANDARD = 100e-9; // Schering standard capacitor
export const WIEN_C = 100e-9; // both Wien capacitors
export const WIEN_R3 = 2000; // top-right ratio arm
export const WIEN_R4 = 1000; // bottom-right ratio arm
export const DET_RANGES = [10, 1, 0.1, 0.01, 0.001]; // volts FSD

export interface AcBridgeInputs {
  kind: BridgeKind;
  /** Source frequency, Hz (Wien uses fUnknown instead). */
  freq: number;
  // adjustable standards
  r1: number;
  c1: number;
  r4: number;
  c4: number;
  rWien: number;
  // unknowns under test
  lx: number;
  rlx: number;
  cx: number;
  rcx: number;
  fUnknown: number;
  detRangeIndex: number;
}

export interface AcBridgeOutputs {
  detectorV: number;
  deflection: number;
  /** Values implied by the dials via the balance equations. */
  measured: Record<string, number>;
  freqUsed: number;
}

export function solveAcBridge(u: AcBridgeInputs): AcBridgeOutputs {
  const freqUsed = u.kind === 'wien' ? u.fUnknown : u.freq;
  const w = 2 * Math.PI * freqUsed;
  const eps = 1e-12; // guard zero-valued adjustables

  let detectorV: number;
  let measured: Record<string, number>;

  switch (u.kind) {
    case 'maxwell': {
      detectorV = acDetectorMag(
        SOURCE_V,
        parallel(zR(Math.max(u.r1, eps)), zC(Math.max(u.c1, 1e-15), w)),
        zR(R2_FIXED),
        zR(R3_FIXED),
        series(zR(u.rlx), zL(u.lx, w)),
      );
      const b = maxwellBalance(Math.max(u.r1, eps), R2_FIXED, R3_FIXED, u.c1);
      measured = { lx: b.lx, rx: u.r1 <= 0 ? Infinity : b.rx };
      break;
    }
    case 'hay': {
      detectorV = acDetectorMag(
        SOURCE_V,
        series(zR(u.r1), zC(Math.max(u.c1, 1e-15), w)),
        zR(R2_FIXED),
        zR(R3_FIXED),
        series(zR(u.rlx), zL(u.lx, w)),
      );
      const b = hayBalance(u.r1, R2_FIXED, R3_FIXED, u.c1, w);
      measured = { lx: b.lx, rx: b.rx };
      break;
    }
    case 'schering': {
      detectorV = acDetectorMag(
        SOURCE_V,
        series(zR(u.rcx), zC(Math.max(u.cx, 1e-15), w)),
        zC(C2_STANDARD, w),
        zR(R3_FIXED),
        parallel(zR(Math.max(u.r4, eps)), zC(Math.max(u.c4, 1e-15), w)),
      );
      const b = scheringBalance(R3_FIXED, u.r4, C2_STANDARD, u.c4, w);
      measured = { cx: b.cx, rx: b.rx, tanDelta: b.tanDelta };
      break;
    }
    case 'wien': {
      const r = Math.max(u.rWien, eps);
      detectorV = acDetectorMag(
        SOURCE_V,
        series(zR(r), zC(WIEN_C, w)),
        zR(WIEN_R3),
        parallel(zR(r), zC(WIEN_C, w)),
        zR(WIEN_R4),
      );
      measured = { freq: wienBalance(r, r, WIEN_C, WIEN_C).freq };
      break;
    }
  }

  return {
    detectorV,
    deflection: detectorV / DET_RANGES[u.detRangeIndex],
    measured,
    freqUsed,
  };
}
