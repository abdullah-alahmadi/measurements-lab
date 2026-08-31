import { useEffect, useRef } from 'react';
import type { WaveFn } from '../engine/types';

export interface ScopeChannel {
  wave: WaveFn | null;
  voltsPerDiv: number;
  color?: string;
  label?: string;
}

interface OscilloscopeProps {
  channels: ScopeChannel[];
  /** Seconds per horizontal division (10 divisions across). */
  timePerDiv: number;
  trigger?: { source: number; level: number; edge: 'rising' | 'falling' };
  /** XY (Lissajous) mode: channel 0 drives X, channel 1 drives Y. */
  xy?: boolean;
  /** Redraw continuously (for noisy/animated signals). */
  animate?: boolean;
  width?: number;
}

const DIV_X = 10;
const DIV_Y = 8;
const SAMPLES = 900;
const CH_COLORS = ['#ffd23f', '#4db8ff', '#5ad48a', '#ff6b6b'];

function findTrigger(
  wave: WaveFn,
  level: number,
  edge: 'rising' | 'falling',
  tStart: number,
  window: number,
): number {
  // search up to 4 windows (min 0.12 s so 50 Hz still triggers on fast bases)
  const span = Math.max(4 * window, 0.12);
  const step = window / 400;
  let prev = wave(tStart);
  for (let t = tStart + step; t < tStart + span; t += step) {
    const v = wave(t);
    const crossed = edge === 'rising' ? prev < level && v >= level : prev > level && v <= level;
    if (crossed) return t;
    prev = v;
  }
  return tStart;
}

export function Oscilloscope({
  channels,
  timePerDiv,
  trigger,
  xy = false,
  animate = false,
  width = 460,
}: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tBase = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = width;
    const H = (width * DIV_Y) / DIV_X * 0.8; // 10:6.4 aspect for a wide screen feel
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = '100%';
    canvas.style.maxWidth = `${W}px`;
    const ctx = canvas.getContext('2d')!;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0a1408';
      ctx.fillRect(0, 0, W, H);

      // graticule
      ctx.strokeStyle = 'rgba(120,180,120,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < DIV_X; i++) {
        const x = (i / DIV_X) * W;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
      }
      for (let i = 1; i < DIV_Y; i++) {
        const y = (i / DIV_Y) * H;
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120,180,120,0.45)';
      ctx.beginPath();
      ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H);
      ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2);
      ctx.stroke();

      const window_ = DIV_X * timePerDiv;
      const pxPerDivY = H / DIV_Y;

      if (xy) {
        const chX = channels[0];
        const chY = channels[1];
        if (chX?.wave && chY?.wave) {
          const pxPerDivX = W / DIV_X;
          ctx.strokeStyle = CH_COLORS[0];
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i <= SAMPLES; i++) {
            const t = tBase.current + (i / SAMPLES) * window_;
            const x = W / 2 + (chX.wave(t) / chX.voltsPerDiv) * pxPerDivX;
            const y = H / 2 - (chY.wave(t) / chY.voltsPerDiv) * pxPerDivY;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      } else {
        let t0 = tBase.current;
        const trigWave = trigger && channels[trigger.source]?.wave;
        if (trigger && trigWave) {
          t0 = findTrigger(trigWave, trigger.level, trigger.edge, tBase.current, window_);
        }
        channels.forEach((ch, ci) => {
          if (!ch.wave) return;
          ctx.strokeStyle = ch.color ?? CH_COLORS[ci % CH_COLORS.length];
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          for (let i = 0; i <= SAMPLES; i++) {
            const t = t0 + (i / SAMPLES) * window_;
            const x = (i / SAMPLES) * W;
            const y = H / 2 - (ch.wave(t) / ch.voltsPerDiv) * pxPerDivY;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        // trigger level marker
        if (trigger && trigWave) {
          const ch = channels[trigger.source];
          const y = H / 2 - (trigger.level / ch.voltsPerDiv) * pxPerDivY;
          ctx.fillStyle = '#ff8c42';
          ctx.beginPath();
          ctx.moveTo(W - 10, y - 5);
          ctx.lineTo(W, y);
          ctx.lineTo(W - 10, y + 5);
          ctx.fill();
        }
      }

      // channel legend
      channels.forEach((ch, ci) => {
        if (!ch.wave) return;
        ctx.fillStyle = ch.color ?? CH_COLORS[ci % CH_COLORS.length];
        ctx.font = '11px system-ui';
        ctx.fillText(`${ch.label ?? `CH${ci + 1}`} ${fmtVdiv(ch.voltsPerDiv)}/div`, 8 + ci * 130, H - 8);
      });
      ctx.fillStyle = '#9adf9a';
      ctx.font = '11px system-ui';
      ctx.fillText(`${fmtTdiv(timePerDiv)}/div`, W - 78, H - 8);
    };

    if (animate) {
      let raf = 0;
      let last = performance.now();
      const loop = (now: number) => {
        tBase.current += (now - last) / 1000;
        last = now;
        draw();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }
    draw();
  }, [channels, timePerDiv, trigger, xy, animate, width]);

  return (
    <div style={{ background: '#20242c', border: '1px solid #0c0e12', borderRadius: 10, padding: 10 }}>
      <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 6 }}>
        OSCILLOSCOPE
      </div>
      <canvas ref={canvasRef} style={{ borderRadius: 4, display: 'block' }} />
    </div>
  );
}

export function fmtTdiv(s: number): string {
  if (s >= 1) return `${s} s`;
  if (s >= 1e-3) return `${Number((s * 1e3).toPrecision(3))} ms`;
  return `${Number((s * 1e6).toPrecision(3))} µs`;
}

export function fmtVdiv(v: number): string {
  return v >= 1 ? `${v} V` : `${Number((v * 1e3).toPrecision(3))} mV`;
}
