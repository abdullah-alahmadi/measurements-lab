import type { ComponentType } from 'react';
import { DcMetersExperiment } from './ee307/dc-meters/DcMetersExperiment';
import { AcMetersExperiment } from './ee307/ac-meters/AcMetersExperiment';
import { ScopeSpectrumExperiment } from './ee307/scope-spectrum/ScopeSpectrumExperiment';
import { GroundingNoiseExperiment } from './ee307/grounding-noise/GroundingNoiseExperiment';
import { DcBridgesExperiment } from './ee307/dc-bridges/DcBridgesExperiment';
import { AcBridgesExperiment } from './ee307/ac-bridges/AcBridgesExperiment';
import { DcPotentiometerExperiment } from './ee307/dc-potentiometer/DcPotentiometerExperiment';
import { DigitalMeasurementsExperiment } from './ee307/digital-measurements/DigitalMeasurementsExperiment';
import { ErrorsStatisticsExperiment } from './ee307/errors-statistics/ErrorsStatisticsExperiment';
import { TransducersExperiment } from './ee307/transducers-displays/TransducersExperiment';
import { SetpointErrorAmpExperiment } from './ee308/setpoint-error-amp/SetpointErrorAmpExperiment';
import { PidOnOffExperiment } from './ee308/pid-onoff/PidOnOffExperiment';
import { AutoTempExperiment } from './ee308/auto-temp/AutoTempExperiment';
import { AutoLightExperiment } from './ee308/auto-light/AutoLightExperiment';
import { TempTransducerExperiment } from './ee308/temp-transducer/TempTransducerExperiment';
import { HallSensorExperiment } from './ee308/hall-sensor/HallSensorExperiment';
import { IrLinkExperiment } from './ee308/ir-link/IrLinkExperiment';
import { ProximityExperiment } from './ee308/proximity-sensors/ProximityExperiment';
import { StrainGaugeExperiment } from './ee308/strain-gauge/StrainGaugeExperiment';
import { UltrasonicExperiment } from './ee308/ultrasonic/UltrasonicExperiment';

export interface ExperimentDef {
  /** Route id, e.g. 'ee307/dc-meters'. */
  id: string;
  course: 'EE307' | 'EE308';
  order: number;
  title: string;
  blurb: string;
  /** Undefined = planned but not yet implemented (shown as "coming soon"). */
  Component?: ComponentType<{ def: ExperimentDef }>;
}

export const experiments: ExperimentDef[] = [
  // ── EE 307 · Analog and Digital Measurements ──────────────────────────
  {
    id: 'ee307/errors-statistics', course: 'EE307', order: 1,
    title: 'Measurement Errors & Statistics',
    blurb: 'Take repeated readings of a noisy source, build a histogram, and study mean, standard deviation, and limiting error.',
    Component: ErrorsStatisticsExperiment,
  },
  {
    id: 'ee307/transducers-displays', course: 'EE307', order: 2,
    title: 'Transducers & Displays',
    blurb: 'Sweep a physical input and plot sensor transfer curves: sensitivity, linearity, and hysteresis.',
    Component: TransducersExperiment,
  },
  {
    id: 'ee307/dc-meters', course: 'EE307', order: 3,
    title: 'DC Indicating Meters',
    blurb: 'Design ammeter shunts and voltmeter multipliers for a PMMC movement, observe the loading effect, and zero a series ohmmeter.',
    Component: DcMetersExperiment,
  },
  {
    id: 'ee307/ac-meters', course: 'EE307', order: 4,
    title: 'AC Indicating Meters',
    blurb: 'Compare a rectifier-type meter (sine-calibrated) against true RMS for different waveforms; derive the form-factor error.',
    Component: AcMetersExperiment,
  },
  {
    id: 'ee307/dc-potentiometer', course: 'EE307', order: 5,
    title: 'DC Potentiometer',
    blurb: 'Standardize a slide-wire potentiometer against a standard cell, then null-balance an unknown EMF.',
    Component: DcPotentiometerExperiment,
  },
  {
    id: 'ee307/dc-bridges', course: 'EE307', order: 6,
    title: 'DC Bridges',
    blurb: 'Balance Wheatstone and Kelvin bridges to measure unknown resistance; see the lead-resistance error Kelvin eliminates.',
    Component: DcBridgesExperiment,
  },
  {
    id: 'ee307/ac-bridges', course: 'EE307', order: 7,
    title: 'AC Bridges',
    blurb: 'Balance Maxwell, Hay, Schering, and Wien bridges to measure L, C, dissipation factor, and frequency.',
    Component: AcBridgesExperiment,
  },
  {
    id: 'ee307/digital-measurements', course: 'EE307', order: 8,
    title: 'Digital Measurements (DVM & ADC)',
    blurb: 'Watch dual-slope and successive-approximation converters step, and study resolution and quantization error.',
    Component: DigitalMeasurementsExperiment,
  },
  {
    id: 'ee307/scope-spectrum', course: 'EE307', order: 9,
    title: 'Oscilloscope & Spectrum Analyzer',
    blurb: 'Free-play scope with timebase and trigger, Lissajous XY mode, and the same signal viewed in the frequency domain.',
    Component: ScopeSpectrumExperiment,
  },
  {
    id: 'ee307/grounding-noise', course: 'EE307', order: 10,
    title: 'Grounding, Shielding & Noise',
    blurb: 'Toggle ground loops, shields, and twisted pairs; watch 50 Hz hum and wideband noise appear and vanish.',
    Component: GroundingNoiseExperiment,
  },

  // ── EE 308 · Measurements and Control Lab ─────────────────────────────
  {
    id: 'ee308/temp-transducer', course: 'EE308', order: 1,
    title: 'Temperature Transducer',
    blurb: 'Heat a block and compare thermocouple, RTD, and thermistor responses, linearity, and time constants.',
    Component: TempTransducerExperiment,
  },
  {
    id: 'ee308/hall-sensor', course: 'EE308', order: 2,
    title: 'Hall Effect Sensor',
    blurb: 'Move a magnet and vary bias current; measure Hall voltage versus field and find the sensitivity.',
    Component: HallSensorExperiment,
  },
  {
    id: 'ee308/ir-link', course: 'EE308', order: 3,
    title: 'Infrared Transmitter & Receiver',
    blurb: 'Drive an IR LED (DC or modulated), move the receiver, and study the optical link on the scope.',
    Component: IrLinkExperiment,
  },
  {
    id: 'ee308/proximity-sensors', course: 'EE308', order: 4,
    title: 'Proximity Sensors',
    blurb: 'Approach inductive, capacitive, and optical sensors with different targets; find switching distance and hysteresis.',
    Component: ProximityExperiment,
  },
  {
    id: 'ee308/strain-gauge', course: 'EE308', order: 5,
    title: 'Force Sensor (Strain Gauge)',
    blurb: 'Load a cantilever load cell, balance the gauge bridge, and calibrate millivolts to newtons.',
    Component: StrainGaugeExperiment,
  },
  {
    id: 'ee308/ultrasonic', course: 'EE308', order: 6,
    title: 'Ultrasonic Transmitter & Receiver',
    blurb: 'Fire ultrasonic pulses at a movable target and measure distance by time-of-flight with scope cursors.',
    Component: UltrasonicExperiment,
  },
  {
    id: 'ee308/setpoint-error-amp', course: 'EE308', order: 7,
    title: 'Set-Point Error Detector & Power Amplifier',
    blurb: 'Set reference and feedback voltages, observe the error signal, and drive an amplifier into saturation.',
    Component: SetpointErrorAmpExperiment,
  },
  {
    id: 'ee308/pid-onoff', course: 'EE308', order: 8,
    title: 'PID and On/Off Control',
    blurb: 'Tune Kp, Ki, Kd (or a hysteresis band) on a plant and watch overshoot, settling, and steady-state error live.',
    Component: PidOnOffExperiment,
  },
  {
    id: 'ee308/auto-light', course: 'EE308', order: 9,
    title: 'Automatic Light Control',
    blurb: 'Close the loop: an LDR senses lamp brightness and the controller regulates it against ambient-light disturbances.',
    Component: AutoLightExperiment,
  },
  {
    id: 'ee308/auto-temp', course: 'EE308', order: 10,
    title: 'Automatic Temperature Control',
    blurb: 'Closed-loop heater: compare on/off cycling against smooth PID control, with disturbances.',
    Component: AutoTempExperiment,
  },
];

export function findExperiment(id: string): ExperimentDef | undefined {
  return experiments.find((e) => e.id === id);
}
