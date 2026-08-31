import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const SUPPLY = 12; // amplifier rails, ±V

const OUT_TICKS: MeterTick[] = Array.from({ length: 7 }, (_, i) => ({
  frac: -1 + i / 3,
  label: String(-12 + i * 4),
}));

export function SetpointErrorAmpExperiment({ def }: { def: ExperimentDef }) {
  const [vSet, setVSet] = useState(5);
  const [vFb, setVFb] = useState(4);
  const [gain, setGain] = useState(10);
  const [showTheory, setShowTheory] = useState(false);

  const error = vSet - vFb;
  const ideal = gain * error;
  const vOut = Math.max(-SUPPLY, Math.min(SUPPLY, ideal));
  const saturated = Math.abs(ideal) > SUPPLY;

  const schematic = (
    <svg viewBox="0 0 430 210" style={{ width: '100%', maxWidth: 460 }}>
      {/* summing junction */}
      <circle cx={150} cy={90} r={16} fill="none" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={150} y={95} fontSize="13" fill="#dde4ee" textAnchor="middle">Σ</text>
      {/* amplifier triangle */}
      <path d="M230,60 L230,120 L300,90 Z" fill="none" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={252} y={94} fontSize="11" fill="#dde4ee">×{Math.round(gain)}</text>
      {/* wires */}
      <line x1={30} y1={70} x2={134} y2={82} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={30} y1={130} x2={134} y2={98} stroke="#4db8ff" strokeWidth="1.6" />
      <line x1={166} y1={90} x2={230} y2={90} stroke="#5ad48a" strokeWidth="1.6" />
      <line x1={300} y1={90} x2={390} y2={90} stroke="#ff8c42" strokeWidth="1.6" />
      <text x={30} y={60} fontSize="11" fill="#ffd23f">setpoint pot  {vSet.toFixed(2)} V</text>
      <text x={30} y={148} fontSize="11" fill="#4db8ff">feedback pot  {vFb.toFixed(2)} V  (−)</text>
      <text x={198} y={78} fontSize="11" fill="#5ad48a" textAnchor="middle">error</text>
      <text x={345} y={78} fontSize="11" fill="#ff8c42" textAnchor="middle">to actuator</text>
      <text x={265} y={140} fontSize="10.5" fill="#8a97a8">supply rails ±{SUPPLY} V</text>
      <text x={215} y={185} fontSize="11" fill="#8a97a8" textAnchor="middle">
        the front end of every closed-loop controller: error = setpoint − feedback
      </text>
    </svg>
  );

  const instruments = (
    <>
      <DigitalMultimeter value={error} unit="V" label="ERROR VOLTAGE" jitterCounts={0} />
      <AnalogMeter
        deflection={vOut / SUPPLY}
        centerZero
        ticks={OUT_TICKS}
        label="AMPLIFIER OUTPUT · ±12 V"
      />
      <div style={{ fontSize: 13, color: saturated ? 'var(--bad)' : 'var(--muted)' }}>
        {saturated ? '● SATURATED — output clipped at the rail' : '○ linear region'}
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Setpoint potentiometer" value={vSet} min={0} max={10} step={0.05}
          format={(v) => `${v.toFixed(2)} V`} onChange={setVSet} />
        <Slider label="Feedback potentiometer (process value)" value={vFb} min={0} max={10} step={0.05}
          format={(v) => `${v.toFixed(2)} V`} onChange={setVFb} />
        <Slider label="Amplifier gain" value={gain} min={1} max={100} log
          format={(v) => `×${Math.round(v)}`} onChange={setGain} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Error e = Vset − Vfb</td><td className="val">{error.toFixed(3)} V</td></tr>
            <tr><td>Ideal output G·e</td><td className="val">{ideal.toFixed(2)} V</td></tr>
            <tr><td>Actual output (clipped to ±{SUPPLY} V)</td><td className="val">{vOut.toFixed(2)} V</td></tr>
            <tr><td>Error that saturates: ±{SUPPLY} V / G</td>
              <td className="val">±{(SUPPLY / gain).toFixed(3)} V</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        With gain ×10, sweep the feedback pot through the setpoint and watch the output
        swing. Raise the gain to ×100: now a 0.12 V error already slams the output into
        the rail — high gain means precision in the linear region but a tiny proportional
        band. This trade-off is exactly what the PID experiment explores next.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
