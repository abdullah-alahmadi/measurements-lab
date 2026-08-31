import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import {
  HYSTERESIS_FRAC,
  ProxSwitch,
  fieldStrength,
  nominalRange,
  type ProxKind,
  type ProxTarget,
} from '../../../engine/sensors/proximity';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const FIELD_TICKS: MeterTick[] = Array.from({ length: 6 }, (_, i) => ({
  frac: i / 5,
  label: String(i * 20),
}));

const TARGET_COLORS: Record<ProxTarget, string> = {
  steel: '#8a97a8',
  aluminum: '#b8c6d8',
  plastic: '#e0a54c',
};

export function ProximityExperiment({ def }: { def: ExperimentDef }) {
  const [kind, setKind] = useState<ProxKind>('inductive');
  const [target, setTarget] = useState<ProxTarget>('steel');
  const [dMm, setDMm] = useState(15);
  const [showTheory, setShowTheory] = useState(false);
  const sw = useRef(new ProxSwitch());

  const on = sw.current.step(kind, target, dMm);
  const range = nominalRange(kind, target);
  const field = fieldStrength(kind, target, dMm);
  const scale = kind === 'optical' ? 2 : 14; // px per mm

  const schematic = (
    <svg viewBox="0 0 430 190" style={{ width: '100%', maxWidth: 460 }}>
      {/* sensor body */}
      <rect x={30} y={70} width={90} height={50} rx={6} fill="#20242c" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={75} y={91} fontSize="10.5" fill="#dde4ee" textAnchor="middle">{kind}</text>
      <text x={75} y={106} fontSize="9.5" fill="#8a97a8" textAnchor="middle">proximity switch</text>
      <circle cx={128} cy={95} r={6} fill={on ? '#5ad48a' : '#2a3140'} stroke="#0c0e12" />
      {/* sensing field */}
      {range > 0 &&
        [1, 0.66, 0.33].map((f) => (
          <ellipse key={f} cx={134} cy={95} rx={range * scale * f * 1.1} ry={30 * f + 12}
            fill="none" stroke={on ? '#5ad48a' : '#4db8ff'} strokeWidth="1"
            strokeDasharray="4 4" opacity={0.5 * f} />
        ))}
      {/* target */}
      <rect x={134 + dMm * scale} y={55} width={16} height={80} rx={2}
        fill={TARGET_COLORS[target]} stroke="#0c0e12" strokeWidth="1" />
      <text x={142 + dMm * scale} y={48} fontSize="9.5" fill={TARGET_COLORS[target]} textAnchor="middle">
        {target}
      </text>
      <line x1={134} y1={160} x2={134 + dMm * scale} y2={160} stroke="#8a97a8" strokeWidth="1" />
      <text x={134 + (dMm * scale) / 2} y={176} fontSize="10" fill="#8a97a8" textAnchor="middle">
        {dMm.toFixed(1)} mm
      </text>
      {range === 0 && (
        <text x={240} y={95} fontSize="11" fill="#ff6b6b">blind to this target material</text>
      )}
    </svg>
  );

  const instruments = (
    <>
      <AnalogMeter deflection={field} label="SENSING FIELD DISTURBANCE · %" ticks={FIELD_TICKS} />
      <div style={{
        fontSize: 15, padding: '8px 22px', borderRadius: 8, fontWeight: 600,
        border: `1px solid ${on ? 'var(--good)' : 'var(--edge)'}`,
        color: on ? 'var(--good)' : 'var(--muted)',
      }}>
        {on ? '● TARGET DETECTED' : '○ no target'}
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Sensor type"
          options={[
            { value: 'inductive', label: 'Inductive' },
            { value: 'capacitive', label: 'Capacitive' },
            { value: 'optical', label: 'Optical (diffuse)' },
          ]}
          value={kind}
          onChange={(k) => {
            setKind(k);
            setDMm((d) => Math.min(d, k === 'optical' ? 120 : 20));
            sw.current.reset();
          }}
        />
        <SegmentedControl
          label="Target material"
          options={[
            { value: 'steel', label: 'Steel' },
            { value: 'aluminum', label: 'Aluminium' },
            { value: 'plastic', label: 'Plastic' },
          ]}
          value={target}
          onChange={(t) => { setTarget(t); sw.current.reset(); }}
        />
        <Slider label="Target distance" value={dMm} min={0.5} max={kind === 'optical' ? 120 : 20} step={0.1}
          format={(v) => `${v.toFixed(1)} mm`} onChange={setDMm} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Nominal switching distance</td>
              <td className="val">{range === 0 ? 'undetectable' : `${range.toFixed(1)} mm`}</td></tr>
            {range > 0 && (
              <>
                <tr><td>Release distance (hysteresis +{HYSTERESIS_FRAC * 100} %)</td>
                  <td className="val">{(range * (1 + HYSTERESIS_FRAC)).toFixed(1)} mm</td></tr>
                <tr><td>Field disturbance now</td><td className="val">{(field * 100).toFixed(0)} %</td></tr>
              </>
            )}
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Creep the target in until the switch trips, note the distance, then back it out and
        note where it releases — the difference is the differential travel (hysteresis)
        that stops the output chattering. Compare materials: the inductive sensor sees
        steel at 8 mm, aluminium only at 3.2 mm (correction factor 0.4), and plastic not
        at all; the capacitive sensor sees everything; the optical one reaches furthest
        but depends on reflectivity.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
