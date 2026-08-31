import { useMemo, useState } from 'react';
import type { ExperimentDef } from '../..';
import { MOD_FREQ, solveIrLink } from '../../../engine/sensors/optical';
import { Oscilloscope } from '../../../instruments/Oscilloscope';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

export function IrLinkExperiment({ def }: { def: ExperimentDef }) {
  const [drivePct, setDrivePct] = useState(80);
  const [distanceCm, setDistanceCm] = useState(10);
  const [mode, setMode] = useState<'dc' | 'modulated'>('dc');
  const [obstructed, setObstructed] = useState(false);
  const [ambientPct, setAmbientPct] = useState(30);
  const [showTheory, setShowTheory] = useState(false);

  const out = useMemo(
    () => solveIrLink({ drivePct, distanceCm, mode, obstructed, ambientPct }),
    [drivePct, distanceCm, mode, obstructed, ambientPct],
  );

  const rxX = 150 + distanceCm * 4.5;

  const schematic = (
    <svg viewBox="0 0 430 190" style={{ width: '100%', maxWidth: 460 }}>
      {/* emitter */}
      <rect x={60} y={70} width={60} height={50} rx={6} fill="none" stroke="#ff6b6b" strokeWidth="1.6" />
      <text x={90} y={92} fontSize="10.5" fill="#ff6b6b" textAnchor="middle">IR LED</text>
      <text x={90} y={107} fontSize="9.5" fill="#8a97a8" textAnchor="middle">{mode === 'dc' ? 'DC drive' : `${MOD_FREQ / 1000} kHz mod`}</text>
      {/* beam */}
      {[0, 1, 2].map((i) => (
        <line key={i} x1={120} y1={85 + i * 10} x2={rxX} y2={85 + i * 10}
          stroke="#ff6b6b" strokeWidth="1.2" strokeDasharray="5 4"
          opacity={obstructed ? 0.08 : Math.max(0.15, (drivePct / 100) * (1 - distanceCm / 70))} />
      ))}
      {/* obstruction */}
      {obstructed && (
        <rect x={(120 + rxX) / 2 - 6} y={55} width={12} height={80} fill="#3a3f49" stroke="#dde4ee" strokeWidth="1.4" />
      )}
      {/* receiver */}
      <rect x={rxX} y={70} width={64} height={50} rx={6} fill="none" stroke="#5ad48a" strokeWidth="1.6" />
      <text x={rxX + 32} y={92} fontSize="10.5" fill="#5ad48a" textAnchor="middle">photodiode</text>
      <text x={rxX + 32} y={107} fontSize="9.5" fill="#8a97a8" textAnchor="middle">+ amplifier</text>
      {/* ambient */}
      <text x={370} y={30} fontSize="10.5" fill="#ffd23f" textAnchor="end">☀ ambient {ambientPct} %</text>
      {[0, 1, 2].map((i) => (
        <line key={i} x1={340 + i * 15} y1={35} x2={rxX + 20 + i * 12} y2={70}
          stroke="#ffd23f" strokeWidth="1" strokeDasharray="3 3" opacity={0.2 + ambientPct / 150} />
      ))}
      <line x1={120} y1={165} x2={rxX} y2={165} stroke="#8a97a8" strokeWidth="1" />
      <text x={(120 + rxX) / 2} y={181} fontSize="10" fill="#8a97a8" textAnchor="middle">
        d = {distanceCm} cm
      </text>
    </svg>
  );

  const instruments = (
    <>
      <Oscilloscope
        channels={[
          { wave: out.rxWave, voltsPerDiv: 1, label: 'RX RAW' },
          { wave: mode === 'modulated' ? out.demodWave : null, voltsPerDiv: 1, label: 'DEMOD', color: '#5ad48a' },
        ]}
        timePerDiv={0.5e-3}
        trigger={{ source: 0, level: out.ambientV + out.signalV / 2, edge: 'rising' }}
        animate
      />
      <div style={{ fontSize: 13, color: 'var(--muted)' }}>
        LED signal at receiver:{' '}
        <b style={{ color: out.signalV > 0.2 ? 'var(--good)' : 'var(--bad)' }}>
          {(out.signalV * 1000).toFixed(0)} mV
        </b>
        {' · '}ambient level: <b style={{ color: 'var(--accent-2)' }}>{(out.ambientV * 1000).toFixed(0)} mV</b>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="LED drive" value={drivePct} min={0} max={100} step={1}
          format={(v) => `${v} %`} onChange={setDrivePct} />
        <Slider label="Separation" value={distanceCm} min={2} max={50} step={1}
          format={(v) => `${v} cm`} onChange={setDistanceCm} />
        <SegmentedControl
          label="Drive mode"
          options={[{ value: 'dc', label: 'DC (plain)' }, { value: 'modulated', label: `Modulated ${MOD_FREQ / 1000} kHz` }]}
          value={mode}
          onChange={setMode}
        />
        <Slider label="Ambient light" value={ambientPct} min={0} max={100} step={1}
          format={(v) => `${v} %`} onChange={setAmbientPct} />
        <Toggle label="Insert obstruction" on={obstructed} onChange={setObstructed} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Path gain (∝ 1/d²)</td><td className="val">{(out.signalV / Math.max(drivePct, 1) * 1000).toFixed(2)} mV per %</td></tr>
            <tr><td>Received LED signal</td><td className="val">{(out.signalV * 1000).toFixed(1)} mV</td></tr>
            <tr><td>Ambient at receiver (DC + flicker)</td><td className="val">{(out.ambientV * 1000).toFixed(1)} mV</td></tr>
            <tr><td>Signal-to-ambient ratio</td>
              <td className={`val ${out.signalV > out.ambientV ? 'err-good' : 'err-bad'}`}>
                {out.ambientV > 0 ? (out.signalV / out.ambientV).toFixed(2) : '∞'}</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        In DC mode, crank the ambient light: the wanted signal drowns in the ambient level
        and its flicker — the receiver cannot tell lamp from LED. Switch to modulated
        drive and look at the demodulated trace: the 1 kHz band-pass throws away DC and
        100 Hz flicker entirely, and the link survives ambient light and works to greater
        distances. This is exactly how a TV remote (38 kHz) works.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
