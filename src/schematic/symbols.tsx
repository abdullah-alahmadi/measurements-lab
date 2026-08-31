// Shared SVG schematic symbols. All coordinates are in the parent <svg>'s
// user space; components render a <g> at the given anchor.

const INK = '#aeb9c9';
const LABEL = '#dde4ee';
const VALUE = '#ffb454';

export function Wire({ points }: { points: [number, number][] }) {
  return (
    <polyline
      points={points.map((p) => p.join(',')).join(' ')}
      fill="none"
      stroke={INK}
      strokeWidth="1.6"
    />
  );
}

export function NodeDot({ x, y }: { x: number; y: number }) {
  return <circle cx={x} cy={y} r="3" fill={INK} />;
}

/** Horizontal resistor: leads from (x,y) to (x+w,y), zigzag centred. */
export function ResistorH({
  x, y, w = 64, label, value,
}: { x: number; y: number; w?: number; label?: string; value?: string }) {
  const zx = x + (w - 36) / 2;
  const d = `M${x},${y} H${zx} l3,-7 6,14 6,-14 6,14 6,-14 6,14 3,-7 H${x + w}`;
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      {label && <text x={x + w / 2} y={y - 13} fontSize="12" fill={LABEL} textAnchor="middle">{label}</text>}
      {value && <text x={x + w / 2} y={y + 22} fontSize="11" fill={VALUE} textAnchor="middle">{value}</text>}
    </g>
  );
}

/** Vertical resistor: leads from (x,y) down to (x,y+h). */
export function ResistorV({
  x, y, h = 64, label, value,
}: { x: number; y: number; h?: number; label?: string; value?: string }) {
  const zy = y + (h - 36) / 2;
  const d = `M${x},${y} V${zy} l-7,3 14,6 -14,6 14,6 -14,6 14,6 -7,3 V${y + h}`;
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      {label && <text x={x + 16} y={y + h / 2 - 2} fontSize="12" fill={LABEL}>{label}</text>}
      {value && <text x={x + 16} y={y + h / 2 + 13} fontSize="11" fill={VALUE}>{value}</text>}
    </g>
  );
}

/** DC source: circle with +/− marks, leads top (x, y) and bottom (x, y+h). */
export function SourceV({
  x, y, h = 70, label, value,
}: { x: number; y: number; h?: number; label?: string; value?: string }) {
  const cy = y + h / 2;
  const r = 16;
  return (
    <g>
      <line x1={x} y1={y} x2={x} y2={cy - r} stroke={INK} strokeWidth="1.6" />
      <line x1={x} y1={cy + r} x2={x} y2={y + h} stroke={INK} strokeWidth="1.6" />
      <circle cx={x} cy={cy} r={r} fill="none" stroke={INK} strokeWidth="1.6" />
      <text x={x} y={cy - 4} fontSize="11" fill={INK} textAnchor="middle">+</text>
      <text x={x} y={cy + 11} fontSize="12" fill={INK} textAnchor="middle">−</text>
      {label && <text x={x - 24} y={cy - 2} fontSize="12" fill={LABEL} textAnchor="end">{label}</text>}
      {value && <text x={x - 24} y={cy + 13} fontSize="11" fill={VALUE} textAnchor="end">{value}</text>}
    </g>
  );
}

export function Ground({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth="1.6">
      <line x1={x} y1={y} x2={x} y2={y + 8} />
      <line x1={x - 10} y1={y + 8} x2={x + 10} y2={y + 8} />
      <line x1={x - 6} y1={y + 12} x2={x + 6} y2={y + 12} />
      <line x1={x - 2} y1={y + 16} x2={x + 2} y2={y + 16} />
    </g>
  );
}

/** Round meter symbol (V, A, G…). Horizontal leads by default; `vertical`
 * puts the leads top/bottom while keeping the letter upright. */
export function MeterSym({
  x, y, kind, lead = 14, vertical = false,
}: { x: number; y: number; kind: string; lead?: number; vertical?: boolean }) {
  return (
    <g>
      {vertical ? (
        <>
          <line x1={x} y1={y - 16 - lead} x2={x} y2={y - 16} stroke={INK} strokeWidth="1.6" />
          <line x1={x} y1={y + 16} x2={x} y2={y + 16 + lead} stroke={INK} strokeWidth="1.6" />
        </>
      ) : (
        <>
          <line x1={x - 16 - lead} y1={y} x2={x - 16} y2={y} stroke={INK} strokeWidth="1.6" />
          <line x1={x + 16} y1={y} x2={x + 16 + lead} y2={y} stroke={INK} strokeWidth="1.6" />
        </>
      )}
      <circle cx={x} cy={y} r="16" fill="none" stroke={VALUE} strokeWidth="1.8" />
      <text x={x} y={y + 5} fontSize="13" fill={VALUE} textAnchor="middle" fontStyle="italic">{kind}</text>
    </g>
  );
}
