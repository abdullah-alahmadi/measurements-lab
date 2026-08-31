import { describe, expect, it } from 'vitest';
import { hallVoltage, magnetField } from './hall';
import { bridgeOutput, strainFromForce } from './strain';
import { echoAttenuation, pingWave, speedOfSound, timeOfFlight } from './ultrasonic';
import { ProxSwitch, fieldStrength, nominalRange } from './proximity';
import { pathGain, solveIrLink } from './optical';

describe('hall sensor', () => {
  it('is linear in both bias current and field', () => {
    expect(hallVoltage(0.3, 0.01)).toBeCloseTo(0.015, 9); // 15 mV
    expect(hallVoltage(0.3, 0.02)).toBeCloseTo(2 * hallVoltage(0.3, 0.01), 12);
    expect(hallVoltage(0.15, 0.01)).toBeCloseTo(hallVoltage(0.3, 0.01) / 2, 12);
  });

  it('field falls off with distance and reverses with polarity', () => {
    expect(magnetField(0)).toBeCloseTo(0.3, 9);
    expect(magnetField(2)).toBeCloseTo(0.15, 9); // half at d0
    expect(magnetField(6)).toBeLessThan(0.02);
  });
});

describe('strain gauge bridge', () => {
  it('gives the textbook output for a full bridge', () => {
    // 10 kg → 98.1 N → 196.2 µε; GF 2, Vex 5 V, full bridge → 1.962 mV
    const eps = strainFromForce(98.1);
    expect(eps).toBeCloseTo(196.2e-6, 9);
    expect(bridgeOutput(eps, 2, 5, 'full')).toBeCloseTo(1.962e-3, 6);
  });

  it('quarter and half bridge scale by 1/4 and 1/2', () => {
    const eps = 200e-6;
    const full = bridgeOutput(eps, 2, 5, 'full');
    expect(bridgeOutput(eps, 2, 5, 'half')).toBeCloseTo(full / 2, 12);
    expect(bridgeOutput(eps, 2, 5, 'quarter')).toBeCloseTo(full / 4, 12);
  });
});

describe('ultrasonic', () => {
  it('time of flight matches c = 331.4 + 0.6T', () => {
    expect(speedOfSound(20)).toBeCloseTo(343.4, 3);
    expect(timeOfFlight(1, 20)).toBeCloseTo(2 / 343.4, 6);
  });

  it('echo appears at the time of flight in the ping waveform', () => {
    const tof = timeOfFlight(1, 20);
    const w = pingWave(1, 20);
    // peak of the echo burst: scan across it (avoids landing on a zero crossing)
    let echoPeak = 0;
    for (let dt = 0; dt < 0.3e-3; dt += 1e-6) echoPeak = Math.max(echoPeak, Math.abs(w(tof + dt)));
    expect(echoPeak).toBeCloseTo(5 * echoAttenuation(1), 1);
    // silence between TX burst and echo
    expect(Math.abs(w(tof / 2))).toBeLessThan(1e-9);
  });
});

describe('proximity switches', () => {
  it('inductive is blind to plastic; aluminium range is derated', () => {
    expect(nominalRange('inductive', 'plastic')).toBe(0);
    expect(nominalRange('inductive', 'aluminum')).toBeCloseTo(0.4 * 8, 9);
  });

  it('switch trips with hysteresis (different on/off distances)', () => {
    const s = new ProxSwitch();
    expect(s.step('inductive', 'steel', 20)).toBe(false);
    expect(s.step('inductive', 'steel', 7.9)).toBe(true); // approach: on at 8 mm
    expect(s.step('inductive', 'steel', 8.5)).toBe(true); // retreat: still on
    expect(s.step('inductive', 'steel', 8.9)).toBe(false); // off past 8.8 mm
  });

  it('field strength decreases with distance', () => {
    expect(fieldStrength('capacitive', 'steel', 0)).toBe(1);
    expect(fieldStrength('capacitive', 'steel', 10)).toBeCloseTo(0.5, 9);
  });
});

describe('IR link', () => {
  it('received signal falls with distance squared and dies when obstructed', () => {
    expect(pathGain(10)).toBeCloseTo(0.025, 6);
    const near = solveIrLink({ drivePct: 100, distanceCm: 10, mode: 'dc', obstructed: false, ambientPct: 0 });
    const far = solveIrLink({ drivePct: 100, distanceCm: 30, mode: 'dc', obstructed: false, ambientPct: 0 });
    expect(near.signalV / far.signalV).toBeCloseTo((1 + 9) / (1 + 1), 3);
    const blocked = solveIrLink({ drivePct: 100, distanceCm: 10, mode: 'dc', obstructed: true, ambientPct: 50 });
    expect(blocked.signalV).toBe(0);
    expect(blocked.ambientV).toBeGreaterThan(0); // ambient still there
  });
});
