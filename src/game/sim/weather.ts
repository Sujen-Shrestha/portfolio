import { next } from "./rng";
import { DT, TICKS, type RaceState } from "./types";

/** When it rains, in ticks from and to: a dry start, then showers with breaks between. */
export function showersFor(seed: number): [number, number][] {
  const dice = { rng: seed ^ 0x5a17 }, out: [number, number][] = [];
  for (let t = 18 + next(dice) * 14; t < 900; ) {
    const end = t + 40 + next(dice) * 25;
    out.push([Math.round(t * TICKS), Math.round(end * TICKS)]);
    t = end + 30 + next(dice) * 25;
  }
  return out;
}

/** Rain comes on in a few seconds and soaks the road; the road takes longer to dry. */
export function stepWeather(state: RaceState) {
  if (!state.showers.length) return;
  const raining = state.showers.some(([from, to]) => state.tick >= from && state.tick < to);
  if (state.showers.some(([from]) => from === state.tick)) state.events.push({ type: "rain", rider: "player" });
  state.rain = Math.max(0, Math.min(1, state.rain + (raining ? DT / 3 : -DT / 4)));
  state.wet = Math.max(0, Math.min(1, state.wet + (raining ? DT / 5 : -DT / 14)));
}
