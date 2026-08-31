import { useMemo, useState, type ReactNode } from 'react';
import type { ExperimentDef } from '../..';
import { fromSettings, type FgSettings } from '../../../engine/math/waveforms';
import { FunctionGenerator } from '../../../instruments/FunctionGenerator';
import { Oscilloscope, fmtTdiv, fmtVdiv } from '../../../instruments/Oscilloscope';
import { SpectrumAnalyzer } from '../../../instruments/SpectrumAnalyzer';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SelectControl } from '../../../instruments/controls/SelectControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const TIME_DIVS = [50e-6, 100e-6, 200e-6, 500e-6, 1e-3, 2e-3, 5e-3, 10e-3];
const VOLT_DIVS = [0.1, 0.2, 0.5, 1, 2, 5];

function Block({ x, y, w, label }: { x: number; y: number; w: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={x + w / 2} y={y + 22} fontSize="12" fill="#dde4ee" textAnchor="middle">{label}</text>
    </g>
  );
}

export function ScopeSpectrumExperiment({ def }: { def: ExperimentDef }) {
  const [fg1, setFg1] = useState<FgSettings>({ wave: 'sine', freq: 1000, amp: 2, offset: 0, duty: 0.5 });
  const [fg2, setFg2] = useState<FgSettings>({ wave: 'sine', freq: 1500, amp: 2, offset: 0, duty: 0.5 });
  const [ch2On, setCh2On] = useState(false);
  const [timePerDiv, setTimePerDiv] = useState(500e-6);
  const [vdiv1, setVdiv1] = useState(1);
  const [vdiv2, setVdiv2] = useState(1);
  const [trigLevel, setTrigLevel] = useState(0);
  const [trigEdge, setTrigEdge] = useState<'rising' | 'falling'>('rising');
  const [xy, setXy] = useState(false);

  const wave1 = useMemo(() => fromSettings(fg1), [fg1]);
  const wave2 = useMemo(() => fromSettings(fg2), [fg2]);

  // sample fast enough for the highest FG frequency; cap for FFT cost
  const fs = Math.min(1e6, Math.max(fg1.freq * 32, 8192));

  const schematic = (
    <svg viewBox="0 0 430 200" style={{ width: '100%', maxWidth: 460 }}>
      <Block x={20} y={30} w={130} label="Function Gen 1" />
      <Block x={20} y={120} w={130} label="Function Gen 2" />
      <Block x={280} y={30} w={130} label="Oscilloscope" />
      <Block x={280} y={120} w={130} label="Spectrum Anal." />
      <line x1={150} y1={48} x2={280} y2={48} stroke="#ffd23f" strokeWidth="1.6" />
      <text x={215} y={42} fontSize="11" fill="#ffd23f" textAnchor="middle">{xy ? 'X' : 'CH1'}</text>
      <line x1={150} y1={138} x2={225} y2={138} stroke="#4db8ff" strokeWidth="1.6" opacity={ch2On || xy ? 1 : 0.25} />
      <line x1={225} y1={138} x2={225} y2={60} stroke="#4db8ff" strokeWidth="1.6" opacity={ch2On || xy ? 1 : 0.25} />
      <line x1={225} y1={60} x2={280} y2={60} stroke="#4db8ff" strokeWidth="1.6" opacity={ch2On || xy ? 1 : 0.25} />
      <text x={240} y={90} fontSize="11" fill="#4db8ff">{xy ? 'Y' : 'CH2'}</text>
      <line x1={190} y1={48} x2={190} y2={138} stroke="#5ad48a" strokeWidth="1.2" strokeDasharray="4 3" />
      <line x1={190} y1={138} x2={280} y2={138} stroke="#5ad48a" strokeWidth="1.2" strokeDasharray="4 3" />
      <text x={230} y={152} fontSize="10" fill="#5ad48a">CH1 tapped</text>
    </svg>
  );

  const instruments = (
    <>
      <Oscilloscope
        channels={[
          { wave: wave1, voltsPerDiv: vdiv1, label: 'CH1' },
          { wave: ch2On || xy ? wave2 : null, voltsPerDiv: vdiv2, label: 'CH2', color: '#4db8ff' },
        ]}
        timePerDiv={timePerDiv}
        trigger={{ source: 0, level: trigLevel, edge: trigEdge }}
        xy={xy}
      />
      <SpectrumAnalyzer wave={wave1} fs={fs} maxFreq={Math.min(fs / 2, fg1.freq * 12)} />
    </>
  );

  const controls = (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <FunctionGenerator label="FG 1 → CH1 / X" value={fg1} onChange={setFg1} showDuty />
        <FunctionGenerator label="FG 2 → CH2 / Y" value={fg2} onChange={setFg2} />
      </div>
      <div className="control-row" style={{ marginTop: 16 }}>
        <SelectControl
          label="Time / div"
          options={TIME_DIVS.map((t) => ({ value: t, label: fmtTdiv(t) }))}
          value={timePerDiv}
          onChange={setTimePerDiv}
        />
        <SelectControl
          label="CH1 volts / div"
          options={VOLT_DIVS.map((v) => ({ value: v, label: fmtVdiv(v) }))}
          value={vdiv1}
          onChange={setVdiv1}
        />
        <SelectControl
          label="CH2 volts / div"
          options={VOLT_DIVS.map((v) => ({ value: v, label: fmtVdiv(v) }))}
          value={vdiv2}
          onChange={setVdiv2}
        />
        <Slider
          label="Trigger level"
          value={trigLevel}
          min={-5}
          max={5}
          step={0.1}
          format={(v) => `${v.toFixed(1)} V`}
          onChange={setTrigLevel}
        />
        <SegmentedControl
          label="Trigger edge"
          options={[
            { value: 'rising', label: '↗ rising' },
            { value: 'falling', label: '↘ falling' },
          ]}
          value={trigEdge}
          onChange={setTrigEdge}
        />
        <Toggle label="CH2 on" on={ch2On} onChange={setCh2On} />
        <Toggle label="XY (Lissajous)" on={xy} onChange={setXy} />
      </div>
      <p className="hint">
        Switch FG 1 to a square wave and watch the spectrum: only odd harmonics, falling as
        1/n. A triangle's harmonics fall much faster (1/n²). For Lissajous figures, enable
        XY and set FG 2 to a simple ratio of FG 1 — try 2:1, 3:2, and equal frequencies.
        Raise the trigger level above the peak and see the trace lose lock.
      </p>
    </>
  );

  return (
    <ExperimentPage
      def={def}
      header={null as ReactNode}
      schematic={schematic}
      instruments={instruments}
      controls={controls}
    />
  );
}
