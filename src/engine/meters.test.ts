import { describe, expect, it } from 'vitest';
import {
  ammeterDeflection,
  loadedDividerReading,
  multiplierFor,
  ohmmeterDeflection,
  ohmmeterInternalR,
  ohmmeterScaleValue,
  sensitivity,
  shuntFor,
  voltmeterDeflection,
  type PmmcMovement,
} from './meters';

const mov: PmmcMovement = { ifsd: 50e-6, rCoil: 2000 }; // classic 50 µA / 2 kΩ

describe('shunt and multiplier design', () => {
  it('computes the textbook shunt for a 1 A range', () => {
    // Rsh = Ifsd·Rm / (I − Ifsd) = 50µ·2000 / (1 − 50µ) ≈ 0.100005 Ω
    expect(shuntFor(mov, 1)).toBeCloseTo(0.100005, 5);
  });

  it('computes the textbook multiplier for a 10 V range', () => {
    // Rs = V/Ifsd − Rm = 10/50µ − 2000 = 198 kΩ
    expect(multiplierFor(mov, 10)).toBe(198000);
  });

  it('gives 20 kΩ/V sensitivity for a 50 µA movement', () => {
    expect(sensitivity(mov)).toBe(20000);
  });

  it('deflects to exactly FSD at the designed range', () => {
    expect(ammeterDeflection(mov, shuntFor(mov, 1), 1)).toBeCloseTo(1, 9);
    expect(voltmeterDeflection(mov, multiplierFor(mov, 10), 10)).toBeCloseTo(1, 9);
    expect(voltmeterDeflection(mov, multiplierFor(mov, 10), 5)).toBeCloseTo(0.5, 9);
  });
});

describe('loading effect', () => {
  it('matches the hand calculation for a 20 kΩ/V meter on a stiff divider', () => {
    // 30 V across R1 = R2 = 100 kΩ → true 15 V. 10 V-range analog meter:
    // Rm = 20 kΩ/V × 10 V = 200 kΩ. R2‖Rm = 66.667 kΩ.
    // Vind = 30 · 66.667k / 166.667k = 12.0 V
    const r = loadedDividerReading(30, 100e3, 100e3, 200e3);
    expect(r.vTrue).toBeCloseTo(15, 6);
    expect(r.vIndicated).toBeCloseTo(12, 3);
    expect(r.errorPct).toBeCloseTo(-20, 2);
  });

  it('shows negligible loading with a 10 MΩ DMM on a low-impedance divider', () => {
    const r = loadedDividerReading(10, 1000, 1000, 10e6);
    expect(r.vTrue).toBe(5);
    expect(Math.abs(r.errorPct)).toBeLessThan(0.01);
  });
});

describe('series ohmmeter', () => {
  // Choose rZero so the meter is exactly zeroed: E / Rint = Ifsd
  // E = 1.5 V, Ifsd = 50 µA → Rint = 30 kΩ; Rm = 2 kΩ, Rlimit = 25 kΩ → Rz = 3 kΩ
  const ohm = { movement: mov, emf: 1.5, rLimit: 25000, rZero: 3000 };

  it('reads full scale with shorted leads when zeroed', () => {
    expect(ohmmeterInternalR(ohm)).toBe(30000);
    expect(ohmmeterDeflection(ohm, 0)).toBeCloseTo(1, 9);
  });

  it('reads half scale when Rx equals the internal resistance', () => {
    expect(ohmmeterDeflection(ohm, 30000)).toBeCloseTo(0.5, 9);
  });

  it('inverts deflection back to the marked scale value', () => {
    expect(ohmmeterScaleValue(30000, 0.5)).toBeCloseTo(30000, 6);
    expect(ohmmeterScaleValue(30000, 0.25)).toBeCloseTo(90000, 6);
    expect(ohmmeterScaleValue(30000, 0)).toBe(Infinity);
  });
});
