// Plant models for the control experiments.

/**
 * Generic first-order plant  τ·dy/dt = K·u + d − y
 * (u = control input, d = load disturbance).
 */
export function firstOrderDeriv(tau: number, gain: number) {
  return (y: number, u: number, d = 0): number => (gain * u + d - y) / tau;
}

/**
 * Thermal block:  C·dT/dt = P − k·(T − Tamb)
 * C in J/K, P in W, k in W/K. Steady state: T = Tamb + P/k.
 */
export interface ThermalParams {
  c: number;
  k: number;
  tAmb: number;
}

export function thermalDeriv(p: ThermalParams) {
  return (T: number, powerW: number): number => (powerW - p.k * (T - p.tAmb)) / p.c;
}

/**
 * Lamp + room: lamp brightness follows drive power with a short lag, and the
 * LDR sees lamp light plus ambient.  τ·dL/dt = G·P − L ;  lux = L + ambient.
 */
export interface LightParams {
  tau: number;
  /** lux per % of lamp power. */
  gain: number;
}

export function lampDeriv(p: LightParams) {
  return (lampLux: number, powerPct: number): number => (p.gain * powerPct - lampLux) / p.tau;
}
