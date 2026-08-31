// Proximity switches: inductive, capacitive, and optical (diffuse), with
// target-material correction factors and switching hysteresis.

export type ProxKind = 'inductive' | 'capacitive' | 'optical';
export type ProxTarget = 'steel' | 'aluminum' | 'plastic';

/** Nominal switching distance in mm for the sensor/target pair (0 = blind). */
export function nominalRange(kind: ProxKind, target: ProxTarget): number {
  switch (kind) {
    case 'inductive':
      // eddy-current sensing: correction factor ~0.4 for aluminium, blind to plastic
      return target === 'steel' ? 8 : target === 'aluminum' ? 3.2 : 0;
    case 'capacitive':
      // any material changes the dielectric; conductors work best
      return target === 'plastic' ? 6 : 10;
    case 'optical':
      // diffuse reflection: bright metal and white plastic both reflect
      return target === 'aluminum' ? 90 : target === 'steel' ? 70 : 80;
  }
}

/** Continuous sensing-field strength 0..1 at distance dMm. */
export function fieldStrength(kind: ProxKind, target: ProxTarget, dMm: number): number {
  const r = nominalRange(kind, target);
  if (r === 0) return 0;
  return 1 / (1 + (dMm / r) ** 2);
}

/** Differential travel (hysteresis) as a fraction of the nominal range. */
export const HYSTERESIS_FRAC = 0.1;

/** Latching switch: trips ON below the range, releases OFF above range·(1+h). */
export class ProxSwitch {
  private on = false;

  reset(): void {
    this.on = false;
  }

  step(kind: ProxKind, target: ProxTarget, dMm: number): boolean {
    const r = nominalRange(kind, target);
    if (r === 0) {
      this.on = false;
      return false;
    }
    if (dMm <= r) this.on = true;
    else if (dMm > r * (1 + HYSTERESIS_FRAC)) this.on = false;
    return this.on;
  }
}
