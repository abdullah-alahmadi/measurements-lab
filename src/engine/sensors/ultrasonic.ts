// Ultrasonic ranging: 40 kHz burst, echo delayed by the two-way time of
// flight, attenuated with distance.

import type { WaveFn } from '../types';

/** Speed of sound in air, m/s, as a function of temperature in °C. */
export function speedOfSound(tC: number): number {
  return 331.4 + 0.6 * tC;
}

/** Two-way time of flight for a target dM metres away. */
export function timeOfFlight(dM: number, tC: number): number {
  return (2 * dM) / speedOfSound(tC);
}

/** Echo amplitude relative to the transmitted burst. */
export function echoAttenuation(dM: number): number {
  return 1 / (1 + (dM / 0.5) ** 2);
}

const BURST_F = 40000;
const BURST_LEN = 0.3e-3;
/** Display repetition period, long enough for a ~3 m target. */
export const PING_PERIOD = 0.02;

function burst(t: number, amp: number): number {
  if (t < 0 || t > BURST_LEN) return 0;
  // raised-cosine envelope
  const env = 0.5 * (1 - Math.cos((2 * Math.PI * t) / BURST_LEN));
  return amp * env * Math.sin(2 * Math.PI * BURST_F * t);
}

/** TX burst at t = 0 (each ping) plus its echo at the time of flight. */
export function pingWave(dM: number, tC: number, txAmp = 5): WaveFn {
  const tof = timeOfFlight(dM, tC);
  const echoAmp = txAmp * echoAttenuation(dM);
  return (t) => {
    const p = ((t % PING_PERIOD) + PING_PERIOD) % PING_PERIOD;
    return burst(p, txAmp) + burst(p - tof, echoAmp);
  };
}
