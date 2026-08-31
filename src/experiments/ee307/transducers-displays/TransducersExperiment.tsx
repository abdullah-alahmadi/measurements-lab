import { useState } from 'react';
import type { ExperimentDef } from '../..';
import { AnalogMeter, type MeterTick } from '../../../instruments/AnalogMeter';
import { DigitalMultimeter } from '../../../instruments/DigitalMultimeter';
import { XYPlot } from '../../../instruments/XYPlot';
import { SegmentedControl } from '../../../instruments/controls/SegmentedControl';
import { Slider } from '../../../instruments/controls/Slider';
import { Toggle } from '../../../instruments/controls/Toggle';
import { ExperimentPage } from '../../../layout/ExperimentPage';
import { SENSORS, solveTransducer, type SensorKind } from './model';

const sig3 = (x: number) => Number(x.toPrecision(3));

export function TransducersExperiment({ def }: { def: ExperimentDef }) {
  const [kind, setKind] = useState<SensorKind>('thermistor');
  const [inputs, setInputs] = useState<Record<SensorKind, number>>({
    thermocouple: 100, rtd: 25, thermistor: 25, pot: 5,
  });
  const [showTheory, setShowTheory] = useState(false);

  const spec = SENSORS[kind];
  const input = inputs[kind];
  const out = solveTransducer(kind, input);

  // analog display: full scale = max output over range (rounded up nicely)
  const outs = out.curve.map((p) => p[1]);
  const outMax = Math.max(...outs);
  const fsd = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((f) => f >= outMax) ?? outMax;
  const ticks: MeterTick[] = Array.from({ length: 6 }, (_, i) => ({
    frac: i / 5, label: String(sig3((fsd * i) / 5)),
  }));

  const schematic = (
    <>
      <XYPlot
        points={out.curve}
        marker={[input, out.value]}
        xLabel={`${spec.inputLabel} (${spec.inputUnit})`}
        yLabel={`output (${spec.outputUnit})`}
        width={440}
      />
      <p className="hint" style={{ marginTop: 8 }}>
        The transfer curve of {spec.name}. The dot is your operating point.
      </p>
    </>
  );

  const instruments = (
    <>
      <AnalogMeter
        deflection={out.value / fsd}
        label={`ANALOG DISPLAY · ${sig3(fsd)} ${spec.outputUnit} FSD`}
        ticks={ticks}
      />
      <DigitalMultimeter value={out.value} unit={spec.outputUnit} label="DIGITAL DISPLAY" />
    </>
  );

  const controls = (
    <>
      <div className="control-row">
        <SegmentedControl
          label="Sensor"
          options={[
            { value: 'thermocouple', label: 'Thermocouple' },
            { value: 'rtd', label: 'RTD' },
            { value: 'thermistor', label: 'Thermistor' },
            { value: 'pot', label: 'Displacement pot' },
          ]}
          value={kind}
          onChange={setKind}
        />
        <Slider
          label={`${spec.inputLabel} (${spec.inputUnit})`}
          value={input}
          min={spec.min}
          max={spec.max}
          step={(spec.max - spec.min) / 200}
          format={(v) => `${sig3(v)} ${spec.inputUnit}`}
          onChange={(v) => setInputs((s) => ({ ...s, [kind]: v }))}
        />
        <Toggle label="Show theory" on={showTheory} onChange={setShowTheory} />
      </div>
      {showTheory && (
        <div className="theory">
          <table><tbody>
            <tr><td>Output at operating point</td>
              <td className="val">{sig3(out.value)} {spec.outputUnit}</td></tr>
            <tr><td>Local sensitivity dOut/dIn</td>
              <td className="val">{sig3(out.sensitivity * 1000)} m{spec.outputUnit}/{spec.inputUnit}</td></tr>
            <tr><td>Nonlinearity (max deviation from straight line)</td>
              <td className={`val ${out.nonlinearityPctFS > 1 ? 'err-bad' : 'err-good'}`}>
                {out.nonlinearityPctFS.toFixed(2)} % of full scale</td></tr>
          </tbody></table>
        </div>
      )}
      <p className="hint">
        Sweep each sensor over its range and compare: the RTD is nearly a straight line
        (easy to read, low sensitivity), the thermistor is steep but badly nonlinear, the
        thermocouple is tiny millivolts (needs amplification and a cold junction), and the
        pot is linear but has dead zones at its ends. Every real sensor trades sensitivity,
        linearity, and range against each other.
      </p>
    </>
  );

  return <ExperimentPage def={def} header={null} schematic={schematic} instruments={instruments} controls={controls} />;
}
