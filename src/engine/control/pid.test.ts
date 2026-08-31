import { describe, expect, it } from 'vitest';
import { OnOff, Pid } from './pid';
import { firstOrderDeriv, thermalDeriv } from './plants';
import { rk4Step } from '../math/ode';

/** Simulate a first-order plant under a controller for `seconds`. */
function runLoop(pid: Pid, tau: number, gain: number, sp: number, seconds: number) {
  const f = firstOrderDeriv(tau, gain);
  let y = 0;
  const dt = 0.01;
  let u = 0;
  for (let t = 0; t < seconds; t += dt) {
    u = pid.step(sp, y, dt);
    y = rk4Step((s) => [f(s[0], u)], [y], t, dt)[0];
  }
  return { y, u };
}

describe('PID controller', () => {
  it('P-only leaves a steady-state error', () => {
    const pid = new Pid({ kp: 2, ki: 0, kd: 0, outMin: 0, outMax: 100 });
    const { y } = runLoop(pid, 2, 1, 50, 60);
    // theory: y_ss = sp·kp/(1+kp) = 33.3
    expect(y).toBeCloseTo(33.33, 1);
  });

  it('adding integral action removes the steady-state error', () => {
    const pid = new Pid({ kp: 2, ki: 1, kd: 0, outMin: 0, outMax: 100 });
    const { y } = runLoop(pid, 2, 1, 50, 120);
    expect(y).toBeCloseTo(50, 1);
  });

  it('output respects the saturation limits', () => {
    const pid = new Pid({ kp: 1000, ki: 0, kd: 0, outMin: 0, outMax: 100 });
    expect(pid.step(50, 0, 0.01)).toBe(100);
    expect(pid.step(0, 50, 0.01)).toBe(0);
  });

  it('anti-windup: integrator does not grow while saturated', () => {
    const pid = new Pid({ kp: 0, ki: 100, kd: 0, outMin: 0, outMax: 100 });
    // long saturation period
    for (let i = 0; i < 1000; i++) pid.step(1000, 0, 0.01);
    // now error reverses — output must leave saturation quickly, not after
    // unwinding an enormous integral
    let out = 100;
    let steps = 0;
    while (out >= 100 && steps < 50) {
      out = pid.step(0, 1000, 0.01);
      steps++;
    }
    expect(steps).toBeLessThan(10);
  });
});

describe('on/off controller', () => {
  it('switches with hysteresis around the setpoint', () => {
    const c = new OnOff(2);
    expect(c.step(50, 48)).toBe(true); // below band → on
    expect(c.step(50, 50)).toBe(true); // inside band → stays on
    expect(c.step(50, 51.5)).toBe(false); // above band → off
    expect(c.step(50, 50)).toBe(false); // inside band → stays off
    expect(c.step(50, 48.9)).toBe(true); // below again → on
  });

  it('cycles a thermal plant about the setpoint', () => {
    const c = new OnOff(2);
    const f = thermalDeriv({ c: 200, k: 2, tAmb: 25 });
    let T = 25;
    const dt = 0.05;
    let tMin = Infinity;
    let tMax = -Infinity;
    for (let t = 0; t < 2000; t += dt) {
      const on = c.step(60, T);
      T += dt * f(T, on ? 400 : 0); // semi-implicit Euler across the relay
      if (t > 1000) {
        tMin = Math.min(tMin, T);
        tMax = Math.max(tMax, T);
      }
    }
    // limit cycle stays near the band edges
    expect(tMin).toBeGreaterThan(57);
    expect(tMax).toBeLessThan(63);
    expect(tMax - tMin).toBeGreaterThan(1.5); // it genuinely cycles
  });
});

describe('rk4', () => {
  it('integrates dy/dt = −y/τ to the analytic solution', () => {
    let y = 1;
    const tau = 0.5;
    const dt = 0.01;
    for (let t = 0; t < 1; t += dt) {
      y = rk4Step((s) => [-s[0] / tau], [y], t, dt)[0];
    }
    expect(y).toBeCloseTo(Math.exp(-1 / tau), 6);
  });
});
