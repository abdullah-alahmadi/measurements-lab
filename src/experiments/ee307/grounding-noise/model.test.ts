import { describe, expect, it } from 'vitest';
import {
  HUM_COUPLING,
  SHIELD_ATTENUATION,
  TWIST_ATTENUATION,
  solveGrounding,
} from './model';

const base = {
  signalAmp: 1,
  signalFreq: 1000,
  loopArea: 1,
  shield: false,
  twisted: false,
  filter: false,
  noiseLevel: 0,
};

describe('grounding/noise model', () => {
  it('full loop, unprotected: hum at full coupling', () => {
    expect(solveGrounding(base).humAmp).toBe(HUM_COUPLING);
  });

  it('no loop area → no hum regardless of protection', () => {
    expect(solveGrounding({ ...base, loopArea: 0 }).humAmp).toBe(0);
  });

  it('shield and twisted pair attenuate multiplicatively', () => {
    expect(solveGrounding({ ...base, shield: true }).humAmp).toBeCloseTo(
      HUM_COUPLING * SHIELD_ATTENUATION, 9);
    expect(solveGrounding({ ...base, shield: true, twisted: true }).humAmp).toBeCloseTo(
      HUM_COUPLING * SHIELD_ATTENUATION * TWIST_ATTENUATION, 9);
  });

  it('SNR improves by ~26 dB when shielding (hum-dominated)', () => {
    const before = solveGrounding(base).snrDb;
    const after = solveGrounding({ ...base, shield: true }).snrDb;
    expect(after - before).toBeCloseTo(-20 * Math.log10(SHIELD_ATTENUATION), 1);
  });

  it('SNR is infinite with no interference at all', () => {
    expect(solveGrounding({ ...base, loopArea: 0, noiseLevel: 0 }).snrDb).toBe(Infinity);
  });

  it('the composite wave is deterministic', () => {
    const a = solveGrounding({ ...base, noiseLevel: 0.5 }).wave;
    const b = solveGrounding({ ...base, noiseLevel: 0.5 }).wave;
    for (const t of [0, 0.0013, 0.05]) expect(a(t)).toBe(b(t));
  });
});
