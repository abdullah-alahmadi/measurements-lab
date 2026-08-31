// Discrete PID controller (derivative-on-measurement, filtered, with
// integrator anti-windup) and an on/off controller with hysteresis.

export interface PidParams {
  kp: number;
  ki: number;
  kd: number;
  outMin: number;
  outMax: number;
  /** Derivative low-pass time constant, seconds. */
  dTau?: number;
}

export class Pid {
  private integ = 0;
  private prevMeas: number | null = null;
  private dFilt = 0;

  constructor(public params: PidParams) {}

  reset(): void {
    this.integ = 0;
    this.prevMeas = null;
    this.dFilt = 0;
  }

  step(setpoint: number, meas: number, dt: number): number {
    const p = this.params;
    const err = setpoint - meas;

    // derivative on measurement (no setpoint kick), low-pass filtered
    const dRaw = this.prevMeas === null ? 0 : -(meas - this.prevMeas) / dt;
    this.prevMeas = meas;
    const tau = p.dTau ?? 0.1;
    this.dFilt += ((dRaw - this.dFilt) * dt) / (tau + dt);

    const unsat = p.kp * err + this.integ + p.kd * this.dFilt;
    const out = Math.max(p.outMin, Math.min(p.outMax, unsat));

    // conditional integration: freeze the integrator when pushing further
    // into saturation (anti-windup)
    const saturated = (out >= p.outMax && err > 0) || (out <= p.outMin && err < 0);
    if (!saturated) this.integ += p.ki * err * dt;

    return out;
  }
}

export class OnOff {
  private out = false;

  constructor(
    /** Full hysteresis band width (centred on the setpoint). */
    public band: number,
  ) {}

  reset(): void {
    this.out = false;
  }

  step(setpoint: number, meas: number): boolean {
    if (meas < setpoint - this.band / 2) this.out = true;
    else if (meas > setpoint + this.band / 2) this.out = false;
    return this.out;
  }
}
