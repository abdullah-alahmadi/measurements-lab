import { describe, expect, it } from 'vitest';
import {
  acDetectorMag,
  hayBalance,
  maxwellBalance,
  scheringBalance,
  wheatstone,
  wienBalance,
} from './bridges';
import { parallel, series, zC, zL, zR } from './math/complex';

describe('Wheatstone bridge', () => {
  it('detector nulls exactly at balance', () => {
    // R1=1k, R2=1k, R3=470 → balance at Rx=470
    const out = wheatstone({ v: 10, r1: 1000, r2: 1000, r3: 470, rx: 470, rGalvo: 100 });
    expect(out.iGalvo).toBeCloseTo(0, 12);
    expect(out.rxAtBalance).toBe(470);
  });

  it('matches a hand-computed off-balance current', () => {
    // V=10, all arms 1k except Rx=1.1k: VL=5, VR=10·1100/2100=5.238…
    // Vth=−0.2381, Rth=500+523.8=1023.8, Rg=100 → Ig ≈ −211.9 µA
    const out = wheatstone({ v: 10, r1: 1000, r2: 1000, r3: 1000, rx: 1100, rGalvo: 100 });
    expect(out.vThevenin).toBeCloseTo(-0.2381, 4);
    expect(out.iGalvo).toBeCloseTo(-211.9e-6, 7);
  });
});

describe('AC bridge balance conditions', () => {
  const w = 2 * Math.PI * 1000;

  it('Maxwell: detector nulls when arms satisfy Lx=R2R3C1, Rx=R2R3/R1', () => {
    const r2 = 1000, r3 = 1000, c1 = 100e-9, r1 = 20000;
    const { lx, rx } = maxwellBalance(r1, r2, r3, c1);
    expect(lx).toBeCloseTo(0.1, 9); // 100 mH
    expect(rx).toBeCloseTo(50, 9);
    const mag = acDetectorMag(
      10,
      parallel(zR(r1), zC(c1, w)),
      zR(r2),
      zR(r3),
      series(zR(rx), zL(lx, w)),
    );
    expect(mag).toBeLessThan(1e-9);
  });

  it('Hay: detector nulls at the Hay balance values', () => {
    const r1 = 2000, r2 = 1000, r3 = 1000, c1 = 100e-9;
    const { lx, rx } = hayBalance(r1, r2, r3, c1, w);
    const mag = acDetectorMag(
      10,
      series(zR(r1), zC(c1, w)),
      zR(r2),
      zR(r3),
      series(zR(rx), zL(lx, w)),
    );
    expect(mag).toBeLessThan(1e-9);
  });

  it('Schering: detector nulls and tanδ = ωR4C4', () => {
    const r3 = 1000, r4 = 2000, c2 = 100e-9, c4 = 50e-9;
    const { cx, rx, tanDelta } = scheringBalance(r3, r4, c2, c4, w);
    expect(cx).toBeCloseTo(200e-9, 12);
    expect(rx).toBeCloseTo(500, 6);
    expect(tanDelta).toBeCloseTo(w * r4 * c4, 9);
    const mag = acDetectorMag(
      10,
      series(zR(rx), zC(cx, w)),
      zC(c2, w),
      zR(r3),
      parallel(zR(r4), zC(c4, w)),
    );
    expect(mag).toBeLessThan(1e-9);
  });

  it('Wien: nulls at f = 1/(2πRC) with the 2:1 ratio arm', () => {
    const r = 1591.5, cap = 100e-9; // → f ≈ 1000 Hz
    const { freq, ratioRequired } = wienBalance(r, r, cap, cap);
    expect(freq).toBeCloseTo(1000, 0);
    expect(ratioRequired).toBe(2);
    const wBal = 2 * Math.PI * freq;
    // balance needs Z2/Z4 = Z1/Z3 = 2 → Z2 = 2 kΩ, Z4 = 1 kΩ
    const mag = acDetectorMag(
      10,
      series(zR(r), zC(cap, wBal)),
      zR(2000),
      parallel(zR(r), zC(cap, wBal)),
      zR(1000),
    );
    expect(mag).toBeLessThan(1e-6);
  });
});
