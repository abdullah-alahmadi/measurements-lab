import { useEffect, useRef } from 'react';

interface SimLoopOpts {
  /** Called with a fixed sim-time step (seconds). May run many times/tick. */
  step: (dt: number) => void;
  /** Called once per tick after stepping — do display updates here. */
  onFrame?: () => void;
  /** Fixed step size, sim seconds. */
  dt?: number;
  /** Sim seconds per real second. */
  speed?: number;
  running?: boolean;
}

/**
 * Fixed-timestep simulation loop. Driven by setInterval rather than
 * requestAnimationFrame so the simulation keeps real-time pace even when the
 * tab is backgrounded (browsers throttle intervals to ~1 Hz but do not stop
 * them; rAF stops entirely). Gaps are clamped so a suspended tab cannot
 * explode plant states, and per-tick work is capped so a slow machine slows
 * the sim rather than freezing the page.
 */
export function useSimLoop({ step, onFrame, dt = 0.01, speed = 1, running = true }: SimLoopOpts): void {
  const cb = useRef({ step, onFrame, dt, speed });
  cb.current = { step, onFrame, dt, speed };

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let acc = 0;
    const id = setInterval(() => {
      const now = performance.now();
      // clamp: tolerate 1 Hz background throttling, cap longer suspensions
      const real = Math.min(1.2, (now - last) / 1000);
      last = now;
      acc += real * cb.current.speed;
      const h = cb.current.dt;
      let n = 0;
      const maxSteps = Math.ceil((1.2 * cb.current.speed) / h) + 8;
      while (acc >= h && n < maxSteps) {
        cb.current.step(h);
        acc -= h;
        n++;
      }
      if (n >= maxSteps) acc = 0; // couldn't keep up — drop the backlog
      cb.current.onFrame?.();
    }, 25);
    return () => clearInterval(id);
  }, [running]);
}
