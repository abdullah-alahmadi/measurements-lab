import { describe, expect, it } from 'vitest';
import { E_STANDARD, solvePotentiometer } from './model';

describe('DC potentiometer', () => {
  it('standardizes: with Vw=2.2 V the required rheostat is 20 Ω → I = 10 mA', () => {
    const out = solvePotentiometer({
      vWork: 2.2, rRheo: 20, tapCm: 101.86, mode: 'standardize',
      eUnknown: 0, galvoRangeIndex: 0,
    });
    expect(out.rRheoRequired).toBeCloseTo(20, 9);
    expect(out.current).toBeCloseTo(0.01, 9);
    expect(out.vTap).toBeCloseTo(E_STANDARD, 6);
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-9); // nulled at 101.86 cm
  });

  it('measures an unknown EMF at the right tap position', () => {
    // standardized (I = 10 mA); unknown 1.35 V nulls at 135 cm, reading 1.35 V
    const out = solvePotentiometer({
      vWork: 2.2, rRheo: 20, tapCm: 135, mode: 'measure',
      eUnknown: 1.35, galvoRangeIndex: 0,
    });
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-9);
    expect(out.reading).toBeCloseTo(1.35, 9);
  });

  it('an un-standardized wire reads wrong even at null', () => {
    // battery sagged to 2.0 V but rheostat left at 20 Ω → I = 9.09 mA
    // unknown 1.35 V nulls at 1.35/0.00909 ≈ 148.5 cm → reading 1.485 V (10% high)
    const nullTap = 1.35 / (2.0 / 220);
    const out = solvePotentiometer({
      vWork: 2.0, rRheo: 20, tapCm: nullTap, mode: 'measure',
      eUnknown: 1.35, galvoRangeIndex: 0,
    });
    expect(Math.abs(out.iGalvo)).toBeLessThan(1e-9);
    expect(out.reading).toBeCloseTo(1.485, 3);
  });
});
