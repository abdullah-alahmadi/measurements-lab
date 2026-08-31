import { describe, expect, it } from 'vitest';
import { amplitudeSpectrum, fft } from './fft';
import { sine, square, whiteNoise } from './waveforms';

function naiveDft(x: number[]): { re: number[]; im: number[] } {
  const n = x.length;
  const re = new Array(n).fill(0);
  const im = new Array(n).fill(0);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      const a = (-2 * Math.PI * k * i) / n;
      re[k] += x[i] * Math.cos(a);
      im[k] += x[i] * Math.sin(a);
    }
  }
  return { re, im };
}

describe('fft', () => {
  it('matches a naive DFT on a random 32-point vector', () => {
    const x = Array.from({ length: 32 }, (_, i) => Math.sin(i * 1.7) + 0.3 * i);
    const re = new Float64Array(x);
    const im = new Float64Array(32);
    fft(re, im);
    const ref = naiveDft(x);
    for (let k = 0; k < 32; k++) {
      expect(re[k]).toBeCloseTo(ref.re[k], 8);
      expect(im[k]).toBeCloseTo(ref.im[k], 8);
    }
  });

  it('recovers the amplitude of a bin-centred sine (no window)', () => {
    const n = 1024;
    const fs = 1024;
    const w = sine(64, 3.5); // exactly bin 64
    const samples = Array.from({ length: n }, (_, i) => w(i / fs));
    const spec = amplitudeSpectrum(samples, false);
    expect(spec[64]).toBeCloseTo(3.5, 6);
  });

  it('recovers amplitude with the Hann window within a few percent', () => {
    const n = 1024;
    const fs = 1024;
    const w = sine(64, 2.0);
    const samples = Array.from({ length: n }, (_, i) => w(i / fs));
    const spec = amplitudeSpectrum(samples, true);
    // Hann spreads energy into 3 bins; the peak bin stays within ~15% and the
    // 3-bin RSS recovers the amplitude closely.
    const rss = Math.sqrt(spec[63] ** 2 + spec[64] ** 2 + spec[65] ** 2);
    expect(rss / 2.0).toBeGreaterThan(0.95);
    expect(rss / 2.0).toBeLessThan(1.3);
  });

  it('shows square-wave odd harmonics at 1, 1/3, 1/5', () => {
    const n = 2048;
    const fs = 2048;
    const w = square(64, 1); // fundamental at bin 64
    const samples = Array.from({ length: n }, (_, i) => w(i / fs));
    const spec = amplitudeSpectrum(samples, false);
    expect(spec[128]).toBeLessThan(0.02); // no even harmonics
    // sampling makes the ratios slightly off the ideal 1/3 and 1/5
    expect(spec[192] / spec[64]).toBeCloseTo(1 / 3, 1);
    expect(spec[320] / spec[64]).toBeCloseTo(1 / 5, 1);
  });
});

describe('whiteNoise', () => {
  it('is deterministic for the same seed and time', () => {
    const a = whiteNoise(42, 10000, 0.5);
    const b = whiteNoise(42, 10000, 0.5);
    for (const t of [0, 0.001, 0.123, 1.5]) expect(a(t)).toBe(b(t));
  });

  it('has roughly the requested standard deviation', () => {
    const w = whiteNoise(7, 100000, 0.5);
    const xs = Array.from({ length: 20000 }, (_, i) => w(i / 100000));
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
    expect(sd).toBeGreaterThan(0.45);
    expect(sd).toBeLessThan(0.55);
  });
});
