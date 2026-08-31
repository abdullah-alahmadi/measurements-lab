import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import { thermalDeriv } from '../../../engine/control/plants';
import { rk4Step } from '../../../engine/math/ode';
import { rtdR, thermistorR, thermocoupleV } from '../../../engine/sensors/temperature';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { StripChart, type StripSample } from '../../../instruments/StripChart';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { useSimLoop } from '../../../hooks/useSimLoop';

const T_AMB = 25;
// sensor thermal lags: thermocouple bead is fast, sheathed RTD is slow
const TAU = { tc: 1.5, thermistor: 5, rtd: 12 };

const SERIES = [
  { label: 'block °C', color: '#8a97a8' },
  { label: 'thermocouple', color: '#ffd23f' },
  { label: 'thermistor', color: '#5ad48a' },
  { label: 'RTD', color: '#4db8ff' },
];

type SensorSel = 'tc' | 'thermistor' | 'rtd';

export function TempTransducerExperiment({ def }: { def: ExperimentDef }) {
  const [heaterW, setHeaterW] = useState(120);
  const [sensorSel, setSensorSel] = useState<SensorSel>('tc');
  const [speed, setSpeed] = useState(5);
  const [showTheory, setShowTheory] = useState(false);
  const [display, setDisplay] = useState({ T: T_AMB, tc: T_AMB, th: T_AMB, rtd: T_AMB });

  const sim = useRef({ t: 0, T: T_AMB, tc: T_AMB, th: T_AMB, rtd: T_AMB, lastPush: 0 });
  const buffer = useRef<StripSample[]>([]);

  useSimLoop({
    speed,
    step: (dt) => {
      const s = sim.current;
      const f = thermalDeriv({ c: 150, k: 2.5, tAmb: T_AMB });
      s.T = rk4Step((st) => [f(st[0], heaterW)], [s.T], s.t, dt)[0];
      // each sensor follows the block temperature with its own lag
      s.tc += ((s.T - s.tc) / TAU.tc) * dt;
      s.th += ((s.T - s.th) / TAU.thermistor) * dt;
      s.rtd += ((s.T - s.rtd) / TAU.rtd) * dt;
      s.t += dt;
      if (s.t - s.lastPush >= 0.4) {
        s.lastPush = s.t;
        buffer.current.push({ t: s.t, v: [s.T, s.tc, s.th, s.rtd] });
        if (buffer.current.length > 1500) buffer.current.splice(0, 300);
      }
    },
    onFrame: () => {
      const s = sim.current;
      setDisplay({ T: s.T, tc: s.tc, th: s.th, rtd: s.rtd });
    },
  });

  const reset = () => {
    sim.current = { t: 0, T: T_AMB, tc: T_AMB, th: T_AMB, rtd: T_AMB, lastPush: 0 };
    buffer.current = [];
  };

  const raw =
    sensorSel === 'tc'
      ? { value: thermocoupleV(display.tc) * 1000, unit: 'mV', label: 'THERMOCOUPLE OUTPUT' }
      : sensorSel === 'thermistor'
        ? { value: thermistorR(display.th) / 1000, unit: 'kΩ', label: 'THERMISTOR RESISTANCE' }
        : { value: rtdR(display.rtd), unit: 'Ω', label: 'RTD RESISTANCE' };

  const schematic = (
    <svg viewBox="0 0 430 200" style={{ width: '100%', maxWidth: 460 }}>
      <rect x={140} y={50} width={150} height={100} rx={8} fill="#3a2c22" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={215} y={40} fontSize="11.5" fill="#dde4ee" textAnchor="middle">
        heated block · {display.T.toFixed(1)} °C
      </text>
      <path d="M155,140 h10 v-8 h10 v8 h10 v-8 h10 v8 h10 v-8 h10 v8 h10"
        fill="none" stroke={heaterW > 0 ? '#ff6b6b' : '#5d6a7d'} strokeWidth="2.5" />
      <text x={215} y={162} fontSize="10" fill="#8a97a8" textAnchor="middle">heater {heaterW} W</text>
      {/* three probes */}
      {[
        { x: 165, color: '#ffd23f', label: 'TC', tau: TAU.tc },
        { x: 215, color: '#5ad48a', label: 'NTC', tau: TAU.thermistor },
        { x: 265, color: '#4db8ff', label: 'RTD', tau: TAU.rtd },
      ].map((p) => (
        <g key={p.label}>
          <line x1={p.x} y1={20} x2={p.x} y2={70} stroke={p.color} strokeWidth="2" />
          <circle cx={p.x} cy={75} r={5} fill={p.color} />
          <text x={p.x} y={14} fontSize="9.5" fill={p.color} textAnchor="middle">{p.label} τ={p.tau}s</text>
        </g>
      ))}
      <text x={215} y={190} fontSize="11" fill="#8a97a8" textAnchor="middle">
        three sensors measure the same block — with very different lags and outputs
      </text>
    </svg>
  );

  const instruments = (
    <>
      <StripChart buffer={buffer} series={SERIES} timeWindowS={180} yMin={20} yMax={100} yLabel="°C" />
      <DigitalMultimeter value={raw.value} unit={raw.unit} label={raw.label} jitterCounts={1} />
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Heater power" value={heaterW} min={0} max={200} step={5}
          format={(v) => `${v} W`} onChange={setHeaterW} />
        <SegmentedControl
          label="DMM connected to"
          options={[
            { value: 'tc', label: 'Thermocouple' },
            { value: 'thermistor', label: 'Thermistor' },
            { value: 'rtd', label: 'RTD' },
          ]}
          value={sensorSel}
          onChange={setSensorSel}
        />
        <SegmentedControl
          label="Sim speed"
          options={[{ value: 1, label: '×1' }, { value: 5, label: '×5' }, { value: 20, label: '×20' }]}
          value={speed}
          onChange={setSpeed}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
        <div className="ctl" style={{ minWidth: 0 }}>
          <label>&nbsp;</label>
          <button className="toggle-btn" onClick={reset}>reset</button>
        </div>
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Block temperature (true)</td><td className="val">{display.T.toFixed(2)} °C</td></tr>
            <tr><td>Thermocouple reads</td><td className="val">{display.tc.toFixed(2)} °C → {(thermocoupleV(display.tc) * 1000).toFixed(3)} mV</td></tr>
            <tr><td>Thermistor reads</td><td className="val">{display.th.toFixed(2)} °C → {(thermistorR(display.th) / 1000).toFixed(3)} kΩ</td></tr>
            <tr><td>RTD reads</td><td className="val">{display.rtd.toFixed(2)} °C → {rtdR(display.rtd).toFixed(2)} Ω</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Step the heater from 0 to 200 W at ×20 speed and watch the three curves chase the
        block temperature: the thermocouple responds almost instantly, the sheathed RTD
        lags by many seconds. Estimate each sensor's time constant from the chart (63% of
        the step). Then compare outputs on the DMM: microvolts (TC) versus a huge but
        nonlinear resistance swing (NTC) versus a small, clean, linear one (RTD).
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
