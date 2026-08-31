import { useEffect, useRef, type MutableRefObject } from 'react';

export interface StripSample {
  t: number;
  v: number[];
}

export interface StripSeries {
  label: string;
  color: string;
}

interface StripChartProps {
  /** Ring buffer owned and mutated by the parent's sim loop. */
  buffer: MutableRefObject<StripSample[]>;
  series: StripSeries[];
  /** Visible time window, sim seconds. */
  timeWindowS: number;
  yMin: number;
  yMax: number;
  yLabel?: string;
  width?: number;
}

/** Scrolling chart recorder. Redraws from the parent's buffer each frame. */
export function StripChart({
  buffer,
  series,
  timeWindowS,
  yMin,
  yMax,
  yLabel = '',
  width = 460,
}: StripChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const W = width;
    const H = width * 0.52;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = '100%';
    canvas.style.maxWidth = `${W}px`;
    const ctx = canvas.getContext('2d')!;
    const padL = 40;
    const padB = 16;
    let raf = 0;

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#141a14';
      ctx.fillRect(0, 0, W, H);

      const py = (v: number) =>
        H - padB - ((v - yMin) / (yMax - yMin)) * (H - padB - 8);

      // horizontal grid + labels
      ctx.font = '9.5px system-ui';
      for (let i = 0; i <= 4; i++) {
        const v = yMin + (i / 4) * (yMax - yMin);
        const y = py(v);
        ctx.strokeStyle = 'rgba(140,180,140,0.18)';
        ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(W, y); ctx.stroke();
        ctx.fillStyle = '#7d8aa0';
        ctx.fillText(String(Math.round(v * 100) / 100), 4, y + 3);
      }

      const buf = buffer.current;
      if (buf.length > 1) {
        const tNow = buf[buf.length - 1].t;
        const t0 = tNow - timeWindowS;
        const px = (t: number) => padL + ((t - t0) / timeWindowS) * (W - padL);
        series.forEach((s, si) => {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          let started = false;
          for (const smp of buf) {
            if (smp.t < t0 || !isFinite(smp.v[si])) continue;
            const x = px(smp.t);
            const y = Math.max(4, Math.min(H - padB, py(smp.v[si])));
            if (!started) { ctx.moveTo(x, y); started = true; }
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        // time axis label
        ctx.fillStyle = '#7d8aa0';
        ctx.fillText(`last ${timeWindowS} s`, W - 60, H - 4);
      }

      // legend
      series.forEach((s, si) => {
        ctx.fillStyle = s.color;
        ctx.fillText(s.label, padL + 6 + si * 110, 12);
      });
      if (yLabel) {
        ctx.fillStyle = '#7d8aa0';
        ctx.fillText(yLabel, padL + 6, H - 4);
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [buffer, series, timeWindowS, yMin, yMax, yLabel, width]);

  return (
    <div style={{ background: '#20242c', border: '1px solid #0c0e12', borderRadius: 10, padding: 10 }}>
      <div style={{ fontSize: 10, letterSpacing: '0.12em', color: 'var(--muted)', marginBottom: 6 }}>
        CHART RECORDER
      </div>
      <canvas ref={canvasRef} style={{ borderRadius: 4, display: 'block' }} />
    </div>
  );
}
