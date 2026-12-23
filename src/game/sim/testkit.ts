/** Helpers shared by the simulation tests. */
import { POKHARA } from "../data/pokhara";
import { BIKES } from "../data/bikes";
import type { Difficulty } from "../data/difficulty";
import { createRace, IDLE, step } from "./race";
import { drive } from "./rivals";
import type { Input, MapDef, RaceState } from "./types";

export const flatMap = (n = 4200): MapDef => ({
  id: "t", course: "t", name: "t", nepali: "t", theme: "pokhara", rough: 1, about: { ne: "t", en: "t" }, length: n * 5 - 1000,
  segments: Array.from({ length: n }, () => ({ curve: 0, y: 0, surface: "tar" as const, props: [] })),
});

/** A competent but unexceptional rider: dodges, brakes for bends, punches whoever is close. */
export function scripted(s: RaceState): Input {
  const p = s.riders[0];
  const near = s.riders.find((r) => r.kind === "rival" && r.mode === "riding" && Math.abs(r.x - p.x) < 2 && Math.abs(r.z - p.z) < 2);
  const input = drive(s, p, p.bike.topSpeed, null);
  if (near && s.tick % 40 === 0) return { ...input, attack: "punch", steer: Math.sign(near.x - p.x) || 1 };
  return input;
}

/** Ride a whole race; stops when the player is done, when done() says so, or after maxSeconds. */
export function ride(seed: number, player: (s: RaceState) => Input = scripted, maxSeconds = 260, done?: (s: RaceState) => boolean, level?: Difficulty): RaceState {
  const s = createRace({ map: POKHARA, seed, playerBike: BIKES.commuter, level });
  while (s.phase !== "over" && s.tick < maxSeconds * 60) { step(s, { player: player(s) }); if (done?.(s)) break; }
  return s;
}
export const seeds = (n: number, from = 1) => Array.from({ length: n }, (_, i) => from + i);
export { IDLE };
