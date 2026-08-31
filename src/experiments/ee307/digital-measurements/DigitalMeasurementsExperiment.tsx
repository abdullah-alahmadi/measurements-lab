import { useMemo, useState, type ReactNode } from 'react';
import type { ExperimentDef } from '../..';
import { dualSlopeCounts, dualSlopeWave, sar, sarDacWave } from '../../../engine/adc';
import { Oscilloscope } from '../../../instruments/Oscilloscope';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SevenSeg } from '../../../instruments/controls/SevenSeg';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

interface TabProps { def: ExperimentDef; header: ReactNode }

// ── Tab 1 · Dual-slope DVM ──────────────────────────────────────────────
const DIGIT_OPTIONS = [
  { label: '3½ digits', n1: 2000 },
  { label: '4½ digits', n1: 20000 },
];

function DualSlopeTab({ def, header }: TabProps) {
  const [vin, setVin] = useState(1.234);
  const [digitIdx, setDigitIdx] = useState(0);
  const [showTheory, setShowTheory] = useState(false);
  const vref = 2;
  const t1 = 0.01;

  const { n1 } = DIGIT_OPTIONS[digitIdx];
  const counts = dualSlopeCounts(vin, vref, n1);
  const displayed = (counts * vref) / n1;
  const wave = useMemo(() => dualSlopeWave(vin, vref, t1), [vin]);

  const schematic = (
    <svg viewBox="0 0 430 190" style={{ width: '100%', maxWidth: 460 }}>
      {[
        { x: 15, w: 60, label: 'Vin' },
        { x: 95, w: 90, label: 'Integrator' },
        { x: 205, w: 95, label: 'Comparator' },
        { x: 320, w: 95, label: 'Counter' },
      ].map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={60} width={b.w} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
          <text x={b.x + b.w / 2} y={82} fontSize="11.5" fill="#dde4ee" textAnchor="middle">{b.label}</text>
        </g>
      ))}
      <line x1={75} y1={78} x2={95} y2={78} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={185} y1={78} x2={205} y2={78} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={300} y1={78} x2={320} y2={78} stroke="#ffd23f" strokeWidth="1.6" />
      <text x={140} y={130} fontSize="11" fill="#8a97a8">phase 1: integrate Vin for fixed N₁ counts</text>
      <text x={140} y={148} fontSize="11" fill="#8a97a8">phase 2: de-integrate with −Vref; N₂ ∝ Vin</text>
      <text x={140} y={170} fontSize="11" fill="#5ad48a">N₂ = N₁ · Vin / Vref = {counts}</text>
    </svg>
  );

  const instruments = (
    <>
      <Oscilloscope
        channels={[{ wave, voltsPerDiv: 0.5, label: 'INTEGRATOR' }]}
        timePerDiv={0.0025}
        width={430}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <SevenSeg text={displayed.toFixed(digitIdx === 0 ? 3 : 4).padStart(6, ' ')} height={38} />
        <span style={{ fontSize: 14, color: 'var(--accent-2)' }}>V — DVM</span>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Input voltage Vin" value={vin} min={0} max={1.999} step={0.0001}
          format={(v) => `${v.toFixed(4)} V`} onChange={setVin} />
        <SegmentedControl
          label="Resolution"
          options={DIGIT_OPTIONS.map((d, i) => ({ value: i, label: d.label }))}
          value={digitIdx}
          onChange={setDigitIdx}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Reference Vref</td><td className="val">2.0000 V</td></tr>
            <tr><td>Integrate counts N₁</td><td className="val">{n1}</td></tr>
            <tr><td>De-integrate counts N₂</td><td className="val">{counts}</td></tr>
            <tr><td>Displayed value N₂·Vref/N₁</td><td className="val">{displayed.toFixed(5)} V</td></tr>
            <tr><td>Quantization error</td><td className="val">{((vin - displayed) * 1e6).toFixed(1)} µV</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Watch the integrator ramp on the scope: the up-slope depends on Vin, the down-slope
        is fixed by Vref — so the down time (and the count) measures Vin. Slide Vin slowly
        and find the smallest change the 3½-digit display resolves; switch to 4½ digits
        and try again. Note the R and C of the integrator never appear in the result —
        that is the elegance of dual slope.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={header} schematic={schematic} instruments={instruments} controls={controls} />;
}

// ── Tab 2 · Successive approximation ────────────────────────────────────
function SarTab({ def, header }: TabProps) {
  const [vin, setVin] = useState(3.2);
  const [bits, setBits] = useState(8);
  const [showTheory, setShowTheory] = useState(false);
  const vref = 5;

  const result = sar(vin, vref, bits);
  // scope display is centered: show both signals shifted down by Vref/2
  const dacWave = useMemo(() => {
    const w = sarDacWave(vin, vref, bits, 0.001);
    return (t: number) => w(t) - vref / 2;
  }, [vin, bits]);
  const vinWave = useMemo(() => () => vin - vref / 2, [vin]);

  const schematic = (
    <svg viewBox="0 0 430 200" style={{ width: '100%', maxWidth: 460 }}>
      {[
        { x: 15, y: 40, w: 80, label: 'Vin' },
        { x: 140, y: 40, w: 100, label: 'Comparator' },
        { x: 290, y: 40, w: 120, label: 'SAR logic' },
        { x: 140, y: 120, w: 100, label: 'DAC' },
      ].map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={b.y} width={b.w} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
          <text x={b.x + b.w / 2} y={b.y + 22} fontSize="11.5" fill="#dde4ee" textAnchor="middle">{b.label}</text>
        </g>
      ))}
      <line x1={95} y1={58} x2={140} y2={58} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={240} y1={58} x2={290} y2={58} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={350} y1={76} x2={350} y2={138} stroke="#4db8ff" strokeWidth="1.6" />
      <line x1={350} y1={138} x2={240} y2={138} stroke="#4db8ff" strokeWidth="1.6" />
      <line x1={190} y1={120} x2={190} y2={76} stroke="#4db8ff" strokeWidth="1.6" />
      <text x={196} y={100} fontSize="10.5" fill="#4db8ff">trial code</text>
      <text x={225} y={185} fontSize="11" fill="#8a97a8" textAnchor="middle">
        binary search: try MSB first, keep the bit if Vin ≥ DAC output
      </text>
    </svg>
  );

  // bit register display
  const bitCells = result.steps.map((s) => {
    const isSet = (result.code >> s.bit) & 1;
    return (
      <div key={s.bit} style={{
        width: 30, textAlign: 'center', borderRadius: 6, padding: '4px 0',
        background: isSet ? 'var(--accent)' : 'var(--panel)',
        color: isSet ? '#06263d' : 'var(--muted)',
        border: '1px solid var(--edge)', fontSize: 13, fontWeight: 600,
      }}>
        {isSet ? 1 : 0}
      </div>
    );
  });

  const instruments = (
    <>
      <Oscilloscope
        channels={[
          { wave: dacWave, voltsPerDiv: 1, label: 'DAC' },
          { wave: vinWave, voltsPerDiv: 1, label: 'VIN', color: '#5ad48a' },
        ]}
        timePerDiv={0.0012}
        width={430}
      />
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        <span style={{ fontSize: 11, color: 'var(--muted)', marginRight: 6 }}>CODE</span>
        {bitCells}
      </div>
      <div style={{ fontSize: 13, color: 'var(--muted)' }}>
        = {result.code} of {2 ** bits - 1} →{' '}
        <b style={{ color: 'var(--accent-2)' }}>{result.vCode.toFixed(4)} V</b>
        {'  '}(1 LSB = {(result.lsbV * 1000).toFixed(2)} mV)
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Input voltage Vin" value={vin} min={0} max={4.999} step={0.001}
          format={(v) => `${v.toFixed(3)} V`} onChange={setVin} />
        <SegmentedControl
          label="Resolution"
          options={[4, 6, 8, 10].map((b) => ({ value: b, label: `${b} bits` }))}
          value={bits}
          onChange={setBits}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table>
            <tbody>
              <tr>
                <td>Steps (MSB → LSB)</td>
                <td className="val">
                  {result.steps.map((s) => (s.kept ? '1' : '0')).join(' ')}
                </td>
              </tr>
              <tr><td>Final code</td><td className="val">{result.code} (0b{result.code.toString(2).padStart(bits, '0')})</td></tr>
              <tr><td>DAC voltage of code</td><td className="val">{result.vCode.toFixed(5)} V</td></tr>
              <tr><td>Quantization error</td><td className="val">{(result.errorV * 1000).toFixed(3)} mV (&lt; 1 LSB)</td></tr>
            </tbody>
          </table>
        </div>
      )}
      <p className="hint">
        The scope shows the DAC staircase homing in on Vin (green line): each clock tests
        one bit, largest first — a binary search. Drop to 4 bits and watch the staircase
        get coarse and the error grow toward 1 LSB. An n-bit conversion always takes
        exactly n clocks, which is why SAR converters are fast compared with dual slope.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={header} schematic={schematic} instruments={instruments} controls={controls} />;
}

// ── Assembled ────────────────────────────────────────────────────────────
const TABS = [
  { key: 'dualslope', label: '1 · Dual-Slope DVM' },
  { key: 'sar', label: '2 · Successive Approximation' },
] as const;

export function DigitalMeasurementsExperiment({ def }: { def: ExperimentDef }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('dualslope');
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
      <div style={{ display: tab === 'dualslope' ? 'block' : 'none' }}><DualSlopeTab def={def} header={header} /></div>
      <div style={{ display: tab === 'sar' ? 'block' : 'none' }}><SarTab def={def} header={header} /></div>
    </>
  );
}
