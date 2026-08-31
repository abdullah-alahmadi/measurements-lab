import { useMemo, useState } from 'react';
import type { ExperimentDef } from '../..';
import { fromSettings, type FgSettings } from '../../../engine/math/waveforms';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { FunctionGenerator } from '../../../instruments/FunctionGenerator';
import { Oscilloscope } from '../../../instruments/Oscilloscope';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { AC_RANGES, solveAcMeters } from './model';

const trim = (x: number) => String(Number(x.toPrecision(4)));

function voltTicks(range: number): MeterTick[] {
  return Array.from({ length: 6 }, (_, i) => ({ frac: i / 5, label: trim((range * i) / 5) }));
}

function Block({ x, y, w, label }: { x: number; y: number; w: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={34} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={x + w / 2} y={y + 21} fontSize="11.5" fill="#dde4ee" textAnchor="middle">{label}</text>
    </g>
  );
}

export function AcMetersExperiment({ def }: { def: ExperimentDef }) {
  const [fg, setFg] = useState<FgSettings>({ wave: 'sine', freq: 50, amp: 10, offset: 0, duty: 0.5 });
  const [rangeIndex, setRangeIndex] = useState(2);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveAcMeters({ fg, rangeIndex });
  const wave = useMemo(() => fromSettings({ ...fg, offset: 0 }), [fg]);
  const timePerDiv = useMemo(() => {
    // ~2.5 periods on screen
    const target = 2.5 / fg.freq / 10;
    const nice = [1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2];
    return nice.find((t) => t >= target) ?? 1e-2;
  }, [fg.freq]);
  const vdiv = useMemo(() => {
    const nice = [0.1, 0.2, 0.5, 1, 2, 5];
    return nice.find((v) => v * 3 >= fg.amp) ?? 5;
  }, [fg.amp]);

  const schematic = (
    <svg viewBox="0 0 430 190" style={{ width: '100%', maxWidth: 460 }}>
      <Block x={20} y={20} w={120} label="Function Gen" />
      <Block x={280} y={20} w={130} label="Rectifier meter" />
      <Block x={280} y={75} w={130} label="True-RMS DMM" />
      <Block x={280} y={130} w={130} label="Oscilloscope" />
      <line x1={140} y1={37} x2={280} y2={37} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={200} y1={37} x2={200} y2={147} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={200} y1={92} x2={280} y2={92} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={200} y1={147} x2={280} y2={147} stroke="#ffd23f" strokeWidth="1.6" />
      <circle cx={200} cy={37} r={3} fill="#ffd23f" />
      <circle cx={200} cy={92} r={3} fill="#ffd23f" />
      <text x={210} y={175} fontSize="11" fill="#8a97a8">all three see the same waveform</text>
    </svg>
  );

  const instruments = (
    <>
      <AnalogMeter
        deflection={out.deflection}
        label={`AC VOLTS (rectifier, sine-cal) · ${trim(out.range)} V FSD`}
        ticks={voltTicks(out.range)}
      />
      <DigitalMultimeter value={out.rms} unit="V~" label="TRUE-RMS DMM" />
      <Oscilloscope
        channels={[{ wave, voltsPerDiv: vdiv, label: 'CH1' }]}
        timePerDiv={timePerDiv}
        trigger={{ source: 0, level: 0, edge: 'rising' }}
        width={400}
      />
    </>
  );

  const controls = (
    <>
      <FunctionGenerator value={fg} onChange={setFg} minFreq={20} maxFreq={1000} maxAmp={30} showDuty />
      <div className="control-row" style={{ marginTop: 14 }}>
        <SegmentedControl
          label="Meter range"
          options={AC_RANGES.map((r, i) => ({ value: i, label: `${trim(r)} V` }))}
          value={rangeIndex}
          onChange={setRangeIndex}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table>
            <tbody>
              <tr><td>Rectified average |v|</td><td className="val">{out.avgAbs.toFixed(4)} V</td></tr>
              <tr><td>True RMS</td><td className="val">{out.rms.toFixed(4)} V</td></tr>
              <tr><td>Form factor (RMS / avg)</td><td className="val">{out.ff.toFixed(4)}</td></tr>
              <tr><td>Rectifier meter indication (1.1107 × avg)</td><td className="val">{out.indicated.toFixed(4)} V</td></tr>
              <tr>
                <td>Indication error vs true RMS</td>
                <td className={`val ${Math.abs(out.errorPct) > 1 ? 'err-bad' : 'err-good'}`}>
                  {out.errorPct.toFixed(2)} %
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">
        On a sine wave both meters agree. Switch to a square wave: the rectifier meter reads
        about 11% high; on a triangle it reads about 4% low. The meter responds to the
        <i> average</i> of the rectified waveform but its scale is drawn assuming the sine
        form factor 1.1107 — compute the expected error from the form factors and check it.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
