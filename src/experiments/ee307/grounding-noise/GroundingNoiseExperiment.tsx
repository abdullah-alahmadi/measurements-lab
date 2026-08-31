import { useMemo, useState } from 'react';
import type { ExperimentDef } from '../..';
import { Oscilloscope } from '../../../instruments/Oscilloscope';
import { SpectrumAnalyzer } from '../../../instruments/SpectrumAnalyzer';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { HUM_FREQ, NOISE_FS, solveGrounding } from './model';

const fmtHz = (f: number) =>
  f >= 1000 ? `${Number((f / 1000).toPrecision(3))} kHz` : `${Math.round(f)} Hz`;

export function GroundingNoiseExperiment({ def }: { def: ExperimentDef }) {
  const [signalAmp, setSignalAmp] = useState(0.5);
  const [signalFreq, setSignalFreq] = useState(1000);
  const [loopArea, setLoopArea] = useState(1);
  const [shield, setShield] = useState(false);
  const [twisted, setTwisted] = useState(false);
  const [filter, setFilter] = useState(false);
  const [noiseLevel, setNoiseLevel] = useState(0.5);
  const [showClean, setShowClean] = useState(false);

  const out = useMemo(
    () => solveGrounding({ signalAmp, signalFreq, loopArea, shield, twisted, filter, noiseLevel }),
    [signalAmp, signalFreq, loopArea, shield, twisted, filter, noiseLevel],
  );

  const vdiv = useMemo(() => {
    const peak = signalAmp + out.humAmp + 3 * out.noiseSigma;
    const nice = [0.05, 0.1, 0.2, 0.5, 1, 2];
    return nice.find((v) => v * 3.5 >= peak) ?? 2;
  }, [signalAmp, out.humAmp, out.noiseSigma]);

  const schematic = (
    <svg viewBox="0 0 430 210" style={{ width: '100%', maxWidth: 460 }}>
      <rect x={15} y={45} width={90} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={60} y={67} fontSize="11.5" fill="#dde4ee" textAnchor="middle">Sensor</text>
      <rect x={305} y={45} width={110} height={36} rx={6} fill="none" stroke="#aeb9c9" strokeWidth="1.5" />
      <text x={360} y={67} fontSize="11.5" fill="#dde4ee" textAnchor="middle">Amplifier{filter ? ' + LPF' : ''}</text>
      {/* cable pair */}
      {twisted ? (
        <path
          d="M105,56 q13,10 26,0 t26,0 t26,0 t26,0 t26,0 t26,0 t26,0 M105,68 q13,-10 26,0 t26,0 t26,0 t26,0 t26,0 t26,0 t26,0"
          fill="none" stroke="#ffd23f" strokeWidth="1.4"
        />
      ) : (
        <>
          <line x1={105} y1={56} x2={305} y2={56} stroke="#ffd23f" strokeWidth="1.4" />
          <line x1={105} y1={68} x2={305} y2={68} stroke="#ffd23f" strokeWidth="1.4" />
        </>
      )}
      {shield && (
        <>
          <rect x={110} y={44} width={190} height={36} rx={10} fill="none" stroke="#4db8ff" strokeWidth="1.2" strokeDasharray="5 3" />
          <text x={205} y={38} fontSize="10" fill="#4db8ff" textAnchor="middle">shield</text>
        </>
      )}
      {/* ground loop */}
      {loopArea > 0.02 && (
        <>
          <path
            d={`M60,81 L60,${95 + 55 * loopArea} L360,${95 + 55 * loopArea} L360,81`}
            fill="none" stroke="#ff6b6b" strokeWidth="1.4"
          />
          <text x={210} y={92 + 55 * loopArea} fontSize="10.5" fill="#ff6b6b" textAnchor="middle">
            ground loop — area ∝ hum pickup ({HUM_FREQ} Hz)
          </text>
        </>
      )}
      {loopArea <= 0.02 && (
        <text x={210} y={110} fontSize="10.5" fill="#5ad48a" textAnchor="middle">
          single-point ground — no loop
        </text>
      )}
    </svg>
  );

  const instruments = (
    <>
      <Oscilloscope
        channels={[
          { wave: out.wave, voltsPerDiv: vdiv, label: 'AMP IN' },
          { wave: showClean ? out.cleanWave : null, voltsPerDiv: vdiv, label: 'CLEAN', color: '#5ad48a' },
        ]}
        timePerDiv={5e-3}
        trigger={{ source: 0, level: 0, edge: 'rising' }}
        animate
      />
      <SpectrumAnalyzer wave={out.wave} fs={NOISE_FS} n={4096} maxFreq={3000} averages={6} animate />
      <div style={{ fontSize: 13.5, color: 'var(--muted)' }}>
        Signal-to-interference ratio:{' '}
        <b style={{ color: out.snrDb > 20 ? 'var(--good)' : 'var(--bad)', fontVariantNumeric: 'tabular-nums' }}>
          {out.snrDb === Infinity ? '∞' : out.snrDb.toFixed(1)} dB
        </b>
      </div>
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <Slider label="Sensor signal amplitude" value={signalAmp} min={0.05} max={2} step={0.05}
          format={(v) => `${v.toFixed(2)} V`} onChange={setSignalAmp} />
        <Slider label="Sensor signal frequency" value={signalFreq} min={200} max={3000} step={100}
          format={fmtHz} onChange={setSignalFreq} />
        <Slider label="Ground-loop area" value={loopArea} min={0} max={1} step={0.02}
          format={(v) => `${Math.round(v * 100)} %`} onChange={setLoopArea} />
        <Slider label="Ambient noise level" value={noiseLevel} min={0} max={1} step={0.02}
          format={(v) => `${Math.round(v * 100)} %`} onChange={setNoiseLevel} />
      </div>
      <div className="control-row" style={{ marginTop: 10 }}>
        <Toggle label="Cable shield" on={shield} onChange={setShield} />
        <Toggle label="Twisted pair" on={twisted} onChange={setTwisted} />
        <Toggle label="Input low-pass filter" on={filter} onChange={setFilter} />
        <Toggle label="Show clean signal" on={showClean} onChange={setShowClean} />
      </div>
      <p className="hint">
        Start dirty: full loop area, 50% noise, no protection — find the 50 Hz spike and the
        noise floor on the spectrum. Then fix it one measure at a time and watch what each
        one removes: shrink the loop (or twist the pair) for the hum, add the shield for the
        capacitive pickup, and the low-pass filter for the wideband floor. Which measure
        buys the most dB here, and why?
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
