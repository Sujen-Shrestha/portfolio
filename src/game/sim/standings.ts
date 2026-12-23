import { IDLE, step } from "./race";
import { COUNTDOWN, TICKS, type RaceState } from "./types";

/** A rider's race time in seconds; null if they never reached the line. */
export type Standing = { id: string; seconds: number | null };
const LONGEST = 300 * TICKS; // nobody is waited for longer than this

/** Rides the rest of the race on a copy, so everyone's time is known without waiting for them. */
export function createForecast(state: RaceState) {
  const s: RaceState = { ...structuredClone({ ...state, map: null }), map: state.map };
  const until = s.tick + LONGEST;
  const going = () => s.tick < until && s.riders.some((r) => r.kind === "rival" && (r.mode === "riding" || r.mode === "crashed"));
  const advance = (ticks: number) => { for (let i = 0; i < ticks && going(); i++) step(s, { player: IDLE }); };
  return {
    /** Do a little of the work; call it every tick to spread the cost. */
    advance,
    finish(): Standing[] {
      advance(LONGEST);
      return s.riders.filter((r) => r.kind !== "police")
        .sort((a, b) => (a.finishTick ?? Infinity) === (b.finishTick ?? Infinity) ? b.z - a.z : (a.finishTick ?? Infinity) - (b.finishTick ?? Infinity))
        .map((r) => ({ id: r.id, seconds: r.finishTick === null ? null : (r.finishTick - COUNTDOWN) / TICKS }));
    },
  };
}
