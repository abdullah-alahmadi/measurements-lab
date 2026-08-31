import { describe, expect, it } from 'vitest';
import { solveKelvin, solveWheatstone } from './model';

describe('Wheatstone tab', () => {
  it('nulls when ratio × R3 equals the unknown', () => {
    // Rx = 4700 Ω: ratio 1, R3 = 4700 → balance
    const out = solveWheatstone({ v: 10, ratio: 1, r3: 4700, rx: 4700, galvoRangeIndex: 0 });
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-12);
    expect(out.measured).toBe(4700);
    expect(out.errorPct).toBe(0);
  });

  it('deflects off-null with the correct sign (R3 too high → positive)', () => {
    const out = solveWheatstone({ v: 10, ratio: 1, r3: 5000, rx: 4700, galvoRangeIndex: 0 });
    // R3 high → node L voltage high → conventional "increase" direction
    expect(out.deflection).toBeGreaterThan(0);
  });

  it('ratio arms extend the measurable range', () => {
    // Rx = 150 kΩ measured with ratio 100 and R3 = 1500 Ω
    const out = solveWheatstone({ v: 10, ratio: 100, r3: 1500, rx: 150000, galvoRangeIndex: 0 });
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-12);
    expect(out.measured).toBe(150000);
  });
});

describe('Kelvin tab', () => {
  // with ratio 0.001, R3 = 50 Ω dials in a measurement of 0.05 Ω
  const base = { v: 2, r3: 50, rx: 0.05, rLead: 0.02, galvoRangeIndex: 0 };

  it('two-wire balances at rx + rLead (i.e. reads high)', () => {
    // to null two-wire, R3 must be set for 0.07 Ω
    const out = solveKelvin({ ...base, r3: 70, connection: 'two-wire' });
    expect(out.rxSeen).toBeCloseTo(0.07, 9);
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-9);
    expect(out.measured).toBeCloseTo(0.07, 9);
    expect(out.errorPct).toBeCloseTo(40, 6); // 40% high!
  });

  it('kelvin connection nearly eliminates the lead error', () => {
    const out = solveKelvin({ ...base, r3: 50, connection: 'kelvin' });
    expect(out.rxSeen).toBeCloseTo(0.05004, 5);
    expect(out.errorPct).toBeCloseTo(0, 1);
  });
});
