// Diamond four-arm bridge schematic with a detector across the middle and a
// source on the left. Arm contents are given as short label/value strings.

import { MeterSym, SourceV, Wire } from './symbols';

export interface ArmSpec {
  label: string;
  value?: string;
}

interface BridgeSchematicProps {
  /** top-left, top-right, bottom-left, bottom-right arms. */
  tl: ArmSpec;
  tr: ArmSpec;
  bl: ArmSpec;
  br: ArmSpec;
  detector?: string;
  sourceLabel?: string;
  sourceValue?: string;
  caption?: string;
}

const T = { x: 235, y: 26 };
const L = { x: 120, y: 112 };
const R = { x: 350, y: 112 };
const B = { x: 235, y: 198 };

function Arm({ from, to, spec, side }: {
  from: { x: number; y: number };
  to: { x: number; y: number };
  spec: ArmSpec;
  side: 'left' | 'right';
}) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const off = side === 'left' ? -1 : 1;
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#aeb9c9" strokeWidth="1.6" />
      <rect x={mx - 26} y={my - 13} width={52} height={26} rx={4} fill="#1d232d" stroke="#aeb9c9" strokeWidth="1.4" />
      <text x={mx} y={my + 4} fontSize="10.5" fill="#dde4ee" textAnchor="middle">{spec.label}</text>
      {spec.value && (
        <text x={mx + off * 34} y={my + 4} fontSize="10" fill="#ffb454" textAnchor={side === 'left' ? 'end' : 'start'}>
          {spec.value}
        </text>
      )}
    </g>
  );
}

export function BridgeSchematic({
  tl, tr, bl, br, detector = 'G', sourceLabel, sourceValue, caption,
}: BridgeSchematicProps) {
  return (
    <svg viewBox="0 0 440 240" style={{ width: '100%', maxWidth: 470 }}>
      <Arm from={T} to={L} spec={tl} side="left" />
      <Arm from={T} to={R} spec={tr} side="right" />
      <Arm from={L} to={B} spec={bl} side="left" />
      <Arm from={R} to={B} spec={br} side="right" />
      {/* detector across L–R */}
      <line x1={L.x} y1={L.y} x2={235 - 32} y2={112} stroke="#aeb9c9" strokeWidth="1.6" />
      <line x1={235 + 32} y1={112} x2={R.x} y2={R.y} stroke="#aeb9c9" strokeWidth="1.6" />
      <MeterSym x={235} y={112} kind={detector} lead={0} />
      {/* source: left rail from T around to B */}
      <SourceV x={62} y={26} h={172} label={sourceLabel} value={sourceValue} />
      <Wire points={[[62, 26], [T.x, T.y]]} />
      <Wire points={[[62, 198], [B.x, B.y]]} />
      {[T, L, R, B].map((n, i) => (
        <circle key={i} cx={n.x} cy={n.y} r="3" fill="#aeb9c9" />
      ))}
      {caption && (
        <text x={235} y={232} fontSize="11.5" fill="#8a97a8" textAnchor="middle">{caption}</text>
      )}
    </svg>
  );
}
