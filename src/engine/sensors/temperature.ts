// Temperature sensor models: thermistor (β equation), RTD (linear α), and a
// type-K-like thermocouple (linear + small quadratic term).

/** NTC thermistor resistance via the β equation. Temperatures in °C. */
export function thermistorR(tC: number, r0 = 10000, beta = 3950, t0C = 25): number {
  const T = tC + 273.15;
  const T0 = t0C + 273.15;
  return r0 * Math.exp(beta * (1 / T - 1 / T0));
}

/** Platinum RTD (e.g. PT100): R = R0(1 + αT), T in °C. */
export function rtdR(tC: number, r0 = 100, alpha = 0.00385): number {
  return r0 * (1 + alpha * tC);
}

/**
 * Type-K-like thermocouple EMF in volts for hot junction tC and cold
 * junction coldC. Simplified: ~41 µV/°C with a small quadratic term.
 */
export function thermocoupleV(tC: number, coldC = 0): number {
  const e = (t: number) => 41e-6 * t + 2.5e-8 * t * t;
  return e(tC) - e(coldC);
}
