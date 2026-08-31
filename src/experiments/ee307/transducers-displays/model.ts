// Transducers & Displays — transfer-curve playground model.
import { rtdR, thermistorR, thermocoupleV } from '../../../engine/sensors/temperature';

export type SensorKind = 'thermocouple' | 'rtd' | 'thermistor' | 'pot';

export interface SensorSpec {
  name: string;
  inputLabel: string;
  inputUnit: string;
  outputUnit: string;
  min: number;
  max: number;
  /** Transfer function: physical input → electrical output (in outputUnit). */
  transfer: (x: number) => number;
}

export const SENSORS: Record<SensorKind, SensorSpec> = {
  thermocouple: {
    name: 'Thermocouple (type K)',
    inputLabel: 'Hot-junction temperature',
    inputUnit: '°C',
    outputUnit: 'mV',
    min: 0,
    max: 500,
    transfer: (t) => thermocoupleV(t) * 1000,
  },
  rtd: {
    name: 'RTD (PT100, 1 mA excitation)',
    inputLabel: 'Temperature',
    inputUnit: '°C',
    outputUnit: 'V',
    min: -50,
    max: 300,
    transfer: (t) => rtdR(t) * 1e-3,
  },
  thermistor: {
    name: 'NTC thermistor (10 kΩ divider, 5 V)',
    inputLabel: 'Temperature',
    inputUnit: '°C',
    outputUnit: 'V',
    min: 0,
    max: 100,
    transfer: (t) => {
      const rt = thermistorR(t);
      return (5 * rt) / (10000 + rt);
    },
  },
  pot: {
    name: 'Potentiometric displacement (0–10 cm)',
    inputLabel: 'Displacement',
    inputUnit: 'cm',
    outputUnit: 'V',
    min: 0,
    max: 10,
    // linear 0.5 V/cm with 0.3 cm dead zones at each end
    transfer: (x) => 0.5 * Math.min(Math.max(x - 0.3, 0), 9.4) * (10 / 9.4),
  },
};

export interface TransducerOutputs {
  value: number;
  curve: [number, number][];
  /** Local sensitivity dV/dx at the operating point. */
  sensitivity: number;
  /** Max deviation from the endpoint straight line, % of full-scale output. */
  nonlinearityPctFS: number;
}

export function solveTransducer(kind: SensorKind, input: number): TransducerOutputs {
  const s = SENSORS[kind];
  const n = 120;
  const curve: [number, number][] = Array.from({ length: n + 1 }, (_, i) => {
    const x = s.min + (i / n) * (s.max - s.min);
    return [x, s.transfer(x)];
  });
  const h = (s.max - s.min) / 1000;
  const sensitivity = (s.transfer(input + h) - s.transfer(input - h)) / (2 * h);

  const y0 = s.transfer(s.min);
  const y1 = s.transfer(s.max);
  const span = Math.abs(y1 - y0) || 1;
  let maxDev = 0;
  for (const [x, y] of curve) {
    const yLine = y0 + ((x - s.min) / (s.max - s.min)) * (y1 - y0);
    maxDev = Math.max(maxDev, Math.abs(y - yLine));
  }
  return {
    value: s.transfer(input),
    curve,
    sensitivity,
    nonlinearityPctFS: (maxDev / span) * 100,
  };
}
