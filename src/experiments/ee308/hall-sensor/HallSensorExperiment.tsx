import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { hallVoltage, magnetField } from '../../../engine/sensors/hall';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { XYPlot } from '../../../instruments/XYPlot';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

export function HallSensorExperiment({ def }: { def: ExperimentDef }) {
  const [distCm, setDistCm] = useState(2);
  const [biasMa, setBiasMa] = useState(10);
  const [flipped, setFlipped] = useState(false);
  const [showTheory, setShowTheory] = useState(false);

  const b = magnetField(distCm) * (flipped ? -1 : 1);
  const vh = hallVoltage(b, biasMa / 1000);

  const curve: [number, number][] = Array.from({ length: 101 }, (_, i) => {
    const d = (i / 100) * 10;
    return [d, hallVoltage(magnetField(d) * (flipped ? -1 : 1), biasMa / 1000) * 1000];
  });

  const magnetX = 210 + distCm * 16;

  const schematic = (
    <svg viewBox="0 0 430 200" style={{ width: '100%', maxWidth: 460 }}>
      {/* hall element */}
      <rect x={150} y={70} width={40} height={60} rx={4} fill="#25384a" stroke="#4db8ff" strokeWidth="1.6" />
      <text x={170} y={104} fontSize="10.5" fill="#4db8ff" textAnchor="middle">Hall</text>
      <line x1={170} y1={40} x2={170} y2={70} stroke="#ffd23f" strokeWidth="1.6" />
      <line x1={170} y1={130} x2={170} y2={160} stroke="#ffd23f" strokeWidth="1.6" />
      <text x={140} y={36} fontSize="10" fill="#ffd23f">I = {biasMa} mA</text>
      <line x1={120} y1={100} x2={150} y2={100} stroke="#5ad48a" strokeWidth="1.6" />
      <text x={112} y={104} fontSize="10" fill="#5ad48a" textAnchor="end">V_H</text>
      {/* magnet */}
      <g>
        <rect x={magnetX} y={75} width={44} height={50} rx={4}
          fill={flipped ? '#4a2530' : '#252f4a'} stroke="#aeb9c9" strokeWidth="1.6" />
        <text x={magnetX + 22} y={95} fontSize="12" fill="#dde4ee" textAnchor="middle">{flipped ? 'S' : 'N'}</text>
        <text x={magnetX + 22} y={112} fontSize="12" fill="#8a97a8" textAnchor="middle">{flipped ? 'N' : 'S'}</text>
      </g>
      {/* field lines */}
      {[0, 1, 2].map((i) => (
        <path key={i}
          d={`M${magnetX},${85 + i * 15} C ${magnetX - 25},${85 + i * 15} ${215},${85 + i * 15} ${192},${85 + i * 15}`}
          fill="none" stroke="#8a97a8" strokeWidth="1" strokeDasharray="4 3"
          opacity={Math.max(0.15, 1 - distCm / 8)} />
      ))}
      <line x1={190} y1={170} x2={magnetX} y2={170} stroke="#8a97a8" strokeWidth="1" />
      <text x={(190 + magnetX) / 2} y={186} fontSize="10" fill="#8a97a8" textAnchor="middle">
        d = {distCm.toFixed(1)} cm
      </text>
    </svg>
  );

  const instruments = (
    <>
      <DigitalMultimeter value={vh * 1000} unit="mV" label="HALL VOLTAGE" jitterCounts={1} />
      <XYPlot points={curve} marker={[distCm, vh * 1000]}
        xLabel="magnet distance (cm)" yLabel="V_H (mV)" width={400} />
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Magnet distance" value={distCm} min={0} max={10} step={0.1}
          format={(v) => `${v.toFixed(1)} cm`} onChange={setDistCm} />
        <Slider label="Bias current" value={biasMa} min={1} max={30} step={0.5}
          format={(v) => `${v.toFixed(1)} mA`} onChange={setBiasMa} />
        <Toggle label="Flip magnet (N↔S)" on={flipped} onChange={setFlipped} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Flux density B at the element</td><td className="val">{(b * 1000).toFixed(1)} mT</td></tr>
            <tr><td>Hall voltage V_H = k·I·B</td><td className="val">{(vh * 1000).toFixed(3)} mV</td></tr>
            <tr><td>Sensitivity at fixed B (dV/dI)</td><td className="val">{(5 * b * 1000).toFixed(2)} mV/A → linear in I</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Two things to establish: V_H is <i>linear</i> in the bias current (double I at fixed
        distance and check), and it maps field strength — so with the curve as a
        calibration, the Hall element becomes a position sensor. Flip the magnet and the
        voltage changes sign: the Hall effect senses field <i>direction</i>, which is why
        it makes such good brushless-motor and gear-tooth sensors.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
