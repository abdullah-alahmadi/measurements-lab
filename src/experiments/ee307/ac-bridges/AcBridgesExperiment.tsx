import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { AnalogMeter } from '../../../instruments/AnalogMeter';
import { DecadeBox } from '../../../instruments/DecadeBox';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { BridgeSchematic, type ArmSpec } from '../../../schematic/BridgeSchematic';
import {
  C2_STANDARD,
  R2_FIXED,
  R3_FIXED,
  WIEN_R3,
  WIEN_R4,
  solveAcBridge,
  type BridgeKind,
} from './model';

const sig3 = (x: number) => Number(x.toPrecision(3));
const fmtR = (r: number) =>
  !isFinite(r) ? '∞' :
  r >= 1e6 ? `${sig3(r / 1e6)} MΩ` :
  r >= 1e3 ? `${sig3(r / 1e3)} kΩ` : `${sig3(r)} Ω`;
const fmtL = (l: number) => (l >= 1 ? `${sig3(l)} H` : `${sig3(l * 1e3)} mH`);
const fmtC = (c: number) => (c >= 1e-6 ? `${sig3(c * 1e6)} µF` : `${sig3(c * 1e9)} nF`);
const fmtHz = (f: number) => (f >= 1000 ? `${sig3(f / 1000)} kHz` : `${sig3(f)} Hz`);
const fmtV = (v: number) =>
  v >= 1 ? `${sig3(v)} V` : v >= 1e-3 ? `${sig3(v * 1e3)} mV` : `${sig3(v * 1e6)} µV`;

const DET_LABELS = ['10 V', '1 V', '100 mV', '10 mV', '1 mV'];
const CAP_DECADES = [100e-9, 10e-9, 1e-9];
const capMultLabel = (m: number) => `×${m >= 1e-7 ? '100n' : m >= 1e-8 ? '10n' : '1n'}`;

const KINDS: { value: BridgeKind; label: string }[] = [
  { value: 'maxwell', label: 'Maxwell (L)' },
  { value: 'hay', label: 'Hay (high-Q L)' },
  { value: 'schering', label: 'Schering (C, tanδ)' },
  { value: 'wien', label: 'Wien (frequency)' },
];

export function AcBridgesExperiment({ def }: { def: ExperimentDef }) {
  const [kind, setKind] = useState<BridgeKind>('maxwell');
  const [freq, setFreq] = useState(1000);
  const [r1, setR1] = useState(0);
  const [c1, setC1] = useState(0);
  const [r4, setR4] = useState(0);
  const [c4, setC4] = useState(0);
  const [rWien, setRWien] = useState(0);
  const [lx, setLx] = useState(0.1);
  const [rlx, setRlx] = useState(50);
  const [cx, setCx] = useState(200e-9);
  const [rcx, setRcx] = useState(500);
  const [fUnknown, setFUnknown] = useState(1000);
  const [detRangeIndex, setDetRange] = useState(0);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveAcBridge({
    kind, freq, r1, c1, r4, c4, rWien, lx, rlx, cx, rcx, fUnknown, detRangeIndex,
  });

  const arms: Record<BridgeKind, { tl: ArmSpec; tr: ArmSpec; bl: ArmSpec; br: ArmSpec; caption: string }> = {
    maxwell: {
      tl: { label: 'R1 ∥ C1', value: `${fmtR(r1)}, ${fmtC(c1)}` },
      tr: { label: 'R2', value: fmtR(R2_FIXED) },
      bl: { label: 'R3', value: fmtR(R3_FIXED) },
      br: { label: 'Lx + Rx', value: '?' },
      caption: 'balance: Lx = R2·R3·C1 and Rx = R2·R3 / R1',
    },
    hay: {
      tl: { label: 'R1 – C1', value: `${fmtR(r1)}, ${fmtC(c1)}` },
      tr: { label: 'R2', value: fmtR(R2_FIXED) },
      bl: { label: 'R3', value: fmtR(R3_FIXED) },
      br: { label: 'Lx + Rx', value: '?' },
      caption: 'balance: Lx = R2·R3·C1 / (1+(ωR1C1)²) — frequency-dependent',
    },
    schering: {
      tl: { label: 'Cx + Rx', value: '?' },
      tr: { label: 'C2', value: fmtC(C2_STANDARD) },
      bl: { label: 'R3', value: fmtR(R3_FIXED) },
      br: { label: 'R4 ∥ C4', value: `${fmtR(r4)}, ${fmtC(c4)}` },
      caption: 'balance: Cx = C2·R4/R3, Rx = R3·C4/C2, tanδ = ωR4C4',
    },
    wien: {
      tl: { label: 'R – C', value: `${fmtR(rWien)}` },
      tr: { label: 'R3', value: fmtR(WIEN_R3) },
      bl: { label: 'R ∥ C', value: `${fmtR(rWien)}` },
      br: { label: 'R4', value: fmtR(WIEN_R4) },
      caption: 'balance: f = 1/(2πRC) with ratio arm R3/R4 = 2',
    },
  };

  const schematic = (
    <BridgeSchematic
      {...arms[kind]}
      detector="D"
      sourceLabel="~"
      sourceValue={kind === 'wien' ? 'f = ?' : fmtHz(freq)}
    />
  );

  const instruments = (
    <>
      <AnalogMeter
        deflection={Math.min(out.deflection, 1.06)}
        label={`NULL DETECTOR · ${DET_LABELS[detRangeIndex]} FSD`}
      />
      <SegmentedControl
        label="Detector range"
        options={DET_LABELS.map((l, i) => ({ value: i, label: l }))}
        value={detRangeIndex}
        onChange={setDetRange}
      />
      <div style={{ fontSize: 13, color: 'var(--muted)' }}>
        Detector voltage: <b style={{ color: 'var(--accent-2)' }}>{fmtV(out.detectorV)}</b>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl label="Bridge" options={KINDS} value={kind} onChange={setKind} />
        {kind !== 'wien' && (
          <Slider label="Source frequency" value={freq} min={100} max={10000} log
            format={fmtHz} onChange={(f) => setFreq(sig3(f))} />
        )}
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>

      {/* unknowns */}
      <div className="control-row" style={{ marginTop: 10 }}>
        {(kind === 'maxwell' || kind === 'hay') && (
          <>
            <Slider label="Unknown inductance Lx" value={lx} min={1e-3} max={1} log
              format={fmtL} onChange={(x) => setLx(sig3(x))} />
            <Slider label="Unknown coil resistance" value={rlx} min={1} max={1000} log
              format={fmtR} onChange={(x) => setRlx(sig3(x))} />
          </>
        )}
        {kind === 'schering' && (
          <>
            <Slider label="Unknown capacitance Cx" value={cx} min={10e-9} max={1e-6} log
              format={fmtC} onChange={(x) => setCx(sig3(x))} />
            <Slider label="Unknown series loss Rx" value={rcx} min={10} max={5000} log
              format={fmtR} onChange={(x) => setRcx(sig3(x))} />
          </>
        )}
        {kind === 'wien' && (
          <Slider label="Unknown source frequency" value={fUnknown} min={200} max={10000} log
            format={fmtHz} onChange={(x) => setFUnknown(sig3(x))} />
        )}
      </div>

      {/* adjustable standards */}
      <div className="control-row" style={{ marginTop: 14, alignItems: 'flex-start' }}>
        {(kind === 'maxwell' || kind === 'hay') && (
          <>
            <DecadeBox label="ADJUST R1" decades={[10000, 1000, 100, 10]} ohms={r1} onChange={setR1} />
            <DecadeBox label="ADJUST C1" decades={CAP_DECADES} ohms={c1} onChange={setC1}
              format={fmtC} multLabel={capMultLabel} />
          </>
        )}
        {kind === 'schering' && (
          <>
            <DecadeBox label="ADJUST R4" decades={[1000, 100, 10, 1]} ohms={r4} onChange={setR4} />
            <DecadeBox label="ADJUST C4" decades={CAP_DECADES} ohms={c4} onChange={setC4}
              format={fmtC} multLabel={capMultLabel} />
          </>
        )}
        {kind === 'wien' && (
          <DecadeBox label="ADJUST R (both arms, ganged)" decades={[10000, 1000, 100, 10, 1]}
            ohms={rWien} onChange={setRWien} />
        )}
      </div>

      {showTheory && (
        <div className="theory">
          <table><tbody>
            {(kind === 'maxwell' || kind === 'hay') && (
              <>
                <tr><td>Dialed Lx</td><td className="val">{fmtL(out.measured.lx)}</td></tr>
                <tr><td>True Lx</td><td className="val">{fmtL(lx)}</td></tr>
                <tr><td>Dialed Rx</td><td className="val">{fmtR(out.measured.rx)}</td></tr>
                <tr><td>True coil R</td><td className="val">{fmtR(rlx)}</td></tr>
              </>
            )}
            {kind === 'schering' && (
              <>
                <tr><td>Dialed Cx</td><td className="val">{fmtC(out.measured.cx)}</td></tr>
                <tr><td>True Cx</td><td className="val">{fmtC(cx)}</td></tr>
                <tr><td>Dialed Rx</td><td className="val">{fmtR(out.measured.rx)}</td></tr>
                <tr><td>True Rx</td><td className="val">{fmtR(rcx)}</td></tr>
                <tr><td>tanδ (dissipation factor)</td><td className="val">{out.measured.tanDelta.toFixed(4)}</td></tr>
              </>
            )}
            {kind === 'wien' && (
              <>
                <tr><td>Dialed frequency 1/(2πRC)</td><td className="val">{fmtHz(out.measured.freq)}</td></tr>
                <tr><td>True source frequency</td><td className="val">{fmtHz(fUnknown)}</td></tr>
              </>
            )}
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Two dials interact: adjust one for a minimum, then the other, and repeat — the null
        gets deeper each pass (this is the classic AC-bridge “walking-in” procedure).
        Down-range the detector as you go. On Maxwell, note that the null does not move
        with frequency; on Hay it does. On Schering, C4 gives you the loss angle directly.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
