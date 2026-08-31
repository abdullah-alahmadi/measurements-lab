import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { bridgeFactor, bridgeOutput, strainFromForce, type BridgeConfig } from '../../../engine/sensors/strain';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { XYPlot } from '../../../instruments/XYPlot';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const GF = 2.0;
const G_EARTH = 9.81;

export function StrainGaugeExperiment({ def }: { def: ExperimentDef }) {
  const [massKg, setMassKg] = useState(2);
  const [config, setConfig] = useState<BridgeConfig>('quarter');
  const [vex, setVex] = useState(5);
  const [ampGain, setAmpGain] = useState(1000);
  const [showTheory, setShowTheory] = useState(false);

  const forceN = massKg * G_EARTH;
  const strain = strainFromForce(forceN);
  const bridgeMv = bridgeOutput(strain, GF, vex, config) * 1000;
  const outV = (bridgeMv / 1000) * ampGain;

  const curve: [number, number][] = Array.from({ length: 51 }, (_, i) => {
    const m = (i / 50) * 10;
    return [m, bridgeOutput(strainFromForce(m * G_EARTH), GF, vex, config) * ampGain];
  });

  const bend = massKg * 2.2;

  const schematic = (
    <svg viewBox="0 0 430 210" style={{ width: '100%', maxWidth: 460 }}>
      {/* wall + cantilever */}
      <rect x={30} y={30} width={18} height={120} fill="#3a3f49" stroke="#aeb9c9" />
      <path d={`M48,80 Q 200,${80 + bend * 0.4} 330,${82 + bend}`} fill="none" stroke="#b8c6d8" strokeWidth="7" strokeLinecap="round" />
      {/* gauges */}
      <rect x={90} y={64} width={36} height={9} rx={2} fill="#ffd23f" opacity="0.9" />
      <text x={108} y={58} fontSize="9" fill="#ffd23f" textAnchor="middle">gauge (top)</text>
      {(config === 'half' || config === 'full') && (
        <>
          <rect x={90} y={90} width={36} height={9} rx={2} fill="#5ad48a" opacity="0.9" />
          <text x={108} y={112} fontSize="9" fill="#5ad48a" textAnchor="middle">gauge (bottom)</text>
        </>
      )}
      {/* load */}
      <line x1={330} y1={82 + bend} x2={330} y2={104 + bend} stroke="#aeb9c9" strokeWidth="1.6" />
      <rect x={306} y={104 + bend} width={48} height={34} rx={4} fill="#2a3140" stroke="#aeb9c9" strokeWidth="1.4" />
      <text x={330} y={126 + bend} fontSize="11" fill="#dde4ee" textAnchor="middle">{massKg.toFixed(1)} kg</text>
      <text x={225} y={195} fontSize="10.5" fill="#8a97a8" textAnchor="middle">
        {config} bridge · GF = {GF} · Vex = {vex} V · amplifier ×{ampGain}
      </text>
    </svg>
  );

  const instruments = (
    <>
      <DigitalMultimeter value={outV} unit="V" label="AMPLIFIED OUTPUT" jitterCounts={1} />
      <XYPlot points={curve} marker={[massKg, outV]} xLabel="load (kg)" yLabel="output (V)" width={400} />
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Applied load" value={massKg} min={0} max={10} step={0.1}
          format={(v) => `${v.toFixed(1)} kg`} onChange={setMassKg} />
        <SegmentedControl
          label="Bridge configuration"
          options={[
            { value: 'quarter', label: 'Quarter (1 gauge)' },
            { value: 'half', label: 'Half (2)' },
            { value: 'full', label: 'Full (4)' },
          ]}
          value={config}
          onChange={setConfig}
        />
        <Slider label="Bridge excitation" value={vex} min={2} max={10} step={0.5}
          format={(v) => `${v.toFixed(1)} V`} onChange={setVex} />
        <SegmentedControl
          label="Amplifier gain"
          options={[100, 500, 1000, 2000].map((g) => ({ value: g, label: `×${g}` }))}
          value={ampGain}
          onChange={setAmpGain}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Force F = m·g</td><td className="val">{forceN.toFixed(2)} N</td></tr>
            <tr><td>Beam strain ε</td><td className="val">{(strain * 1e6).toFixed(1)} µε</td></tr>
            <tr><td>Bridge output Vex·GF·ε·{bridgeFactor(config)}</td><td className="val">{bridgeMv.toFixed(4)} mV</td></tr>
            <tr><td>After amplifier</td><td className="val">{outV.toFixed(4)} V</td></tr>
            <tr><td>Calibration factor</td><td className="val">{massKg > 0 ? (outV / massKg).toFixed(4) : '—'} V/kg</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Calibrate like a real load cell: apply known masses, plot output vs load (it is a
        clean straight line), and derive volts-per-kilogram. Then compare bridge
        configurations at the same load — half doubles and full quadruples the quarter-
        bridge output, and in practice the extra gauges also cancel temperature drift.
        Note the raw bridge signal is only millivolts: that is why the amplifier matters.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
