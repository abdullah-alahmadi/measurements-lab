// Analog (PMMC / D'Arsonval) meter math: shunt and multiplier design,
// loading effect on a resistive divider, and the series ohmmeter.

export interface PmmcMovement {
  /** Full-scale deflection current, amperes. */
  ifsd: number;
  /** Coil resistance, ohms. */
  rCoil: number;
}

/** Shunt resistance to extend a movement to ammeter range iRange (A). */
export function shuntFor(m: PmmcMovement, iRange: number): number {
  if (iRange <= m.ifsd) return Infinity;
  return (m.ifsd * m.rCoil) / (iRange - m.ifsd);
}

/** Series multiplier resistance for voltmeter range vRange (V). */
export function multiplierFor(m: PmmcMovement, vRange: number): number {
  return vRange / m.ifsd - m.rCoil;
}

/** Sensitivity (Ω/V) of a voltmeter built on this movement. */
export function sensitivity(m: PmmcMovement): number {
  return 1 / m.ifsd;
}

/** Deflection fraction of a movement + parallel shunt carrying total current i. */
export function ammeterDeflection(m: PmmcMovement, rShunt: number, i: number): number {
  const iMeter = rShunt === Infinity ? i : (i * rShunt) / (rShunt + m.rCoil);
  return iMeter / m.ifsd;
}

/** Deflection fraction of a movement + series multiplier across voltage v. */
export function voltmeterDeflection(m: PmmcMovement, rSeries: number, v: number): number {
  const iMeter = v / (rSeries + m.rCoil);
  return iMeter / m.ifsd;
}

export interface LoadingResult {
  /** Unloaded (true) voltage across R2. */
  vTrue: number;
  /** Voltage actually seen with the meter connected. */
  vIndicated: number;
  /** R2 in parallel with the meter resistance. */
  rParallel: number;
  /** Signed loading error, percent of true value. */
  errorPct: number;
}

/**
 * Loading effect: a meter of resistance rMeter measures the voltage across R2
 * in the divider  vs — R1 — (node) — R2 — gnd.
 */
export function loadedDividerReading(
  vs: number,
  r1: number,
  r2: number,
  rMeter: number,
): LoadingResult {
  const vTrue = (vs * r2) / (r1 + r2);
  const rParallel = (r2 * rMeter) / (r2 + rMeter);
  const vIndicated = (vs * rParallel) / (r1 + rParallel);
  const errorPct = vTrue === 0 ? 0 : ((vIndicated - vTrue) / vTrue) * 100;
  return { vTrue, vIndicated, rParallel, errorPct };
}

export interface SeriesOhmmeter {
  movement: PmmcMovement;
  /** Battery EMF, volts. */
  emf: number;
  /** Fixed current-limiting resistor, ohms. */
  rLimit: number;
  /** Variable zero-adjust resistor, ohms. */
  rZero: number;
}

/** Total internal resistance of the ohmmeter circuit. */
export function ohmmeterInternalR(o: SeriesOhmmeter): number {
  return o.rLimit + o.rZero + o.movement.rCoil;
}

/**
 * Deflection fraction for unknown resistance rx.
 * d = 1 exactly when leads are shorted AND the circuit is zeroed
 * (emf / rInternal = ifsd).
 */
export function ohmmeterDeflection(o: SeriesOhmmeter, rx: number): number {
  const i = o.emf / (ohmmeterInternalR(o) + rx);
  return i / o.movement.ifsd;
}

/** The resistance value a given scale deflection corresponds to (for a
 * correctly zeroed meter with internal resistance rInternal). */
export function ohmmeterScaleValue(rInternal: number, deflection: number): number {
  if (deflection <= 0) return Infinity;
  return rInternal * (1 / deflection - 1);
}
