// Simple SVG XY plot: a curve, an optional highlighted operating point, and
// auto-scaled axes. Used for sensor transfer curves and histograms.

interface XYPlotProps {
  points: [number, number][];
  marker?: [number, number];
  xLabel: string;
  yLabel: string;
  /** Format functions for tick labels. */
  fmtX?: (x: number) => string;
  fmtY?: (y: number) => string;
  width?: number;
  color?: string;
  /** Draw vertical bars from y=0 instead of a line (histogram mode). */
  bars?: boolean;
}

const sig = (x: number) => {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1000) return `${Number((x / 1000).toPrecision(3))}k`;
  if (a < 0.01) return Number(x.toPrecision(2)).toExponential(0);
  return String(Number(x.toPrecision(3)));
};

export function XYPlot({
  points,
  marker,
  xLabel,
  yLabel,
  fmtX = sig,
  fmtY = sig,
  width = 420,
  color = '#4db8ff',
  bars = false,
}: XYPlotProps) {
  const W = width;
  const H = width * 0.62;
  const padL = 52;
  const padB = 30;
  const padT = 10;
  const padR = 12;

  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]).concat(bars ? [0] : []);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const spanX = x1 - x0 || 1;
  const spanY = y1 - y0 || 1;
  const px = (x: number) => padL + ((x - x0) / spanX) * (W - padL - padR);
  const py = (y: number) => H - padB - ((y - y0) / spanY) * (H - padB - padT);

  const ticks = 4;
  const path = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`)
    .join(' ');
  const barW = points.length > 1 ? Math.max(2, (0.8 * (W - padL - padR)) / points.length) : 8;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} style={{ maxWidth: '100%', background: '#171b22', borderRadius: 8 }}>
      {Array.from({ length: ticks + 1 }, (_, i) => {
        const xv = x0 + (i / ticks) * spanX;
        const yv = y0 + (i / ticks) * spanY;
        return (
          <g key={i} fontSize="9.5" fill="#7d8aa0">
            <line x1={px(xv)} y1={padT} x2={px(xv)} y2={H - padB} stroke="rgba(120,140,170,0.15)" />
            <line x1={padL} y1={py(yv)} x2={W - padR} y2={py(yv)} stroke="rgba(120,140,170,0.15)" />
            <text x={px(xv)} y={H - padB + 12} textAnchor="middle">{fmtX(xv)}</text>
            <text x={padL - 5} y={py(yv) + 3} textAnchor="end">{fmtY(yv)}</text>
          </g>
        );
      })}
      {bars
        ? points.map((p, i) => (
            <rect
              key={i}
              x={px(p[0]) - barW / 2}
              y={py(p[1])}
              width={barW}
              height={Math.max(0, py(0) - py(p[1]))}
              fill={color}
              opacity="0.75"
            />
          ))
        : <path d={path} fill="none" stroke={color} strokeWidth="1.8" />}
      {marker && (
        <>
          <circle cx={px(marker[0])} cy={py(marker[1])} r="4.5" fill="#ffd23f" stroke="#0c0e12" />
          <line x1={px(marker[0])} y1={py(marker[1])} x2={px(marker[0])} y2={H - padB}
            stroke="#ffd23f" strokeWidth="1" strokeDasharray="3 3" opacity="0.6" />
        </>
      )}
      <text x={(padL + W) / 2} y={H - 4} fontSize="10.5" fill="#aeb9c9" textAnchor="middle">{xLabel}</text>
      <text x={12} y={(H - padB) / 2} fontSize="10.5" fill="#aeb9c9" textAnchor="middle"
        transform={`rotate(-90 12 ${(H - padB) / 2})`}>{yLabel}</text>
    </svg>
  );
}
