// Fixed-step ODE integrators over number[] state vectors.

export type Deriv = (s: number[], t: number) => number[];

export function eulerStep(f: Deriv, s: number[], t: number, dt: number): number[] {
  const d = f(s, t);
  return s.map((x, i) => x + dt * d[i]);
}

export function rk4Step(f: Deriv, s: number[], t: number, dt: number): number[] {
  const k1 = f(s, t);
  const k2 = f(s.map((x, i) => x + (dt / 2) * k1[i]), t + dt / 2);
  const k3 = f(s.map((x, i) => x + (dt / 2) * k2[i]), t + dt / 2);
  const k4 = f(s.map((x, i) => x + dt * k3[i]), t + dt);
  return s.map((x, i) => x + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
