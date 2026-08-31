// AC Indicating Meters — experiment model.
import { formFactor, rectifiedAverage, rectifierMeterReading, trueRms } from '../../../engine/acmeters';
import { fromSettings, type FgSettings } from '../../../engine/math/waveforms';

export const AC_RANGES = [1, 3, 10, 30]; // volts FSD

export interface AcMetersInputs {
  fg: FgSettings;
  /** Index into AC_RANGES. */
  rangeIndex: number;
}

export interface AcMetersOutputs {
  avgAbs: number;
  rms: number;
  ff: number;
  /** Rectifier meter (sine-calibrated) indication. */
  indicated: number;
  /** Indication error relative to true RMS, percent. */
  errorPct: number;
  range: number;
  deflection: number;
}

export function solveAcMeters(u: AcMetersInputs): AcMetersOutputs {
  const wave = fromSettings({ ...u.fg, offset: 0 }); // AC-coupled measurement
  const T = 1 / u.fg.freq;
  const avgAbs = rectifiedAverage(wave, T);
  const rms = trueRms(wave, T);
  const indicated = rectifierMeterReading(wave, T);
  const range = AC_RANGES[u.rangeIndex];
  return {
    avgAbs,
    rms,
    ff: rms === 0 ? 0 : formFactor(wave, T),
    indicated,
    errorPct: rms === 0 ? 0 : ((indicated - rms) / rms) * 100,
    range,
    deflection: indicated / range,
  };
}
