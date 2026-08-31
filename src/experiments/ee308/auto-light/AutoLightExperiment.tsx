import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import { Pid } from '../../../engine/control/pid';
import { lampDeriv } from '../../../engine/control/plants';
import { rk4Step } from '../../../engine/math/ode';
import { StripChart, type StripSample } from '../../../instruments/StripChart';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SevenSeg } from '../../../instruments/controls/SevenSeg';
import { Slider } from '../../../instruments/controls/Slider';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { useSimLoop } from '../../../hooks/useSimLoop';

const LAMP_GAIN = 10; // lux per % power
const LAMP_TAU = 0.4;

const SERIES = [
  { label: 'setpoint lux', color: '#8a97a8' },
  { label: 'measured lux', color: '#ffd23f' },
  { label: 'lamp %', color: '#4db8ff' },
];

export function AutoLightExperiment({ def }: { def: ExperimentDef }) {
  const [closedLoop, setClosedLoop] = useState(true);
  const [sp, setSp] = useState(500);
  const [manualPct, setManualPct] = useState(50);
  const [kp, setKp] = useState(0.2);
  const [ki, setKi] = useState(1.5);
  const [ambient, setAmbient] = useState(100);
  const [display, setDisplay] = useState({ lux: 0, u: 0 });

  const sim = useRef({ t: 0, lampLux: 0, u: 0, lastPush: 0 });
  const pid = useRef(new Pid({ kp: 0.2, ki: 1.5, kd: 0, outMin: 0, outMax: 100 }));
  const buffer = useRef<StripSample[]>([]);

  pid.current.params = { kp, ki, kd: 0, outMin: 0, outMax: 100 };

  useSimLoop({
    step: (dt) => {
      const s = sim.current;
      const lux = s.lampLux + ambient; // what the LDR sees
      const u = closedLoop ? pid.current.step(sp, lux, dt) : manualPct;
      const f = lampDeriv({ tau: LAMP_TAU, gain: LAMP_GAIN });
      s.lampLux = rk4Step((st) => [f(st[0], u)], [s.lampLux], s.t, dt)[0];
      s.t += dt;
      s.u = u;
      if (s.t - s.lastPush >= 0.05) {
        s.lastPush = s.t;
        buffer.current.push({ t: s.t, v: [closedLoop ? sp : NaN, s.lampLux + ambient, u] });
        if (buffer.current.length > 1500) buffer.current.splice(0, 300);
      }
    },
    onFrame: () => setDisplay({ lux: sim.current.lampLux + ambient, u: sim.current.u }),
  });

  const reset = () => {
    sim.current = { t: 0, lampLux: 0, u: 0, lastPush: 0 };
    buffer.current = [];
    pid.current.reset();
  };

  const lampGlow = Math.min(1, display.u / 100);

  const schematic = (
    <svg viewBox="0 0 430 210" style={{ width: '100%', maxWidth: 460 }}>
      {/* lamp */}
      <circle cx={300} cy={70} r={26} fill={`rgba(255,210,63,${0.15 + 0.85 * lampGlow})`}
        stroke="#aeb9c9" strokeWidth="1.6" />
      <line x1={288} y1={88} x2={312} y2={88} stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={300} y={34} fontSize="11" fill="#dde4ee" textAnchor="middle">lamp {display.u.toFixed(0)} %</text>
      {/* light rays to LDR */}
      {[0, 1, 2].map((i) => (
        <line key={i} x1={300 + (i - 1) * 12} y1={98} x2={300 + (i - 1) * 20} y2={130}
          stroke="#ffd23f" strokeWidth="1.2" opacity={0.2 + 0.8 * lampGlow} strokeDasharray="4 3" />
      ))}
      {/* ambient */}
      <text x={392} y={60} fontSize="10.5" fill="#8a97a8" textAnchor="end">ambient</text>
      <text x={392} y={73} fontSize="10.5" fill="#8a97a8" textAnchor="end">{ambient} lux</text>
      {[0, 1].map((i) => (
        <line key={i} x1={385} y1={80 + i * 8} x2={345} y2={120 + i * 6}
          stroke="#8a97a8" strokeWidth="1" strokeDasharray="3 3" />
      ))}
      {/* LDR */}
      <rect x={270} y={132} width={60} height={22} rx={4} fill="none" stroke="#5ad48a" strokeWidth="1.6" />
      <text x={300} y={147} fontSize="10.5" fill="#5ad48a" textAnchor="middle">LDR</text>
      {/* controller */}
      <rect x={40} y={80} width={140} height={40} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={110} y={97} fontSize="11" fill="#dde4ee" textAnchor="middle">
        {closedLoop ? 'PI light controller' : 'manual dimmer'}
      </text>
      <text x={110} y={111} fontSize="10" fill="#8a97a8" textAnchor="middle">
        {closedLoop ? `SP ${sp} lux` : `${manualPct} %`}
      </text>
      <line x1={180} y1={90} x2={274} y2={70} stroke="#4db8ff" strokeWidth="1.6" />
      <polyline points="270,143 200,143 200,120 180,113" fill="none" stroke="#5ad48a" strokeWidth="1.4" strokeDasharray="4 3" />
      <text x={215} y={168} fontSize="10.5" fill="#8a97a8" textAnchor="middle">
        {closedLoop ? 'closed loop: LDR feedback → controller → lamp' : 'open loop: no feedback'}
      </text>
    </svg>
  );

  const instruments = (
    <>
      <StripChart buffer={buffer} series={SERIES} timeWindowS={20} yMin={0} yMax={1100} yLabel="lux / %×10" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <SevenSeg text={display.lux.toFixed(0).padStart(5, ' ')} height={34} />
        <span style={{ fontSize: 13, color: 'var(--accent-2)' }}>lux at the LDR</span>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Mode"
          options={[{ value: 1, label: 'Closed loop (auto)' }, { value: 0, label: 'Open loop (manual)' }]}
          value={closedLoop ? 1 : 0}
          onChange={(v) => { setClosedLoop(v === 1); reset(); }}
        />
        {closedLoop ? (
          <Slider label="Brightness setpoint" value={sp} min={100} max={1000} step={10}
            format={(v) => `${v} lux`} onChange={setSp} />
        ) : (
          <Slider label="Lamp power (manual)" value={manualPct} min={0} max={100} step={1}
            format={(v) => `${v} %`} onChange={setManualPct} />
        )}
        <Slider label="Ambient light (disturbance)" value={ambient} min={0} max={500} step={10}
          format={(v) => `${v} lux`} onChange={setAmbient} />
        {closedLoop && (
          <>
            <Slider label="Kp" value={kp} min={0} max={1} step={0.01}
              format={(v) => v.toFixed(2)} onChange={setKp} />
            <Slider label="Ki" value={ki} min={0} max={5} step={0.1}
              format={(v) => v.toFixed(1)} onChange={setKi} />
          </>
        )}
        <div className="ctl" style={{ minWidth: 0 }}>
          <label>&nbsp;</label>
          <button className="toggle-btn" onClick={reset}>reset</button>
        </div>
      </div>
      <p className="hint">
        In manual mode, set the lamp so the LDR reads 500 lux — then sweep the ambient
        light and watch the reading drift away: open loop cannot reject disturbances.
        Switch to closed loop and sweep ambient again: the controller dims the lamp to
        hold the setpoint (until ambient alone exceeds it and the lamp hits 0% — a
        controller can only push one way).
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
