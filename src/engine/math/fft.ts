// In-place radix-2 FFT and an amplitude-spectrum helper. No dependencies.

/** In-place radix-2 Cooley–Tukey FFT. Lengths must be a power of two. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  if (n !== im.length || (n & (n - 1)) !== 0) throw new Error('fft: length must be a power of 2');

  // bit-reversal permutation
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }

  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cwr = 1;
      let cwi = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k];
        const ui = im[i + k];
        const vr = re[i + k + len / 2] * cwr - im[i + k + len / 2] * cwi;
        const vi = re[i + k + len / 2] * cwi + im[i + k + len / 2] * cwr;
        re[i + k] = ur + vr;
        im[i + k] = ui + vi;
        re[i + k + len / 2] = ur - vr;
        im[i + k + len / 2] = ui - vi;
        const nwr = cwr * wr - cwi * wi;
        cwi = cwr * wi + cwi * wr;
        cwr = nwr;
      }
    }
  }
}

/**
 * Single-sided amplitude spectrum of a real signal: returns N/2 bins where a
 * pure sine of amplitude A lands in its bin with value ≈ A. Applies a Hann
 * window (coherent gain 0.5 is compensated) unless hann=false.
 */
export function amplitudeSpectrum(samples: ArrayLike<number>, hann = true): Float64Array {
  const n = samples.length;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const w = hann ? 0.5 * (1 - Math.cos((2 * Math.PI * i) / (n - 1))) : 1;
    re[i] = samples[i] * w;
  }
  fft(re, im);
  const gain = hann ? 0.5 : 1;
  const out = new Float64Array(n / 2);
  for (let k = 0; k < n / 2; k++) {
    const mag = Math.hypot(re[k], im[k]) / n;
    out[k] = ((k === 0 ? 1 : 2) * mag) / gain;
  }
  return out;
}
