import { useEffect, useRef, useState } from 'react';

export interface MeterTick {
  /** Position along the scale, 0..1 (or -1..1 for center-zero meters). */
  frac: number;
  label?: string;
}

interface AnalogMeterProps {
  /** Target deflection, 0..1 of full scale (center-zero: -1..1). */
  deflection: number;
  /** Text under the scale, e.g. "DC VOLTS  ×10 V range". */
  label: string;
  ticks?: MeterTick[];
  centerZero?: boolean;
  width?: number;
}

const DEFAULT_TICKS: MeterTick[] = Array.from({ length: 11 }, (_, i) => ({
  frac: i / 10,
  label: String(i * 10),
}));

/**
 * PMMC needle ballistics: the displayed deflection follows the target through
 * an underdamped second-order response (ζ ≈ 0.6), like a real movement.
 */
function useNeedle(target: number): number {
  const [display, setDisplay] = useState(target);
  const sim = useRef({ x: target, v: 0, target, raf: 0, last: 0 });

  useEffect(() => {
    const s = sim.current;
    s.target = target;
    if (s.raf) return; // loop already running
    s.last = performance.now();
    const wn = 14; // rad/s
    const zeta = 0.6;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      // substeps for stability
      const n = 4;
      for (let i = 0; i < n; i++) {
        const h = dt / n;
        const a = wn * wn * (s.target - s.x) - 2 * zeta * wn * s.v;
        s.v += a * h;
        s.x += s.v * h;
      }
      setDisplay(s.x);
      if (Math.abs(s.x - s.target) < 1e-4 && Math.abs(s.v) < 1e-3) {
        s.x = s.target;
        s.v = 0;
        s.raf = 0;
        setDisplay(s.target);
        return;
      }
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
    return () => {
      if (s.raf) cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [target]);

  return display;
}

export function AnalogMeter({
  deflection,
  label,
  ticks = DEFAULT_TICKS,
  centerZero = false,
  width = 300,
}: AnalogMeterProps) {
  // Mechanical pegs slightly beyond the printed scale.
  const lo = centerZero ? -1.06 : -0.03;
  const display = useNeedle(Math.max(lo, Math.min(1.06, deflection)));

  const cx = 150;
  const cy = 168;
  const sweep = 50; // degrees each side of vertical
  const angleOf = (frac: number) =>
    ((centerZero ? frac * sweep : -sweep + frac * 2 * sweep) * Math.PI) / 180;
  const pt = (frac: number, r: number) => {
    const a = angleOf(frac);
    return { x: cx + r * Math.sin(a), y: cy - r * Math.cos(a) };
  };

  const arc = (f0: number, f1: number, r: number) => {
    const p0 = pt(f0, r);
    const p1 = pt(f1, r);
    return `M${p0.x.toFixed(1)},${p0.y.toFixed(1)} A${r},${r} 0 0 1 ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
  };

  const f0 = centerZero ? -1 : 0;
  const minorStep = centerZero ? 0.05 : 0.025;
  const minors: number[] = [];
  for (let f = f0; f <= 1.0001; f += minorStep) minors.push(f);

  const needleTip = pt(display, 136);

  return (
    <svg viewBox="0 0 300 190" width={width} style={{ maxWidth: '100%' }}>
      <rect x="1" y="1" width="298" height="188" rx="10" fill="#2a2f38" stroke="#0c0e12" />
      <rect x="9" y="9" width="282" height="172" rx="6" fill="var(--meter-face)" />
      {/* scale arcs */}
      <path d={arc(f0, 1, 128)} fill="none" stroke="var(--meter-ink)" strokeWidth="1.5" />
      {!centerZero && <path d={arc(1, 1.05, 128)} fill="none" stroke="#c22" strokeWidth="3" />}
      {/* minor ticks */}
      {minors.map((f, i) => {
        const a = pt(f, 128);
        const b = pt(f, 133);
        return (
          <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--meter-ink)" strokeWidth="0.7" />
        );
      })}
      {/* major ticks + labels */}
      {ticks.map((t, i) => {
        const a = pt(t.frac, 127);
        const b = pt(t.frac, 137);
        const l = pt(t.frac, 148);
        return (
          <g key={i}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--meter-ink)" strokeWidth="1.6" />
            {t.label !== undefined && (
              <text
                x={l.x}
                y={l.y}
                fontSize="10.5"
                fill="var(--meter-ink)"
                textAnchor="middle"
                fontFamily="Georgia, serif"
              >
                {t.label}
              </text>
            )}
          </g>
        );
      })}
      {/* mirror band */}
      <path d={arc(f0, 1, 120)} fill="none" stroke="#b9b3a2" strokeWidth="5" opacity="0.6" />
      {/* needle */}
      <line
        x1={cx}
        y1={cy}
        x2={needleTip.x}
        y2={needleTip.y}
        stroke="#1a1a1a"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <line
        x1={cx + 2}
        y1={cy}
        x2={needleTip.x + 2}
        y2={needleTip.y + 1.5}
        stroke="#00000022"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="7" fill="#3b3f46" stroke="#1a1a1a" />
      <text
        x={cx}
        y={cy - 28}
        fontSize="11"
        fill="var(--meter-ink)"
        textAnchor="middle"
        fontFamily="Georgia, serif"
      >
        {label}
      </text>
    </svg>
  );
}
