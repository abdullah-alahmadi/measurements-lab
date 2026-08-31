import { useState, type ReactNode } from 'react';
import type { ExperimentDef } from '../..';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { DecadeBox } from '../../../instruments/DecadeBox';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { BridgeSchematic } from '../../../schematic/BridgeSchematic';
import {
  KELVIN_RATIO,
  R1_FIXED,
  RATIO_OPTIONS,
  solveKelvin,
  solveWheatstone,
} from './model';

const sig3 = (x: number) => Number(x.toPrecision(3));
const fmtR = (r: number) =>
  r >= 1e6 ? `${sig3(r / 1e6)} MΩ` :
  r >= 1e3 ? `${sig3(r / 1e3)} kΩ` :
  r >= 1 || r === 0 ? `${sig3(r)} Ω` :
  `${sig3(r * 1000)} mΩ`;
const fmtI = (i: number) => {
  const a = Math.abs(i);
  if (a >= 1e-3) return `${sig3(i * 1e3)} mA`;
  if (a >= 1e-6) return `${sig3(i * 1e6)} µA`;
  return `${sig3(i * 1e9)} nA`;
};

const GALVO_TICKS: MeterTick[] = [
  { frac: -1, label: '−' }, { frac: -0.5 }, { frac: 0, label: '0' }, { frac: 0.5 }, { frac: 1, label: '+' },
];
const GALVO_LABELS = ['1 mA', '100 µA', '10 µA', '1 µA'];

function Galvo({ deflection, rangeIndex, onRange }: {
  deflection: number; rangeIndex: number; onRange: (i: number) => void;
}) {
  return (
    <>
      <AnalogMeter
        deflection={Math.max(-1.06, Math.min(1.06, deflection))}
        centerZero
        ticks={GALVO_TICKS}
        label={`GALVANOMETER · ±${GALVO_LABELS[rangeIndex]} FSD`}
      />
      <SegmentedControl
        label="Galvanometer sensitivity"
        options={GALVO_LABELS.map((l, i) => ({ value: i, label: `±${l}` }))}
        value={rangeIndex}
        onChange={onRange}
      />
    </>
  );
}

interface TabProps { def: ExperimentDef; header: ReactNode }

// ── Tab 1 · Wheatstone ───────────────────────────────────────────────────
function WheatstoneTab({ def, header }: TabProps) {
  const [v, setV] = useState(10);
  const [ratio, setRatio] = useState(1);
  const [r3, setR3] = useState(0);
  const [rx, setRx] = useState(4700);
  const [galvoRangeIndex, setGalvoRange] = useState(0);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveWheatstone({ v, ratio, r3, rx, galvoRangeIndex });

  const schematic = (
    <BridgeSchematic
      tl={{ label: 'R1', value: fmtR(R1_FIXED) }}
      tr={{ label: 'R2', value: fmtR(R1_FIXED * ratio) }}
      bl={{ label: 'R3', value: fmtR(r3) }}
      br={{ label: 'Rx', value: '?' }}
      sourceLabel="V"
      sourceValue={`${v} V`}
      caption={`balance: Rx = (R2/R1) · R3 = ratio × R3 = ${fmtR(out.measured)}`}
    />
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Bridge supply" value={v} min={1} max={15} step={0.5}
          format={(x) => `${x} V`} onChange={setV} />
        <SegmentedControl
          label="Ratio R2/R1"
          options={RATIO_OPTIONS.map((r) => ({ value: r, label: `×${r}` }))}
          value={ratio}
          onChange={setRatio}
        />
        <Slider label="Unknown Rx (set, then pretend not to know)" value={rx} min={1} max={1e6} log
          format={fmtR} onChange={(x) => setRx(sig3(x))} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      <div style={{ marginTop: 14 }}>
        <DecadeBox label="STANDARD ARM R3" decades={[10000, 1000, 100, 10, 1]} ohms={r3} onChange={setR3} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Galvanometer current</td><td className="val">{fmtI(out.iGalvo)}</td></tr>
            <tr><td>Dialed measurement (ratio × R3)</td><td className="val">{fmtR(out.measured)}</td></tr>
            <tr><td>True Rx</td><td className="val">{fmtR(rx)}</td></tr>
            <tr><td>Error</td>
              <td className={`val ${Math.abs(out.errorPct) > 1 ? 'err-bad' : 'err-good'}`}>
                {out.errorPct.toFixed(3)} %</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Pick a ratio so R3 stays on the decade box's range, start on the least sensitive
        galvanometer setting, and dial R3 toward null. As you get close, increase the
        sensitivity and refine the last dials. At null, Rx = ratio × R3.
      </p>
    </>
  );

  return (
    <ExperimentPage def={def} header={header} schematic={schematic}
      instruments={<Galvo deflection={out.deflection} rangeIndex={galvoRangeIndex} onRange={setGalvoRange} />}
      controls={controls} />
  );
}

// ── Tab 2 · Kelvin (low resistance, lead error) ──────────────────────────
function KelvinTab({ def, header }: TabProps) {
  const [r3, setR3] = useState(0);
  const [rx, setRx] = useState(0.05);
  const [rLead, setRLead] = useState(0.02);
  const [connection, setConnection] = useState<'two-wire' | 'kelvin'>('two-wire');
  const [galvoRangeIndex, setGalvoRange] = useState(0);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveKelvin({ v: 2, r3, rx, rLead, connection, galvoRangeIndex });

  const schematic = (
    <BridgeSchematic
      tl={{ label: 'R1', value: fmtR(R1_FIXED) }}
      tr={{ label: 'R2', value: fmtR(R1_FIXED * KELVIN_RATIO) }}
      bl={{ label: 'R3', value: fmtR(r3) }}
      br={{ label: connection === 'two-wire' ? 'Rx+leads' : 'Rx (4-wire)', value: '?' }}
      sourceLabel="V"
      sourceValue="2 V"
      caption={
        connection === 'two-wire'
          ? `two-wire: the ${fmtR(rLead)} of lead/contact resistance is measured along with Rx`
          : 'Kelvin (4-wire): potential is sensed at Rx itself — leads carry current but are not measured'
      }
    />
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Connection"
          options={[
            { value: 'two-wire', label: 'Two-wire (Wheatstone)' },
            { value: 'kelvin', label: 'Kelvin (four-wire)' },
          ]}
          value={connection}
          onChange={setConnection}
        />
        <Slider label="Unknown Rx" value={rx} min={0.005} max={1} log
          format={fmtR} onChange={(x) => setRx(sig3(x))} />
        <Slider label="Lead + contact resistance" value={rLead} min={0} max={0.1} step={0.005}
          format={fmtR} onChange={setRLead} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      <div style={{ marginTop: 14 }}>
        <DecadeBox
          label={`STANDARD ARM R3 (measurement = R3 × ${KELVIN_RATIO})`}
          decades={[1000, 100, 10, 1, 0.1]}
          ohms={r3}
          onChange={setR3}
        />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Resistance the bridge actually sees</td><td className="val">{fmtR(out.rxSeen)}</td></tr>
            <tr><td>Dialed measurement</td><td className="val">{fmtR(out.measured)}</td></tr>
            <tr><td>True Rx</td><td className="val">{fmtR(rx)}</td></tr>
            <tr><td>Error at this null</td>
              <td className={`val ${Math.abs(out.errorPct) > 2 ? 'err-bad' : 'err-good'}`}>
                {out.errorPct.toFixed(2)} %</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Balance the bridge two-wire first and note the result — with a 50 mΩ unknown and
        20 mΩ of leads you will read 40% high. Switch to the Kelvin connection, re-balance,
        and the lead error is gone. This is why low-resistance measurements are always
        four-wire.
      </p>
    </>
  );

  return (
    <ExperimentPage def={def} header={header} schematic={schematic}
      instruments={<Galvo deflection={out.deflection} rangeIndex={galvoRangeIndex} onRange={setGalvoRange} />}
      controls={controls} />
  );
}

// ── Assembled ────────────────────────────────────────────────────────────
const TABS = [
  { key: 'wheatstone', label: '1 · Wheatstone' },
  { key: 'kelvin', label: '2 · Kelvin & Lead Error' },
] as const;

export function DcBridgesExperiment({ def }: { def: ExperimentDef }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('wheatstone');
  const header = (
    <div className="tabs">
      {TABS.map((t) => (
        <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
  return (
    <>
      <div style={{ display: tab === 'wheatstone' ? 'block' : 'none' }}><WheatstoneTab def={def} header={header} /></div>
      <div style={{ display: tab === 'kelvin' ? 'block' : 'none' }}><KelvinTab def={def} header={header} /></div>
    </>
  );
}
