import { describe, expect, it } from 'vitest';
import { rtdR, thermistorR, thermocoupleV } from './temperature';

describe('temperature sensors', () => {
  it('thermistor: R0 at 25 °C, decreasing with temperature', () => {
    expect(thermistorR(25)).toBeCloseTo(10000, 6);
    expect(thermistorR(50)).toBeLessThan(thermistorR(25));
    expect(thermistorR(0)).toBeGreaterThan(thermistorR(25));
  });

  it('RTD: PT100 gives 100 Ω at 0 °C and ≈138.5 Ω at 100 °C', () => {
    expect(rtdR(0)).toBe(100);
    expect(rtdR(100)).toBeCloseTo(138.5, 3);
  });

  it('thermocouple: 0 V at equal junctions, ~4.35 mV at 100 °C', () => {
    expect(thermocoupleV(0, 0)).toBe(0);
    expect(thermocoupleV(100, 0)).toBeCloseTo(41e-4 + 2.5e-4, 4);
    // cold-junction error: same hot T, warmer cold junction → lower EMF
    expect(thermocoupleV(100, 25)).toBeLessThan(thermocoupleV(100, 0));
  });
});
