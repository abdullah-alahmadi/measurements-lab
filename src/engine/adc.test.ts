import { describe, expect, it } from 'vitest';
import { dualSlopeCounts, dualSlopeWave, sar, sarDacWave } from './adc';

describe('dual-slope ADC', () => {
  it('counts are proportional to Vin', () => {
    expect(dualSlopeCounts(1, 2, 2000)).toBe(1000);
    expect(dualSlopeCounts(1.2345, 2, 20000)).toBe(12345);
    expect(dualSlopeCounts(0, 2, 2000)).toBe(0);
  });

  it('integrator wave peaks at Vin and returns to zero', () => {
    const w = dualSlopeWave(1.5, 2, 0.01);
    expect(w(0.01)).toBeCloseTo(1.5, 9); // end of integrate phase
    // de-integrate time t2 = t1·vin/vref = 7.5 ms → zero at 17.5 ms
    expect(w(0.0175)).toBeCloseTo(0, 9);
    expect(w(0.02)).toBe(0); // hold
  });
});

describe('SAR ADC', () => {
  it('converges to the floor code in exactly `bits` steps', () => {
    const r = sar(3.2, 5, 8);
    expect(r.steps).toHaveLength(8);
    expect(r.code).toBe(Math.floor((3.2 / 5) * 256)); // 163
    expect(r.errorV).toBeGreaterThanOrEqual(0);
    expect(r.errorV).toBeLessThan(r.lsbV);
  });

  it('handles full-scale and zero inputs', () => {
    expect(sar(0, 5, 8).code).toBe(0);
    expect(sar(4.999, 5, 8).code).toBe(255);
  });

  it('first trial is always the MSB (half scale)', () => {
    const r = sar(1, 5, 8);
    expect(r.steps[0].trialV).toBeCloseTo(2.5, 9);
    expect(r.steps[0].kept).toBe(false);
  });

  it('DAC staircase ends at the final code voltage', () => {
    const r = sar(3.2, 5, 8);
    const w = sarDacWave(3.2, 5, 8, 0.001);
    expect(w(0.0005)).toBeCloseTo(2.5, 9); // testing MSB
    expect(w(0.0095)).toBeCloseTo(r.vCode, 9); // after all bits: hold code
  });
});
