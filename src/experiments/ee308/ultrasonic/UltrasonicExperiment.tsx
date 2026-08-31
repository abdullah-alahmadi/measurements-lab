import { useMemo, useState } from 'react';
import type { ExperimentDef } from '../..';
import { echoAttenuation, pingWave, speedOfSound, timeOfFlight } from '../../../engine/sensors/ultrasonic';
import { Oscilloscope, fmtTdiv } from '../../../instruments/Oscilloscope';
import { SelectControl } from '../../../instruments/controls/SelectControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const TIME_DIVS = [0.2e-3, 0.5e-3, 1e-3, 2e-3];

export function UltrasonicExperiment({ def }: { def: ExperimentDef }) {
  const [distM, setDistM] = useState(1.0);
  const [tempC, setTempC] = useState(20);
  const [timePerDiv, setTimePerDiv] = useState(1e-3);
  const [showTheory, setShowTheory] = useState(false);

  const wave = useMemo(() => pingWave(distM, tempC), [distM, tempC]);
  const tof = timeOfFlight(distM, tempC);
  const c = speedOfSound(tempC);

  const targetX = 130 + distM * 100;

  const schematic = (
    <svg viewBox="0 0 430 190" style={{ width: '100%', maxWidth: 460 }}>
      <rect x={40} y={65} width={90} height={60} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.6" />
      <text x={85} y={88} fontSize="10.5" fill="#dde4ee" textAnchor="middle">TX / RX</text>
      <text x={85} y={103} fontSize="9.5" fill="#8a97a8" textAnchor="middle">40 kHz burst</text>
      {/* outgoing + returning wavefronts */}
      {[0.25, 0.5, 0.75].map((f) => (
        <path key={f} d={`M${130 + (targetX - 140) * f},70 a20,25 0 0 1 0,50`}
          fill="none" stroke="#4db8ff" strokeWidth="1.2" opacity={1 - f * 0.7} />
      ))}
      {[0.3, 0.6].map((f) => (
        <path key={f} d={`M${targetX - 10 - (targetX - 140) * f},70 a20,25 0 0 0 0,50`}
          fill="none" stroke="#ffd23f" strokeWidth="1.2" opacity={0.8 - f * 0.5} strokeDasharray="4 3" />
      ))}
      {/* target */}
      <rect x={targetX} y={45} width={12} height={100} rx={2} fill="#3a3f49" stroke="#dde4ee" strokeWidth="1.4" />
      <line x1={130} y1={165} x2={targetX} y2={165} stroke="#8a97a8" strokeWidth="1" />
      <text x={(130 + targetX) / 2} y={181} fontSize="10" fill="#8a97a8" textAnchor="middle">
        d = {distM.toFixed(2)} m
      </text>
      <text x={370} y={35} fontSize="10.5" fill="#8a97a8" textAnchor="end">air {tempC} °C</text>
    </svg>
  );

  const instruments = (
    <>
      <Oscilloscope
        channels={[{ wave, voltsPerDiv: 2, label: 'TX + ECHO' }]}
        timePerDiv={timePerDiv}
        width={460}
      />
      <div style={{ fontSize: 13, color: 'var(--muted)', maxWidth: 440 }}>
        Measure Δt between the transmit burst (left) and the echo on the graticule, then
        compute <b style={{ color: 'var(--accent-2)' }}>d = c·Δt / 2</b>.
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Target distance" value={distM} min={0.2} max={2.5} step={0.01}
          format={(v) => `${v.toFixed(2)} m`} onChange={setDistM} />
        <Slider label="Air temperature" value={tempC} min={0} max={40} step={1}
          format={(v) => `${v} °C`} onChange={setTempC} />
        <SelectControl
          label="Time / div"
          options={TIME_DIVS.map((t) => ({ value: t, label: fmtTdiv(t) }))}
          value={timePerDiv}
          onChange={setTimePerDiv}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Speed of sound c = 331.4 + 0.6·T</td><td className="val">{c.toFixed(1)} m/s</td></tr>
            <tr><td>Time of flight 2d/c</td><td className="val">{(tof * 1000).toFixed(3)} ms</td></tr>
            <tr><td>Echo amplitude (∝ 1/(1+(d/0.5)²))</td><td className="val">{(echoAttenuation(distM) * 100).toFixed(0)} % of TX</td></tr>
            <tr><td>True distance</td><td className="val">{distM.toFixed(3)} m</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Pick a timebase that puts both bursts on screen, count the divisions between them,
        and compute the distance — then check against the theory panel. Two effects worth
        recording: the echo shrinks fast with distance (find the range where it disappears
        into the noise of a real sensor), and warming the air from 0 to 40 °C changes c by
        7% — an uncorrected ranger misreads by the same 7%.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
