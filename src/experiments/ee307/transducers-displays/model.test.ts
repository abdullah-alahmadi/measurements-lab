import { describe, expect, it } from 'vitest';
import { solveTransducer } from './model';

describe('transducer transfer curves', () => {
  it('thermistor divider reads half the supply at 25 °C', () => {
    expect(solveTransducer('thermistor', 25).value).toBeCloseTo(2.5, 6);
  });

  it('RTD with 1 mA reads 100 mV at 0 °C and rises linearly', () => {
    const out = solveTransducer('rtd', 0);
    expect(out.value).toBeCloseTo(0.1, 9);
    expect(out.sensitivity).toBeCloseTo(0.385e-3, 6); // V per °C
    expect(out.nonlinearityPctFS).toBeLessThan(0.1); // essentially linear
  });

  it('thermistor is strongly nonlinear, RTD is not', () => {
    const th = solveTransducer('thermistor', 50);
    const rtd = solveTransducer('rtd', 50);
    expect(th.nonlinearityPctFS).toBeGreaterThan(5);
    expect(rtd.nonlinearityPctFS).toBeLessThan(0.1);
  });

  it('thermistor sensitivity is negative (NTC)', () => {
    expect(solveTransducer('thermistor', 50).sensitivity).toBeLessThan(0);
  });

  it('displacement pot has dead zones at the ends', () => {
    expect(solveTransducer('pot', 0.1).value).toBe(0);
    expect(solveTransducer('pot', 9.9).value).toBeCloseTo(5, 6);
    expect(solveTransducer('pot', 5).sensitivity).toBeCloseTo(0.5 * (10 / 9.4), 3);
  });
});
