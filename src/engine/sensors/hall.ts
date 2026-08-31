// Hall effect: V_H = k_H · I · B. Field from a small magnet falls off with
// distance roughly like a dipole.

/** Hall coefficient-sensitivity of the element, V/(A·T). */
export const K_HALL = 5;

/** Flux density (tesla) at distance dCm (cm) from the magnet face. */
export function magnetField(dCm: number, b0 = 0.3): number {
  return b0 / (1 + (dCm / 2) ** 3);
}

/** Hall voltage in volts for flux density bT (T) and bias current iA (A). */
export function hallVoltage(bT: number, iA: number, kH = K_HALL): number {
  return kH * iA * bT;
}
