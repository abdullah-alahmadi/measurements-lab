import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import { OnOff, Pid } from '../../../engine/control/pid';
import { firstOrderDeriv } from '../../../engine/control/plants';
import { rk4Step } from '../../../engine/math/ode';
import { StripChart, type StripSample } from '../../../instruments/StripChart';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SevenSeg } from '../../../instruments/controls/SevenSeg';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { useSimLoop } from '../../../hooks/useSimLoop';

const SERIES = [
  { label: 'setpoint', color: '#8a97a8' },
  { label: 'process value', color: '#ffd23f' },
  { label: 'output %', color: '#4db8ff' },
];

export function PidOnOffExperiment({ def }: { def: ExperimentDef }) {
  const [mode, setMode] = useState<'pid' | 'onoff'>('pid');
  const [sp, setSp] = useState(50);
  const [kp, setKp] = useState(2);
  const [ki, setKi] = useState(0);
  const [kd, setKd] = useState(0);
  const [band, setBand] = useState(4);
  const [tau, setTau] = useState(3);
  const [disturb, setDisturb] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [display, setDisplay] = useState({ y: 0, u: 0 });

  const sim = useRef({ t: 0, y: 0, u: 0, lastPush: 0 });
  const pid = useRef(new Pid({ kp: 2, ki: 0, kd: 0, outMin: 0, outMax: 100 }));
  const onoff = useRef(new OnOff(4));
  const buffer = useRef<StripSample[]>([]);

  // keep controller params in sync with the sliders
  pid.current.params = { kp, ki, kd, outMin: 0, outMax: 100 };
  onoff.current.band = band;

  useSimLoop({
    speed,
    step: (dt) => {
      const s = sim.current;
      const u = mode === 'pid' ? pid.current.step(sp, s.y, dt) : onoff.current.step(sp, s.y) ? 100 : 0;
      const d = disturb ? -30 : 0;
      const f = firstOrderDeriv(tau, 1);
      s.y = rk4Step((st) => [f(st[0], u, d)], [s.y], s.t, dt)[0];
      s.t += dt;
      s.u = u;
      if (s.t - s.lastPush >= 0.08) {
        s.lastPush = s.t;
        buffer.current.push({ t: s.t, v: [sp, s.y, u] });
        if (buffer.current.length > 1500) buffer.current.splice(0, 300);
      }
    },
    onFrame: () => setDisplay({ y: sim.current.y, u: sim.current.u }),
  });

  const reset = () => {
    sim.current = { t: 0, y: 0, u: 0, lastPush: 0 };
    buffer.current = [];
    pid.current.reset();
    onoff.current.reset();
  };

  const schematic = (
    <svg viewBox="0 0 430 180" style={{ width: '100%', maxWidth: 460 }}>
      <circle cx={95} cy={70} r={14} fill="none" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={95} y={75} fontSize="12" fill="#dde4ee" textAnchor="middle">Σ</text>
      {[
        { x: 145, w: 110, label: mode === 'pid' ? 'PID controller' : 'On/Off + hysteresis' },
        { x: 295, w: 110, label: `plant  τ=${tau.toFixed(1)} s` },
      ].map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={52} width={b.w} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
          <text x={b.x + b.w / 2} y={74} fontSize="11" fill="#dde4ee" textAnchor="middle">{b.label}</text>
        </g>
      ))}
      <line x1={20} y1={70} x2={81} y2={70} stroke="#8a97a8" strokeWidth="1.6" />
      <line x1={109} y1={70} x2={145} y2={70} stroke="#5ad48a" strokeWidth="1.6" />
      <line x1={255} y1={70} x2={295} y2={70} stroke="#4db8ff" strokeWidth="1.6" />
      <line x1={405} y1={70} x2={420} y2={70} stroke="#ffd23f" strokeWidth="1.6" />
      {/* feedback path */}
      <polyline points="412,70 412,135 95,135 95,84" fill="none" stroke="#ffd23f" strokeWidth="1.6" />
      <text x={30} y={60} fontSize="11" fill="#8a97a8">SP</text>
      <text x={122} y={60} fontSize="11" fill="#5ad48a">e</text>
      <text x={270} y={60} fontSize="11" fill="#4db8ff">u</text>
      <text x={418} y={58} fontSize="11" fill="#ffd23f" textAnchor="end">PV</text>
      <text x={253} y={152} fontSize="10.5" fill="#8a97a8" textAnchor="middle">disturbance d {disturb ? '= −30 (active)' : '= 0'}</text>
    </svg>
  );

  const instruments = (
    <>
      <StripChart buffer={buffer} series={SERIES} timeWindowS={30} yMin={0} yMax={110} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <SevenSeg text={display.y.toFixed(1).padStart(5, ' ')} height={32} />
        <span style={{ fontSize: 13, color: 'var(--accent-2)' }}>PV</span>
        <SevenSeg text={display.u.toFixed(0).padStart(3, ' ')} height={32} color="#7fe3ff" />
        <span style={{ fontSize: 13, color: 'var(--accent)' }}>out %</span>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Controller"
          options={[{ value: 'pid', label: 'PID' }, { value: 'onoff', label: 'On/Off' }]}
          value={mode}
          onChange={(m) => { setMode(m); reset(); }}
        />
        <Slider label="Setpoint" value={sp} min={0} max={100} step={1}
          format={(v) => `${v}`} onChange={setSp} />
        <Slider label="Plant time constant τ" value={tau} min={0.5} max={10} step={0.5}
          format={(v) => `${v.toFixed(1)} s`} onChange={setTau} />
        <SegmentedControl
          label="Sim speed"
          options={[{ value: 1, label: '×1' }, { value: 5, label: '×5' }]}
          value={speed}
          onChange={setSpeed}
        />
        <Toggle label="Load disturbance" on={disturb} onChange={setDisturb} />
        <div className="ctl" style={{ minWidth: 0 }}>
          <label>&nbsp;</label>
          <button className="toggle-btn" onClick={reset}>reset</button>
        </div>
      </div>
      <div className="control-row" style={{ marginTop: 10 }}>
        {mode === 'pid' ? (
          <>
            <Slider label="Kp (proportional)" value={kp} min={0} max={20} step={0.1}
              format={(v) => v.toFixed(1)} onChange={setKp} />
            <Slider label="Ki (integral)" value={ki} min={0} max={5} step={0.05}
              format={(v) => v.toFixed(2)} onChange={setKi} />
            <Slider label="Kd (derivative)" value={kd} min={0} max={10} step={0.1}
              format={(v) => v.toFixed(1)} onChange={setKd} />
          </>
        ) : (
          <Slider label="Hysteresis band" value={band} min={1} max={20} step={0.5}
            format={(v) => `±${(v / 2).toFixed(1)}`} onChange={setBand} />
        )}
      </div>
      <p className="hint">
        Start with Kp only (Ki = Kd = 0): the PV settles <i>below</i> the setpoint — the
        proportional offset. Add a little Ki and watch the offset disappear; add too much
        and it overshoots and rings. Now switch to On/Off: it can never settle — it limit-
        cycles inside the hysteresis band forever. Kick in the load disturbance with each
        controller and compare the recovery.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
