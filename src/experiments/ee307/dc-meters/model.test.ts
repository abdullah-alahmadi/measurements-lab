import { describe, expect, it } from 'vitest';
import {
  ANALOG_RANGES,
  solveDesign,
  solveLoading,
  solveOhmmeter,
} from './model';

describe('loading tab', () => {
  it('analog 10 V range on a 100k/100k divider shows the classic −20% error', () => {
    const out = solveLoading({ vs: 30, r1: 100e3, r2: 100e3, meterType: 'analog', rangeIndex: 1 });
    expect(ANALOG_RANGES[1]).toBe(10);
    expect(out.rMeter).toBe(200e3); // 20 kΩ/V × 10 V
    expect(out.vTrue).toBeCloseTo(15, 6);
    expect(out.vIndicated).toBeCloseTo(12, 3);
    expect(out.errorPct).toBeCloseTo(-20, 2);
    expect(out.deflection).toBeCloseTo(1.2, 3); // pegged past FSD — student must up-range
  });

  it('DMM barely loads the same divider', () => {
    const out = solveLoading({ vs: 30, r1: 100e3, r2: 100e3, meterType: 'dmm', rangeIndex: 0 });
    expect(Math.abs(out.errorPct)).toBeLessThan(0.6);
  });
});

describe('design tab', () => {
  it('correct shunt yields FSD at range current', () => {
    // 1 A range: Rsh ≈ 0.100005 Ω; decade box can set 0.10 Ω
    const out = solveDesign({ mode: 'ammeter', targetRange: 1, rBox: 0.1, test: 1 });
    expect(out.rRequired).toBeCloseTo(0.100005, 5);
    expect(out.deflection).toBeCloseTo(1, 2); // 0.10 Ω is within scale-reading tolerance
  });

  it('correct multiplier yields FSD at range voltage', () => {
    const out = solveDesign({ mode: 'voltmeter', targetRange: 10, rBox: 198000, test: 10 });
    expect(out.rRequired).toBe(198000);
    expect(out.deflection).toBeCloseTo(1, 9);
    expect(out.impliedReading).toBeCloseTo(10, 6);
  });
});

describe('ohmmeter tab', () => {
  it('zeroes with shorted leads at E=1.5 V, Rz=3 kΩ', () => {
    const out = solveOhmmeter({ emf: 1.5, rZero: 3000, rx: 1e6, leadsShorted: true });
    expect(out.rInternal).toBe(30000);
    expect(out.deflection).toBeCloseTo(1, 9);
    expect(out.scaleReading).toBeCloseTo(0, 4);
  });

  it('reads mid-scale at Rx = 30 kΩ when zeroed', () => {
    const out = solveOhmmeter({ emf: 1.5, rZero: 3000, rx: 30000, leadsShorted: false });
    expect(out.deflection).toBeCloseTo(0.5, 9);
    expect(out.scaleReading).toBeCloseTo(30000, 3);
  });

  it('a weak battery, re-zeroed, causes a scale error (why zero-adjust matters)', () => {
    // E = 1.35 V → zeroed when Rint = 27 kΩ → Rz = 0. The printed scale still
    // assumes 30 kΩ, so Rx = 27 kΩ now reads mid-scale “30 kΩ”.
    const out = solveOhmmeter({ emf: 1.35, rZero: 0, rx: 27000, leadsShorted: false });
    expect(out.deflection).toBeCloseTo(0.5, 9);
    expect(out.scaleReading).toBeCloseTo(30000, 3);
  });
});
