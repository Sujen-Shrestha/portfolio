import { TICKS } from "./sim/types";

const STEP_MS = 1000 / TICKS;
const MAX_STEPS = 5;

/** Fixed-step loop: the race always advances in 1/60 s ticks however fast the screen refreshes. */
export function createLoop(opts: { step(): void; draw(alpha: number): void; onSlow(): void }) {
  let last: number | null = null, owed = 0, slow = 0, raf = 0;

  const frame = (now: number) => {
    const dt = last === null ? 0 : now - last;
    last = now;
    // After a long sleep, drop the lost time instead of fast-forwarding.
    owed = Math.min(owed + dt, MAX_STEPS * STEP_MS);
    while (owed >= STEP_MS - 0.01) { opts.step(); owed -= STEP_MS; }
    opts.draw(Math.max(0, owed / STEP_MS));
    // The slower the frames, the fewer it takes; but a single long one is only a pause.
    slow = dt > 22 && dt < 3000 ? slow + (dt < 100 ? 1 : Math.min(20, dt / 10)) : 0;
    if (slow >= 60) { slow = 0; opts.onSlow(); }
  };
  const tick = (now: number) => { raf = requestAnimationFrame(tick); frame(now); };

  return {
    frame,
    start() { if (!raf) { last = null; owed = 0; raf = requestAnimationFrame(tick); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
