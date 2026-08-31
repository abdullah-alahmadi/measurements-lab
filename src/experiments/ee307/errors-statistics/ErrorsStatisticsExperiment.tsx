import { useRef, useState } from 'react';
import type { ExperimentDef } from '../..';
import { gaussian, mulberry32 } from '../../../engine/math/noise';
import { histogram, mean, stdev } from '../../../engine/math/stats';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { XYPlot } from '../../../instruments/XYPlot';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';

const TRUE_VALUE = 10.0;

export function ErrorsStatisticsExperiment({ def }: { def: ExperimentDef }) {
  const [sigma, setSigma] = useState(0.05);
  const [bias, setBias] = useState(0);
  const [readings, setReadings] = useState<number[]>([]);
  const [showTheory, setShowTheory] = useState(false);
  const rng = useRef(gaussian(mulberry32(20260831)));

  const take = (n: number) => {
    const next = Array.from({ length: n }, () =>
      +(TRUE_VALUE + bias + sigma * rng.current()).toFixed(4),
    );
    setReadings((r) => [...r, ...next]);
  };

  const m = mean(readings);
  const s = stdev(readings);
  const sem = readings.length > 1 ? s / Math.sqrt(readings.length) : 0;
  const last = readings[readings.length - 1];

  const hist =
    readings.length >= 5 ? histogram(readings, Math.min(15, Math.max(5, Math.floor(readings.length / 4)))) : null;
  const histPoints: [number, number][] = hist
    ? hist.counts.map((c, i) => [(hist.edges[i] + hist.edges[i + 1]) / 2, c])
    : [];

  const schematic = (
    <svg viewBox="0 0 430 170" style={{ width: '100%', maxWidth: 460 }}>
      <rect x={30} y={50} width={140} height={40} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={100} y={69} fontSize="11.5" fill="#dde4ee" textAnchor="middle">Voltage source</text>
      <text x={100} y={83} fontSize="10" fill="#ffb454" textAnchor="middle">true value + noise + bias</text>
      <rect x={260} y={50} width={140} height={40} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={330} y={74} fontSize="11.5" fill="#dde4ee" textAnchor="middle">DMM</text>
      <line x1={170} y1={70} x2={260} y2={70} stroke="#ffd23f" strokeWidth="1.6" />
      <text x={215} y={130} fontSize="11" fill="#8a97a8" textAnchor="middle">
        every reading = true value + systematic error (bias) + random error (noise)
      </text>
    </svg>
  );

  const instruments = (
    <>
      <DigitalMultimeter value={last ?? 0} unit="V" jitterCounts={0} />
      {hist ? (
        <XYPlot points={histPoints} bars xLabel="reading (V)" yLabel="count" width={400}
          fmtX={(x) => x.toFixed(2)} />
      ) : (
        <div style={{ color: 'var(--muted)', fontSize: 13 }}>
          take at least 5 readings to build the histogram
        </div>
      )}
      <div style={{ fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.7 }}>
        n = <b style={{ color: 'var(--text)' }}>{readings.length}</b>
        {readings.length > 1 && (
          <>
            {' · '}mean = <b style={{ color: 'var(--accent-2)' }}>{m.toFixed(4)} V</b>
            {' · '}s = <b style={{ color: 'var(--accent-2)' }}>{s.toFixed(4)} V</b>
            {' · '}s/√n = <b style={{ color: 'var(--accent-2)' }}>{sem.toFixed(4)} V</b>
          </>
        )}
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <div className="ctl" style={{ minWidth: 0 }}>
          <label>Take readings</label>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="toggle-btn" onClick={() => take(1)}>+1</button>
            <button className="toggle-btn" onClick={() => take(10)}>+10</button>
            <button className="toggle-btn" onClick={() => take(100)}>+100</button>
            <button className="toggle-btn" onClick={() => setReadings([])}>clear</button>
          </div>
        </div>
        <Slider label="Random noise σ" value={sigma} min={0.005} max={0.2} step={0.005}
          format={(v) => `${(v * 1000).toFixed(0)} mV`} onChange={setSigma} />
        <Slider label="Systematic bias" value={bias} min={-0.2} max={0.2} step={0.01}
          format={(v) => `${(v * 1000).toFixed(0)} mV`} onChange={setBias} />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && readings.length > 1 && (
        <div className="theory">
          <table><tbody>
            <tr><td>True value</td><td className="val">{TRUE_VALUE.toFixed(4)} V</td></tr>
            <tr><td>Mean of {readings.length} readings</td><td className="val">{m.toFixed(4)} V</td></tr>
            <tr><td>Systematic error (mean − true)</td>
              <td className={`val ${Math.abs(m - TRUE_VALUE) > 2 * sem + 0.001 ? 'err-bad' : 'err-good'}`}>
                {((m - TRUE_VALUE) * 1000).toFixed(1)} mV</td></tr>
            <tr><td>Sample standard deviation s</td><td className="val">{(s * 1000).toFixed(1)} mV (set: {(sigma * 1000).toFixed(0)} mV)</td></tr>
            <tr><td>Standard error of the mean s/√n</td><td className="val">{(sem * 1000).toFixed(2)} mV</td></tr>
            <tr><td>95% confidence interval</td>
              <td className="val">{(m - 1.96 * sem).toFixed(4)} … {(m + 1.96 * sem).toFixed(4)} V</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Take 10 readings and note the spread; take 100 more and watch the histogram turn
        into a bell curve. Averaging shrinks the <i>random</i> error as 1/√n — but add a
        bias and see that no amount of averaging removes a <i>systematic</i> error. That
        distinction is the whole point of this experiment.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
