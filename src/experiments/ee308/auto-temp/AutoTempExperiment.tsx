import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import { OnOff, Pid } from '../../../engine/control/pid';
import { thermalDeriv } from '../../../engine/control/plants';
import { rk4Step } from '../../../engine/math/ode';
import { StripChart, type StripSample } from '../../../instruments/StripChart';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SevenSeg } from '../../../instruments/controls/SevenSeg';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { useSimLoop } from '../../../hooks/useSimLoop';

const HEATER_MAX_W = 400;
const T_AMB = 25;

const SERIES = [
  { label: 'setpoint °C', color: '#8a97a8' },
  { label: 'oven °C', color: '#ff8c42' },
  { label: 'heater %', color: '#4db8ff' },
];

export function AutoTempExperiment({ def }: { def: ExperimentDef }) {
  const [mode, setMode] = useState<'onoff' | 'pid'>('onoff');
  const [sp, setSp] = useState(60);
  const [band, setBand] = useState(4);
  const [kp, setKp] = useState(20);
  const [ki, setKi] = useState(1);
  const [doorOpen, setDoorOpen] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [display, setDisplay] = useState({ T: T_AMB, u: 0 });

  const sim = useRef({ t: 0, T: T_AMB, u: 0, lastPush: 0 });
  const pid = useRef(new Pid({ kp: 20, ki: 1, kd: 0, outMin: 0, outMax: 100 }));
  const onoff = useRef(new OnOff(4));
  const buffer = useRef<StripSample[]>([]);

  pid.current.params = { kp, ki, kd: 0, outMin: 0, outMax: 100 };
  onoff.current.band = band;

  useSimLoop({
    speed,
    step: (dt) => {
      const s = sim.current;
      const u = mode === 'pid' ? pid.current.step(sp, s.T, dt) : onoff.current.step(sp, s.T) ? 100 : 0;
      // door open: heat leaks three times faster
      const f = thermalDeriv({ c: 200, k: doorOpen ? 6 : 2, tAmb: T_AMB });
      s.T = rk4Step((st) => [f(st[0], (u / 100) * HEATER_MAX_W)], [s.T], s.t, dt)[0];
      s.t += dt;
      s.u = u;
      if (s.t - s.lastPush >= 0.4) {
        s.lastPush = s.t;
        buffer.current.push({ t: s.t, v: [sp, s.T, u] });
        if (buffer.current.length > 1500) buffer.current.splice(0, 300);
      }
    },
    onFrame: () => setDisplay({ T: sim.current.T, u: sim.current.u }),
  });

  const reset = () => {
    sim.current = { t: 0, T: T_AMB, u: 0, lastPush: 0 };
    buffer.current = [];
    pid.current.reset();
    onoff.current.reset();
  };

  const heaterOn = display.u > 1;

  const schematic = (
    <svg viewBox="0 0 430 210" style={{ width: '100%', maxWidth: 460 }}>
      {/* oven */}
      <rect x={250} y={40} width={150} height={120} rx={8} fill="none" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={325} y={30} fontSize="11.5" fill="#dde4ee" textAnchor="middle">oven (C = 200 J/K)</text>
      {/* heater element */}
      <path d="M265,140 h12 v-10 h12 v10 h12 v-10 h12 v10 h12 v-10 h12 v10 h12"
        fill="none" stroke={heaterOn ? '#ff6b6b' : '#5d6a7d'} strokeWidth="2.5" />
      <text x={325} y={122} fontSize="10" fill={heaterOn ? '#ff6b6b' : '#5d6a7d'} textAnchor="middle">
        heater {display.u.toFixed(0)} %
      </text>
      {/* thermometer */}
      <circle cx={290} cy={70} r={10} fill="none" stroke="#ff8c42" strokeWidth="1.6" />
      <line x1={290} y1={60} x2={290} y2={48} stroke="#ff8c42" strokeWidth="1.6" />
      <text x={308} y={74} fontSize="10.5" fill="#ff8c42">{display.T.toFixed(1)} °C</text>
      {/* door */}
      <line x1={400} y1={40} x2={doorOpen ? 425 : 400} y2={doorOpen ? 65 : 160} stroke="#dde4ee" strokeWidth="3" />
      <text x={392} y={180} fontSize="10.5" fill={doorOpen ? '#ff6b6b' : '#8a97a8'} textAnchor="end">
        door {doorOpen ? 'OPEN (heat leak ×3)' : 'closed'}
      </text>
      {/* controller */}
      <rect x={40} y={70} width={130} height={40} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={105} y={87} fontSize="11" fill="#dde4ee" textAnchor="middle">
        {mode === 'pid' ? 'PID controller' : 'thermostat (on/off)'}
      </text>
      <text x={105} y={101} fontSize="10" fill="#8a97a8" textAnchor="middle">SP {sp} °C</text>
      <line x1={170} y1={90} x2={250} y2={135} stroke="#4db8ff" strokeWidth="1.6" />
      <polyline points="290,80 290,90 210,90 210,60 250,60" fill="none" stroke="#ff8c42" strokeWidth="1.2" strokeDasharray="4 3" opacity="0" />
      <polyline points="250,70 200,70 200,80 170,80" fill="none" stroke="#ff8c42" strokeWidth="1.4" strokeDasharray="4 3" />
      <text x={205} y={62} fontSize="10" fill="#ff8c42">T feedback</text>
    </svg>
  );

  const instruments = (
    <>
      <StripChart buffer={buffer} series={SERIES} timeWindowS={240} yMin={20} yMax={105} yLabel="°C / %" />
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <SevenSeg text={display.T.toFixed(1).padStart(5, ' ')} height={34} />
        <span style={{ fontSize: 13, color: 'var(--accent-2)' }}>°C</span>
        <span style={{
          fontSize: 12, padding: '3px 10px', borderRadius: 6,
          border: `1px solid ${heaterOn ? 'var(--bad)' : 'var(--edge)'}`,
          color: heaterOn ? 'var(--bad)' : 'var(--muted)',
        }}>
          {heaterOn ? '● HEATER' : '○ heater'}
        </span>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Controller"
          options={[{ value: 'onoff', label: 'On/Off thermostat' }, { value: 'pid', label: 'PID' }]}
          value={mode}
          onChange={(m) => { setMode(m); reset(); }}
        />
        <Slider label="Setpoint" value={sp} min={30} max={90} step={1}
          format={(v) => `${v} °C`} onChange={setSp} />
        {mode === 'onoff' ? (
          <Slider label="Hysteresis band" value={band} min={1} max={10} step={0.5}
            format={(v) => `±${(v / 2).toFixed(1)} °C`} onChange={setBand} />
        ) : (
          <>
            <Slider label="Kp" value={kp} min={0} max={60} step={1}
              format={(v) => v.toFixed(0)} onChange={setKp} />
            <Slider label="Ki" value={ki} min={0} max={4} step={0.05}
              format={(v) => v.toFixed(2)} onChange={setKi} />
          </>
        )}
        <SegmentedControl
          label="Sim speed"
          options={[{ value: 1, label: '×1' }, { value: 5, label: '×5' }, { value: 20, label: '×20' }]}
          value={speed}
          onChange={setSpeed}
        />
        <Toggle label="Open the door" on={doorOpen} onChange={setDoorOpen} />
        <div className="ctl" style={{ minWidth: 0 }}>
          <label>&nbsp;</label>
          <button className="toggle-btn" onClick={reset}>reset</button>
        </div>
      </div>
      <p className="hint">
        Run the thermostat at ×20 speed: the temperature saw-tooths inside the hysteresis
        band and the heater bangs full-on/full-off — fine for an oven, terrible for a
        precision bath. Switch to PID: the heater throttles smoothly and the temperature
        holds flat. Open the door under each controller and watch how they fight the leak.
        Note the on/off cycle period versus band width — a classic exam question.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
