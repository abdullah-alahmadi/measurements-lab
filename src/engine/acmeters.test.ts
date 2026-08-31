import { describe, expect, it } from 'vitest';
import { formFactor, rectifiedAverage, rectifierMeterReading, SINE_FORM_FACTOR, trueRms } from './acmeters';
import { sine, square, triangle } from './math/waveforms';

const T = 1 / 50;

describe('waveform measures (amplitude A = 10 V)', () => {
  it('sine: rms = A/√2, avg = 2A/π, ff ≈ 1.1107', () => {
    const w = sine(50, 10);
    expect(trueRms(w, T)).toBeCloseTo(10 / Math.SQRT2, 3);
    expect(rectifiedAverage(w, T)).toBeCloseTo((2 * 10) / Math.PI, 3);
    expect(formFactor(w, T)).toBeCloseTo(1.1107, 3);
  });

  it('square: rms = avg = A, ff = 1', () => {
    const w = square(50, 10);
    expect(trueRms(w, T)).toBeCloseTo(10, 6);
    expect(rectifiedAverage(w, T)).toBeCloseTo(10, 6);
    expect(formFactor(w, T)).toBeCloseTo(1, 6);
  });

  it('triangle: rms = A/√3, avg = A/2, ff ≈ 1.1547', () => {
    const w = triangle(50, 10);
    expect(trueRms(w, T)).toBeCloseTo(10 / Math.sqrt(3), 3);
    expect(rectifiedAverage(w, T)).toBeCloseTo(5, 3);
    expect(formFactor(w, T)).toBeCloseTo(2 / Math.sqrt(3), 3);
  });
});

describe('rectifier meter (sine-calibrated)', () => {
  it('reads correctly on a sine', () => {
    const w = sine(50, 10);
    expect(rectifierMeterReading(w, T)).toBeCloseTo(10 / Math.SQRT2, 3);
  });

  it('reads ~11% high on a square wave', () => {
    const w = square(50, 10);
    const rdg = rectifierMeterReading(w, T);
    expect(rdg / trueRms(w, T)).toBeCloseTo(SINE_FORM_FACTOR, 4); // 1.1107 → +11.07%
  });

  it('reads ~3.8% low on a triangle wave', () => {
    const w = triangle(50, 10);
    const rdg = rectifierMeterReading(w, T);
    expect(rdg / trueRms(w, T)).toBeCloseTo(SINE_FORM_FACTOR / (2 / Math.sqrt(3)), 3); // ≈ 0.962
  });
});
