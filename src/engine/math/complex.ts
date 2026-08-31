// Minimal complex arithmetic for AC bridge analysis.

export interface C {
  re: number;
  im: number;
}

export const c = (re: number, im = 0): C => ({ re, im });

export const add = (a: C, b: C): C => c(a.re + b.re, a.im + b.im);
export const sub = (a: C, b: C): C => c(a.re - b.re, a.im - b.im);
export const mul = (a: C, b: C): C => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);

export function div(a: C, b: C): C {
  const d = b.re * b.re + b.im * b.im;
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

export const abs = (a: C): number => Math.hypot(a.re, a.im);

/** Impedance of a resistor. */
export const zR = (r: number): C => c(r, 0);
/** Impedance of an inductor at angular frequency w. */
export const zL = (l: number, w: number): C => c(0, w * l);
/** Impedance of a capacitor at angular frequency w. */
export const zC = (cap: number, w: number): C => c(0, -1 / (w * cap));

export const series = (...zs: C[]): C => zs.reduce(add, c(0));
export const parallel = (a: C, b: C): C => div(mul(a, b), add(a, b));
