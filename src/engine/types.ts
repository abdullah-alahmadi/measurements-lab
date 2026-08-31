// Core shared types for the simulation engine. This module (and everything
// under src/engine/) must never import React.

/** A periodic or aperiodic signal as a function of time in seconds. */
export type WaveFn = (t: number) => number;

/** A selectable instrument range. */
export interface Range {
  label: string;
  fullScale: number;
}

/**
 * Continuous-time model integrated by the sim loop (used from M4 onward for
 * thermal plants, PID loops, etc.).
 */
export interface DynamicModel<S, U, Y> {
  init(): S;
  deriv(s: S, u: U, t: number): S;
  outputs(s: S, u: U, t: number): Y;
}
