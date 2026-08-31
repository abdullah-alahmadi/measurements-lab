// Strain-gauge load cell on a cantilever beam, in a Wheatstone bridge.

export type BridgeConfig = 'quarter' | 'half' | 'full';

/** Bridge sensitivity multiplier for the number of active gauges. */
export function bridgeFactor(config: BridgeConfig): number {
  return config === 'quarter' ? 0.25 : config === 'half' ? 0.5 : 1;
}

/** Beam compliance: strain per newton of tip load (2 µε/N → 10 kg ≈ 196 µε). */
export const STRAIN_PER_N = 2e-6;

export function strainFromForce(forceN: number): number {
  return STRAIN_PER_N * forceN;
}

/**
 * Bridge output voltage: Vo = Vex · GF · ε · factor(config).
 * (small-strain linearisation, exact for the full bridge)
 */
export function bridgeOutput(
  strain: number,
  gaugeFactor: number,
  vExcitation: number,
  config: BridgeConfig,
): number {
  return vExcitation * gaugeFactor * strain * bridgeFactor(config);
}
