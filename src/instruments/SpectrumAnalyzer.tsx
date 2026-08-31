import { useEffect, useRef } from 'react';
import { amplitudeSpectrum } from '../engine/math/fft';
import type { WaveFn } from '../engine/types';

interface SpectrumAnalyzerProps {
  wave: WaveFn | null;
  /** Sample rate for analysis, Hz. Display shows 0 … fs/2 (or maxFreq). */
  fs: number;
  /** FFT size (power of two). */
  n?: number;
  maxFreq?: number;
  /** Number of averaged segments (smooths noisy spectra). */
  averages?: number;
  /** Recompute periodically for time-varying signals. */
  animate?: boolean;
  width?: number;
}

const FLOOR_DB = -80;

export function SpectrumAnalyzer({
  wave,
  fs,
  n = 2048,
  maxFreq,
  averages = 4,
  animate = false,
  width = 460,
}: SpectrumAnalyzerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tBase = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = width;
    const H = width * 0.5;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = '100%';
    canvas.style.maxWidth = `${W}px`;
    const ctx = canvas.getContext('2d')!;
    const fMax = Math.min(maxFreq ?? fs / 2, fs / 2);
    const padL = 34;
    const padB = 18;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0a0d14';
      ctx.fillRect(0, 0, W, H);

      // grid + dB labels
      ctx.font = '10px system-ui';
      ctx.strokeStyle = 'rgba(100,140,200,0.2)';
      ctx.fillStyle = '#7d8aa0';
      for (let db = 0; db >= FLOOR_DB; db -= 20) {
        const y = padTop(db);
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W, y); ctx.stroke();
        ctx.fillText(`${db}`, 4, y + 3);
      }
      const fTicks = 5;
      for (let i = 0; i <= fTicks; i++) {
        const f = (i / fTicks) * fMax;
        const x = padL + (i / fTicks) * (W - padL);
        ctx.strokeStyle = 'rgba(100,140,200,0.15)';
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H - padB); ctx.stroke();
        ctx.fillText(fmtHzShort(f), Math.min(x + 2, W - 34), H - 5);
      }

      if (!wave) return;

      // averaged amplitude spectrum
      const acc = new Float64Array(n / 2);
      for (let a = 0; a < averages; a++) {
        const start = tBase.current + (a * n) / fs;
        const seg = new Float64Array(n);
        for (let i = 0; i < n; i++) seg[i] = wave(start + i / fs);
        const spec = amplitudeSpectrum(seg, true);
        for (let k = 0; k < n / 2; k++) acc[k] += spec[k];
      }
      for (let k = 0; k < n / 2; k++) acc[k] /= averages;

      const kMax = Math.min(n / 2 - 1, Math.floor((fMax / (fs / 2)) * (n / 2)));
      ctx.strokeStyle = '#4db8ff';
      ctx.fillStyle = 'rgba(77,184,255,0.15)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padL, H - padB);
      for (let k = 1; k <= kMax; k++) {
        const db = 20 * Math.log10(Math.max(acc[k], 1e-9));
        const x = padL + (k / kMax) * (W - padL);
        const y = padTop(Math.max(FLOOR_DB, Math.min(0, db)));
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H - padB);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    function padTop(db: number): number {
      // 0 dB at top padding 8, FLOOR_DB at H - padB
      return 8 + (db / FLOOR_DB) * (H - padB - 8);
    }

    if (animate) {
      let raf = 0;
      let lastCompute = 0;
      const loop = (now: number) => {
        if (now - lastCompute > 250) {
          tBase.current += 0.25;
          lastCompute = now;
          draw();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }
    draw();
  }, [wave, fs, n, maxFreq, averages, animate, width]);

  return (
    <div style={{ background: '#20242c', border: '1px solid #0c0e12', borderRadius: 10, padding: 10 }}>
      <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 6 }}>
        SPECTRUM ANALYZER <span style={{ color: '#5d6a7d' }}>· dB re 1 V</span>
      </div>
      <canvas ref={canvasRef} style={{ borderRadius: 4, display: 'block' }} />
    </div>
  );
}

function fmtHzShort(f: number): string {
  if (f >= 1000) return `${Number((f / 1000).toPrecision(3))}k`;
  return `${Math.round(f)}`;
}
