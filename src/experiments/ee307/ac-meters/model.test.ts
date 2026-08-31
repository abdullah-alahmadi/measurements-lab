import { describe, expect, it } from 'vitest';
import { solveAcMeters } from './model';

const fg = (wave: 'sine' | 'square' | 'triangle', amp = 10) =>
  ({ wave, freq: 50, amp, offset: 0, duty: 0.5 }) as const;

describe('AC meters model', () => {
  it('sine: rectifier meter agrees with true RMS', () => {
    const out = solveAcMeters({ fg: fg('sine'), rangeIndex: 2 });
    expect(out.rms).toBeCloseTo(7.071, 3);
    expect(out.indicated).toBeCloseTo(7.071, 3);
    expect(Math.abs(out.errorPct)).toBeLessThan(0.05);
    expect(out.deflection).toBeCloseTo(0.7071, 3);
  });

  it('square: reads ≈ +11.07% high', () => {
    const out = solveAcMeters({ fg: fg('square'), rangeIndex: 3 });
    expect(out.errorPct).toBeCloseTo(11.07, 1);
  });

  it('triangle: reads ≈ −3.8% low', () => {
    const out = solveAcMeters({ fg: fg('triangle'), rangeIndex: 2 });
    expect(out.errorPct).toBeCloseTo(-3.81, 1);
  });

  it('ignores DC offset (AC coupling)', () => {
    const out = solveAcMeters({ fg: { wave: 'sine', freq: 50, amp: 10, offset: 5, duty: 0.5 }, rangeIndex: 2 });
    expect(out.rms).toBeCloseTo(7.071, 3);
  });
});
