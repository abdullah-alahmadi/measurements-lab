// DC Indicating Meters — experiment model. Pure functions over engine math.
import {
  ammeterDeflection,
  loadedDividerReading,
  multiplierFor,
  ohmmeterDeflection,
  ohmmeterInternalR,
  sensitivity,
  shuntFor,
  voltmeterDeflection,
  type LoadingResult,
  type PmmcMovement,
} from '../../../engine/meters';

/** The bench movement: classic 50 µA / 2 kΩ PMMC (→ 20 kΩ/V). */
export const MOVEMENT: PmmcMovement = { ifsd: 50e-6, rCoil: 2000 };
export const DMM_INPUT_R = 10e6;

// ── Tab 1: loading effect ────────────────────────────────────────────────
export const ANALOG_RANGES = [2.5, 10, 50, 250]; // volts

export interface LoadingInputs {
  vs: number;
  r1: number;
  r2: number;
  meterType: 'analog' | 'dmm';
  /** Index into ANALOG_RANGES (analog meter only). */
  rangeIndex: number;
}

export interface LoadingOutputs extends LoadingResult {
  rMeter: number;
  /** Analog needle deflection 0..1 of the selected range. */
  deflection: number;
  range: number;
}

export function solveLoading(u: LoadingInputs): LoadingOutputs {
  const range = ANALOG_RANGES[u.rangeIndex];
  const rMeter = u.meterType === 'dmm' ? DMM_INPUT_R : sensitivity(MOVEMENT) * range;
  const r = loadedDividerReading(u.vs, u.r1, u.r2, rMeter);
  return { ...r, rMeter, range, deflection: r.vIndicated / range };
}

// ── Tab 2: shunt / multiplier design ─────────────────────────────────────
export const AMMETER_RANGES = [0.01, 0.1, 1]; // amperes
export const VOLTMETER_RANGES = [10, 50, 100]; // volts

export interface DesignInputs {
  mode: 'ammeter' | 'voltmeter';
  /** Target full-scale range (A or V depending on mode). */
  targetRange: number;
  /** Decade-box resistance wired as shunt (ammeter) or multiplier (voltmeter). */
  rBox: number;
  /** Applied test current (A) or voltage (V). */
  test: number;
}

export interface DesignOutputs {
  /** Movement deflection, 0..1 (can exceed 1 → pegged). */
  deflection: number;
  /** The textbook-correct resistance for the target range. */
  rRequired: number;
  /** Reading the designed meter *should* show at this deflection. */
  impliedReading: number;
}

export function solveDesign(u: DesignInputs): DesignOutputs {
  if (u.mode === 'ammeter') {
    const deflection = ammeterDeflection(MOVEMENT, u.rBox, u.test);
    return {
      deflection,
      rRequired: shuntFor(MOVEMENT, u.targetRange),
      impliedReading: deflection * u.targetRange,
    };
  }
  const deflection = voltmeterDeflection(MOVEMENT, u.rBox, u.test);
  return {
    deflection,
    rRequired: multiplierFor(MOVEMENT, u.targetRange),
    impliedReading: deflection * u.targetRange,
  };
}

// ── Tab 3: series ohmmeter ───────────────────────────────────────────────
export const OHM_R_LIMIT = 25000;
/** Internal resistance the printed scale is drawn for (E=1.5 V, zeroed). */
export const OHM_NOMINAL_RINT = 30000;

export interface OhmmeterInputs {
  emf: number;
  rZero: number;
  rx: number;
  leadsShorted: boolean;
}

export interface OhmmeterOutputs {
  deflection: number;
  rInternal: number;
  /** What the printed (nominal) scale says at this deflection. */
  scaleReading: number;
}

export function solveOhmmeter(u: OhmmeterInputs): OhmmeterOutputs {
  const o = { movement: MOVEMENT, emf: u.emf, rLimit: OHM_R_LIMIT, rZero: u.rZero };
  const deflection = ohmmeterDeflection(o, u.leadsShorted ? 0 : u.rx);
  const scaleReading =
    deflection <= 0 ? Infinity : OHM_NOMINAL_RINT * (1 / Math.min(deflection, 1.06) - 1);
  return { deflection, rInternal: ohmmeterInternalR(o), scaleReading };
}
