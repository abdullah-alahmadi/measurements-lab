import { describe, expect, it } from 'vitest';
import { solveAcBridge, type AcBridgeInputs } from './model';

const base: AcBridgeInputs = {
  kind: 'maxwell',
  freq: 1000,
  r1: 0, c1: 0, r4: 0, c4: 0, rWien: 0,
  lx: 0.1, rlx: 50, cx: 200e-9, rcx: 500, fUnknown: 1000,
  detRangeIndex: 0,
};

describe('AC bridges model', () => {
  it('Maxwell nulls at R1=20k, C1=100nF for 100 mH / 50 Ω', () => {
    const out = solveAcBridge({ ...base, kind: 'maxwell', r1: 20000, c1: 100e-9 });
    expect(out.detectorV).toBeLessThan(1e-9);
    expect(out.measured.lx).toBeCloseTo(0.1, 9);
    expect(out.measured.rx).toBeCloseTo(50, 6);
  });

  it('Maxwell off-balance shows a detector voltage', () => {
    const out = solveAcBridge({ ...base, kind: 'maxwell', r1: 20000, c1: 50e-9 });
    expect(out.detectorV).toBeGreaterThan(0.01);
  });

  it('Schering nulls at R4=2k, C4=50nF for 200 nF / 500 Ω', () => {
    const out = solveAcBridge({ ...base, kind: 'schering', r4: 2000, c4: 50e-9 });
    expect(out.detectorV).toBeLessThan(1e-9);
    expect(out.measured.cx).toBeCloseTo(200e-9, 12);
    expect(out.measured.rx).toBeCloseTo(500, 6);
  });

  it('Wien nulls when 1/(2πRC) matches the unknown frequency', () => {
    // fUnknown = 1 kHz → R = 1/(2π·1000·100n) ≈ 1591.5 Ω
    const out = solveAcBridge({ ...base, kind: 'wien', rWien: 1591.5, fUnknown: 1000 });
    expect(out.detectorV).toBeLessThan(1e-3);
    expect(out.measured.freq).toBeCloseTo(1000, 0);
  });

  it('Hay nulls at its balance values for a high-Q inductor', () => {
    // choose adjustables, then set the unknown to the implied balance values
    const probe = solveAcBridge({ ...base, kind: 'hay', r1: 2000, c1: 100e-9, lx: 0, rlx: 0 });
    const out = solveAcBridge({
      ...base, kind: 'hay', r1: 2000, c1: 100e-9,
      lx: probe.measured.lx, rlx: probe.measured.rx,
    });
    expect(out.detectorV).toBeLessThan(1e-9);
  });
});
