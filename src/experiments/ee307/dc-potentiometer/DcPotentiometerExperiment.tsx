import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { SevenSeg } from '../../../instruments/controls/SevenSeg';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { Ground, ResistorH, SourceV, Wire } from '../../../schematic/symbols';
import { E_STANDARD, WIRE_LEN_CM, solvePotentiometer } from './model';

const GALVO_TICKS: MeterTick[] = [
  { frac: -1, label: '−' }, { frac: -0.5 }, { frac: 0, label: '0' }, { frac: 0.5 }, { frac: 1, label: '+' },
];
const GALVO_LABELS = ['1 mA', '100 µA', '10 µA', '1 µA'];

export function DcPotentiometerExperiment({ def }: { def: ExperimentDef }) {
  const [vWork, setVWork] = useState(2.2);
  const [rRheo, setRRheo] = useState(50);
  const [tapCoarse, setTapCoarse] = useState(100);
  const [tapFine, setTapFine] = useState(0);
  const tapCm = Math.max(0, Math.min(WIRE_LEN_CM, tapCoarse + tapFine));
  const [mode, setMode] = useState<'standardize' | 'measure'>('standardize');
  const [eUnknown] = useState(1.352); // the cell under test
  const [galvoRangeIndex, setGalvoRange] = useState(0);
  const [showTheory, setShowTheory] = useState(false);

  const out = solvePotentiometer({ vWork, rRheo, tapCm, mode, eUnknown, galvoRangeIndex });
  const tapX = 60 + (tapCm / WIRE_LEN_CM) * 300;

  const schematic = (
    <svg viewBox="0 0 430 250" style={{ width: '100%', maxWidth: 460 }}>
      <SourceV x={50} y={20} h={60} label="Vw" value={`${vWork.toFixed(2)} V`} />
      <Wire points={[[50, 20], [60, 20]]} />
      <ResistorH x={60} y={20} w={80} label="Rheostat" value={`${Math.round(rRheo)} Ω`} />
      <Wire points={[[140, 20], [400, 20], [400, 60], [360, 60]]} />
      {/* slide-wire */}
      <rect x={60} y={54} width={300} height={12} rx={3} fill="#3a3325" stroke="#8a7a55" />
      <Wire points={[[50, 80], [50, 60], [60, 60]]} />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i}>
          <line x1={60 + i * 30} y1={66} x2={60 + i * 30} y2={72} stroke="#8a97a8" strokeWidth="1" />
          {i % 2 === 0 && (
            <text x={60 + i * 30} y={82} fontSize="8.5" fill="#8a97a8" textAnchor="middle">{i * 20}</text>
          )}
        </g>
      ))}
      {/* wiper */}
      <polygon points={`${tapX},54 ${tapX - 5},44 ${tapX + 5},44`} fill="#ffd23f" />
      <Wire points={[[tapX, 44], [tapX, 30]]} />
      <line x1={tapX} y1={44} x2={tapX} y2={110} stroke="#ffd23f" strokeWidth="1.6" />
      {/* galvo + cell branch */}
      <circle cx={tapX} cy={126} r="16" fill="none" stroke="#ffb454" strokeWidth="1.8" />
      <text x={tapX} y={131} fontSize="13" fill="#ffb454" textAnchor="middle" fontStyle="italic">G</text>
      <line x1={tapX} y1={142} x2={tapX} y2={165} stroke="#ffd23f" strokeWidth="1.6" />
      <rect x={tapX - 55} y={165} width={110} height={34} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.4" />
      <text x={tapX} y={179} fontSize="10.5" fill="#dde4ee" textAnchor="middle">
        {mode === 'standardize' ? 'STANDARD CELL' : 'UNKNOWN CELL'}
      </text>
      <text x={tapX} y={192} fontSize="10" fill="#ffb454" textAnchor="middle">
        {mode === 'standardize' ? `${E_STANDARD} V` : '? V'}
      </text>
      <Wire points={[[tapX, 199], [tapX, 215], [60, 215], [60, 66]]} />
      <Ground x={200} y={215} />
      <text x={230} y={243} fontSize="11" fill="#8a97a8" textAnchor="middle">
        wire: 200 cm, 1 Ω/cm — calibrated scale 10 mV/cm when I = 10 mA
      </text>
    </svg>
  );

  const instruments = (
    <>
      <AnalogMeter
        deflection={Math.max(-1.06, Math.min(1.06, out.deflection))}
        centerZero
        ticks={GALVO_TICKS}
        label={`GALVANOMETER · ±${GALVO_LABELS[galvoRangeIndex]} FSD`}
      />
      <SegmentedControl
        label="Galvanometer sensitivity"
        options={GALVO_LABELS.map((l, i) => ({ value: i, label: `±${l}` }))}
        value={galvoRangeIndex}
        onChange={setGalvoRange}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <SevenSeg text={out.reading.toFixed(4).padStart(6, ' ')} height={34} />
        <span style={{ fontSize: 13, color: 'var(--accent-2)' }}>V (scale reading)</span>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Selector switch"
          options={[
            { value: 'standardize', label: 'Standard cell (calibrate)' },
            { value: 'measure', label: 'Unknown EMF' },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Slider label="Working battery (drifts!)" value={vWork} min={1.9} max={2.4} step={0.01}
          format={(v) => `${v.toFixed(2)} V`} onChange={setVWork} />
        <Slider label="Rheostat Rw" value={rRheo} min={0} max={200} step={0.5}
          format={(v) => `${v.toFixed(1)} Ω`} onChange={setRRheo} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      <div className="control-row" style={{ marginTop: 10 }}>
        <Slider label="Slide-wire tap (coarse)" value={tapCoarse} min={0} max={WIRE_LEN_CM} step={1}
          format={() => `${tapCm.toFixed(2)} cm (total)`} onChange={setTapCoarse} />
        <Slider label="Tap (fine ±1 cm)" value={tapFine} min={-1} max={1} step={0.02}
          format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(2)} cm`} onChange={setTapFine} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Working current I</td><td className="val">{(out.current * 1000).toFixed(4)} mA</td></tr>
            <tr><td>Rheostat needed for exactly 10 mA</td><td className="val">{out.rRheoRequired.toFixed(2)} Ω</td></tr>
            <tr><td>Wire voltage at tap</td><td className="val">{out.vTap.toFixed(4)} V</td></tr>
            <tr><td>True unknown EMF</td><td className="val">{eUnknown.toFixed(4)} V</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Procedure: (1) select the standard cell, set the tap to 101.86 cm, and adjust the
        rheostat until the galvanometer nulls — the wire is now 10 mV/cm. (2) Switch to
        the unknown and slide the tap to null; the scale reading is its EMF. Let the
        battery drift afterwards and re-measure without re-standardizing to see why step 1
        is repeated in practice. Note the potentiometer draws no current at null — it
        measures true EMF, unloaded.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
