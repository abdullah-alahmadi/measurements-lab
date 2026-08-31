import { useState, type ReactNode } from 'react';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { DecadeBox } from '../../../instruments/DecadeBox';
import { Slider } from '../../../instruments/controls/Slider';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import type { ExperimentDef } from '../..';
import { Ground, MeterSym, NodeDot, ResistorH, ResistorV, SourceV, Wire } from '../../../schematic/symbols';
import {
  AMMETER_RANGES,
  ANALOG_RANGES,
  MOVEMENT,
  OHM_NOMINAL_RINT,
  VOLTMETER_RANGES,
  solveDesign,
  solveLoading,
  solveOhmmeter,
} from './model';

// ── formatting helpers ───────────────────────────────────────────────────
const sig3 = (x: number) => Number(x.toPrecision(3));
const fmtR = (r: number) =>
  r === Infinity ? '∞' :
  r >= 1e6 ? `${sig3(r / 1e6)} MΩ` :
  r >= 1e3 ? `${sig3(r / 1e3)} kΩ` :
  `${sig3(r)} Ω`;
const fmtV = (v: number) => `${sig3(v)} V`;
const fmtI = (i: number) =>
  Math.abs(i) >= 1 ? `${sig3(i)} A` :
  Math.abs(i) >= 1e-3 ? `${sig3(i * 1e3)} mA` :
  `${sig3(i * 1e6)} µA`;
const trim = (x: number) => String(Number(x.toPrecision(4)));

function voltTicks(range: number): MeterTick[] {
  return Array.from({ length: 6 }, (_, i) => ({
    frac: i / 5,
    label: trim((range * i) / 5),
  }));
}

const UA_TICKS: MeterTick[] = Array.from({ length: 6 }, (_, i) => ({
  frac: i / 5,
  label: String(i * 10),
}));

// Reversed, non-linear ohms scale printed for the nominal 30 kΩ internal R.
const OHM_TICKS: MeterTick[] = [
  { frac: 0, label: '∞' },
  { frac: OHM_NOMINAL_RINT / (OHM_NOMINAL_RINT + 300e3), label: '300k' },
  { frac: OHM_NOMINAL_RINT / (OHM_NOMINAL_RINT + 100e3), label: '100k' },
  { frac: OHM_NOMINAL_RINT / (OHM_NOMINAL_RINT + 50e3), label: '50k' },
  { frac: 0.5, label: '30k' },
  { frac: OHM_NOMINAL_RINT / (OHM_NOMINAL_RINT + 20e3), label: '20k' },
  { frac: 0.75, label: '10k' },
  { frac: OHM_NOMINAL_RINT / (OHM_NOMINAL_RINT + 5e3), label: '5k' },
  { frac: 1, label: '0' },
];

interface TabProps {
  def: ExperimentDef;
  header: ReactNode;
}

// ── Tab 1 · Loading effect ───────────────────────────────────────────────
function LoadingTab({ def, header }: TabProps) {
  const [vs, setVs] = useState(30);
  const [r1, setR1] = useState(100e3);
  const [r2, setR2] = useState(100e3);
  const [meterType, setMeterType] = useState<'analog' | 'dmm'>('analog');
  const [rangeIndex, setRangeIndex] = useState(2);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveLoading({ vs, r1, r2, meterType, rangeIndex });

  const schematic = (
    <svg viewBox="0 0 430 235" style={{ width: '100%', maxWidth: 460 }}>
      <SourceV x={70} y={55} h={125} label="Vs" value={fmtV(vs)} />
      <Wire points={[[70, 55], [110, 55]]} />
      <ResistorH x={110} y={55} w={90} label="R1" value={fmtR(r1)} />
      <Wire points={[[200, 55], [250, 55]]} />
      <NodeDot x={250} y={55} />
      <ResistorV x={250} y={55} h={90} label="R2" value={fmtR(r2)} />
      <Wire points={[[250, 145], [250, 180], [70, 180]]} />
      <Ground x={250} y={180} />
      {/* meter across R2 */}
      <Wire points={[[250, 55], [345, 55], [345, 84]]} />
      <MeterSym x={345} y={100} kind={meterType === 'dmm' ? 'DMM' : 'V'} lead={0} vertical />
      <Wire points={[[345, 116], [345, 180], [250, 180]]} />
      <text x={385} y={104} fontSize="11" fill="#8a97a8">
        {fmtR(out.rMeter)}
      </text>
    </svg>
  );

  const instruments =
    meterType === 'analog' ? (
      <AnalogMeter
        deflection={out.deflection}
        label={`DC VOLTS · ${trim(out.range)} V full scale`}
        ticks={voltTicks(out.range)}
      />
    ) : (
      <DigitalMultimeter value={out.vIndicated} unit="V" />
    );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Supply voltage Vs" value={vs} min={0} max={30} step={0.5} format={fmtV} onChange={setVs} />
        <Slider label="R1" value={r1} min={100} max={1e6} log format={fmtR} onChange={(v) => setR1(sig3(v))} />
        <Slider label="R2" value={r2} min={100} max={1e6} log format={fmtR} onChange={(v) => setR2(sig3(v))} />
        <SegmentedControl
          label="Voltmeter"
          options={[
            { value: 'analog', label: 'Analog (20 kΩ/V)' },
            { value: 'dmm', label: 'DMM (10 MΩ)' },
          ]}
          value={meterType}
          onChange={setMeterType}
        />
        {meterType === 'analog' && (
          <SegmentedControl
            label="Range"
            options={ANALOG_RANGES.map((r, i) => ({ value: i, label: `${trim(r)} V` }))}
            value={rangeIndex}
            onChange={setRangeIndex}
          />
        )}
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table>
            <tbody>
              <tr><td>True voltage across R2 (unloaded)</td><td className="val">{out.vTrue.toFixed(4)} V</td></tr>
              <tr><td>Meter resistance</td><td className="val">{fmtR(out.rMeter)}</td></tr>
              <tr><td>R2 ∥ Rmeter</td><td className="val">{fmtR(out.rParallel)}</td></tr>
              <tr><td>Indicated voltage</td><td className="val">{out.vIndicated.toFixed(4)} V</td></tr>
              <tr>
                <td>Loading error</td>
                <td className={`val ${Math.abs(out.errorPct) > 1 ? 'err-bad' : 'err-good'}`}>
                  {out.errorPct.toFixed(3)} %
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">
        Try R1 = R2 = 100 kΩ with the analog meter on the 10 V range, then switch to the
        DMM. Why does the reading change even though the circuit didn't? Raise the range
        (or lower the divider resistance) and watch the error shrink.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={header} schematic={schematic} instruments={instruments} controls={controls} />;
}

// ── Tab 2 · Shunt & multiplier design ────────────────────────────────────
function DesignTab({ def, header }: TabProps) {
  const [mode, setMode] = useState<'ammeter' | 'voltmeter'>('voltmeter');
  const [amRange, setAmRange] = useState(1);
  const [vmRange, setVmRange] = useState(10);
  const [rShunt, setRShunt] = useState(0);
  const [rMult, setRMult] = useState(0);
  const [test, setTest] = useState(0);
  const [showTheory, setShowTheory] = useState(false);

  const targetRange = mode === 'ammeter' ? amRange : vmRange;
  const rBox = mode === 'ammeter' ? rShunt : rMult;
  const out = solveDesign({ mode, targetRange, rBox, test });
  const testMax = targetRange * 1.2;

  const schematic =
    mode === 'ammeter' ? (
      <svg viewBox="0 0 430 235" style={{ width: '100%', maxWidth: 460 }}>
        <SourceV x={60} y={50} h={135} label="Itest" value={fmtI(test)} />
        <Wire points={[[60, 50], [250, 50]]} />
        <NodeDot x={250} y={50} />
        {/* movement branch */}
        <Wire points={[[250, 50], [320, 50], [320, 79]]} />
        <MeterSym x={320} y={95} kind="µA" lead={0} vertical />
        <Wire points={[[320, 111], [320, 185], [250, 185]]} />
        <text x={345} y={92} fontSize="11" fill="#8a97a8">Rm = 2 kΩ</text>
        <text x={345} y={106} fontSize="11" fill="#8a97a8">Ifsd = 50 µA</text>
        {/* shunt branch */}
        <ResistorV x={250} y={50} h={135} label="Rsh" value={fmtR(rBox)} />
        <NodeDot x={250} y={185} />
        <Wire points={[[250, 185], [60, 185]]} />
        <Ground x={155} y={185} />
        <text x={215} y={228} fontSize="12" fill="#dde4ee" textAnchor="middle">shunt extends movement to {fmtI(targetRange)} full scale</text>
      </svg>
    ) : (
      <svg viewBox="0 0 430 235" style={{ width: '100%', maxWidth: 460 }}>
        <SourceV x={60} y={50} h={135} label="Vtest" value={fmtV(test)} />
        <Wire points={[[60, 50], [110, 50]]} />
        <ResistorH x={110} y={50} w={100} label="Rs (multiplier)" value={fmtR(rBox)} />
        <Wire points={[[210, 50], [290, 50], [290, 79]]} />
        <MeterSym x={290} y={95} kind="µA" lead={0} vertical />
        <Wire points={[[290, 111], [290, 185], [60, 185]]} />
        <Ground x={175} y={185} />
        <text x={315} y={92} fontSize="11" fill="#8a97a8">Rm = 2 kΩ</text>
        <text x={315} y={106} fontSize="11" fill="#8a97a8">Ifsd = 50 µA</text>
        <text x={215} y={228} fontSize="12" fill="#dde4ee" textAnchor="middle">multiplier extends movement to {fmtV(targetRange)} full scale</text>
      </svg>
    );

  const instruments = (
    <>
      <AnalogMeter deflection={out.deflection} label="PMMC MOVEMENT · 50 µA full scale" ticks={UA_TICKS} />
      <DigitalMultimeter
        value={mode === 'ammeter' ? test * 1000 : test}
        unit={mode === 'ammeter' ? 'mA' : 'V'}
        label="REFERENCE STANDARD"
        jitterCounts={0}
      />
      <div style={{ fontSize: 13, color: 'var(--muted)' }}>
        On the new {trim(targetRange)} {mode === 'ammeter' ? 'A' : 'V'} scale the needle reads:{' '}
        <b style={{ color: 'var(--accent-2)' }}>
          {mode === 'ammeter' ? fmtI(out.impliedReading) : fmtV(out.impliedReading)}
        </b>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Design task"
          options={[
            { value: 'ammeter', label: 'Ammeter (shunt)' },
            { value: 'voltmeter', label: 'Voltmeter (multiplier)' },
          ]}
          value={mode}
          onChange={(m) => { setMode(m); setTest(0); }}
        />
        <SegmentedControl
          label="Target range"
          options={(mode === 'ammeter' ? AMMETER_RANGES : VOLTMETER_RANGES).map((r) => ({
            value: r,
            label: mode === 'ammeter' ? fmtI(r) : fmtV(r),
          }))}
          value={targetRange}
          onChange={(r) => { (mode === 'ammeter' ? setAmRange : setVmRange)(r); setTest(0); }}
        />
        <Slider
          label={mode === 'ammeter' ? 'Test current' : 'Test voltage'}
          value={test}
          min={0}
          max={testMax}
          step={targetRange / 100}
          format={mode === 'ammeter' ? fmtI : fmtV}
          onChange={setTest}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      <div style={{ marginTop: 16 }}>
        <DecadeBox
          label={mode === 'ammeter' ? 'SHUNT — DECADE BOX' : 'MULTIPLIER — DECADE BOX'}
          decades={mode === 'ammeter' ? [100, 10, 1, 0.1, 0.01] : [1e6, 1e5, 1e4, 1e3, 100]}
          ohms={rBox}
          onChange={mode === 'ammeter' ? setRShunt : setRMult}
        />
      </div>
      {showTheory && (
        <div className="theory">
          <table>
            <tbody>
              <tr>
                <td>{mode === 'ammeter' ? 'Required shunt  Rsh = Ifsd·Rm / (I − Ifsd)' : 'Required multiplier  Rs = V/Ifsd − Rm'}</td>
                <td className="val">{fmtR(out.rRequired)}</td>
              </tr>
              <tr><td>Your decade box</td><td className="val">{fmtR(rBox)}</td></tr>
              <tr><td>Movement current now</td><td className="val">{fmtI(out.deflection * MOVEMENT.ifsd)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">
        Set the decade box, then sweep the test input up to the target range. The design is
        right when the needle hits exactly full scale as the reference standard shows the
        range value. Start with the voltmeter: for 10 V and a 50 µA / 2 kΩ movement,
        what Rs do you need?
      </p>
    </>
  );

  return <ExperimentPage def={def} header={header} schematic={schematic} instruments={instruments} controls={controls} />;
}

// ── Tab 3 · Series ohmmeter ──────────────────────────────────────────────
function OhmmeterTab({ def, header }: TabProps) {
  const [emf, setEmf] = useState(1.5);
  const [rZero, setRZero] = useState(0);
  const [rx, setRx] = useState(30000);
  const [leadsShorted, setLeadsShorted] = useState(true);
  const [showTheory, setShowTheory] = useState(false);

  const out = solveOhmmeter({ emf, rZero, rx, leadsShorted });
  const actualRx = leadsShorted ? 0 : rx;
  const errPct =
    out.scaleReading === Infinity || actualRx === 0
      ? null
      : ((out.scaleReading - actualRx) / actualRx) * 100;

  const schematic = (
    <svg viewBox="0 0 430 235" style={{ width: '100%', maxWidth: 460 }}>
      <SourceV x={55} y={50} h={135} label="E" value={fmtV(emf)} />
      <Wire points={[[55, 50], [95, 50]]} />
      <ResistorH x={95} y={50} w={78} label="Rlimit" value="25 kΩ" />
      <ResistorH x={183} y={50} w={78} label="Rzero ⤸" value={fmtR(rZero)} />
      <Wire points={[[173, 50], [183, 50]]} />
      <Wire points={[[261, 50], [318, 50], [318, 79]]} />
      <MeterSym x={318} y={95} kind="µA" lead={0} vertical />
      <Wire points={[[318, 111], [318, 140]]} />
      {/* unknown / short */}
      {leadsShorted ? (
        <>
          <Wire points={[[318, 140], [318, 185], [55, 185]]} />
          <text x={340} y={165} fontSize="11" fill="#5ad48a">leads shorted</text>
        </>
      ) : (
        <>
          <ResistorV x={318} y={140} h={45} label="Rx" value={fmtR(rx)} />
          <Wire points={[[318, 185], [55, 185]]} />
        </>
      )}
      <Ground x={186} y={185} />
    </svg>
  );

  const instruments = (
    <AnalogMeter
      deflection={out.deflection}
      label="OHMS · scale printed for Rint = 30 kΩ"
      ticks={OHM_TICKS}
    />
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Battery EMF (ages!)" value={emf} min={1.3} max={1.6} step={0.01} format={(v) => `${v.toFixed(2)} V`} onChange={setEmf} />
        <Slider label="Zero adjust Rzero" value={rZero} min={0} max={10000} step={50} format={fmtR} onChange={setRZero} />
        <Toggle label="Short the leads" on={leadsShorted} onChange={setLeadsShorted} />
        <Slider label="Unknown Rx" value={rx} min={100} max={10e6} log format={fmtR} onChange={(v) => setRx(sig3(v))} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table>
            <tbody>
              <tr><td>Internal resistance Rlimit + Rzero + Rm</td><td className="val">{fmtR(out.rInternal)}</td></tr>
              <tr><td>Deflection</td><td className="val">{(out.deflection * 100).toFixed(1)} % of FSD</td></tr>
              <tr><td>Scale reading</td><td className="val">{fmtR(out.scaleReading)}</td></tr>
              <tr><td>Actual Rx</td><td className="val">{fmtR(actualRx)}</td></tr>
              {errPct !== null && (
                <tr>
                  <td>Scale error</td>
                  <td className={`val ${Math.abs(errPct) > 2 ? 'err-bad' : 'err-good'}`}>{errPct.toFixed(2)} %</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">
        Procedure: short the leads and turn the zero adjust until the needle sits exactly on
        0 Ω (full scale). Then unshort and measure Rx. Now age the battery to 1.40 V,
        re-zero, and measure the same Rx again — the scale reads wrong even though the meter
        is “zeroed”. That is why series ohmmeters are least trusted far from mid-scale.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={header} schematic={schematic} instruments={instruments} controls={controls} />;
}

// ── Assembled experiment with tab bar ────────────────────────────────────
const TABS = [
  { key: 'loading', label: '1 · Loading Effect' },
  { key: 'design', label: '2 · Shunt & Multiplier Design' },
  { key: 'ohmmeter', label: '3 · Series Ohmmeter' },
] as const;

type TabKey = (typeof TABS)[number]['key'];

export function DcMetersExperiment({ def }: { def: ExperimentDef }) {
  const [tab, setTab] = useState<TabKey>('loading');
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
      <div style={{ display: tab === 'loading' ? 'block' : 'none' }}><LoadingTab def={def} header={header} /></div>
      <div style={{ display: tab === 'design' ? 'block' : 'none' }}><DesignTab def={def} header={header} /></div>
      <div style={{ display: tab === 'ohmmeter' ? 'block' : 'none' }}><OhmmeterTab def={def} header={header} /></div>
    </>
  );
}
