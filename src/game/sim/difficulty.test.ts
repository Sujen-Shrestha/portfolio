import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { flatMap, ride, seeds } from "./testkit";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import type { Difficulty } from "../data/difficulty";
import type { Input, RaceState, SimEvent, VehicleKind } from "./types";

const gas: Input = { ...IDLE, throttle: true };
const race = (level: Difficulty, seed = 1) => createRace({ map: POKHARA, seed, playerBike: BIKES.commuter, level });
/** The player riding at 30 m/s straight at one standing vehicle, with nobody else about. */
function scene(kind: VehicleKind, level: Difficulty = "normal") {
  const s = createRace({ map: { ...flatMap(), half: 7 }, seed: 4, playerBike: BIKES.commuter, rivals: 0, level });
  s.phase = "racing";
  s.riders = [s.riders[0]];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 30 });
  s.vehicles = [{ id: 7, kind, z: 5030, x: 0.2, speed: 0, w: 2, l: 5 }];
  return s;
}
const run = (s: RaceState, n: number, each?: () => void) => {
  const seen: SimEvent[] = [];
  for (let i = 0; i < n; i++) { step(s, { player: gas }); seen.push(...s.events); each?.(); }
  return seen;
};
const falls = (e: SimEvent[]) => e.filter((x) => x.type === "crash" && x.rider === "player").length;

test("easy has one officer, no roadblocks and thinner traffic; hard has the most", () => {
  const cops = (l: Difficulty) => race(l).riders.filter((r) => r.kind === "police").length;
  expect([cops("easy"), cops("normal")]).toEqual([1, 5]);
  const n = (["easy", "normal", "hard"] as const).map((l) => race(l).vehicles.filter((v) => v.kind !== "pedestrian").length);
  expect(n[0]).toBeLessThan(n[1] * 0.7);
  expect(n[2]).toBeGreaterThan(n[1]);
  const s = race("easy");
  s.phase = "racing";
  let most = 0;
  run(s, 600, () => { s.heat = 100; s.lastOffence = s.tick; most = Math.max(most, s.pursuers.length); });
  expect(most).toBe(1);
  expect(s.roadblock).toBeNull();
});

test("rivals strike the player far less on easy than on normal, and most on hard", () => {
  const blows = (level: Difficulty) => { let n = 0; for (const k of seeds(8)) ride(k, undefined, 260, (s) => { n += s.events.filter((e) => e.type === "hit" && e.other === "player" && e.rider.startsWith("rival")).length; return false; }, level); return n; };
  const [easy, normal, hard] = [blows("easy"), blows("normal"), blows("hard")];
  expect(easy).toBeLessThan(normal * 0.5);
  expect(hard).toBeGreaterThan(normal);
});

test("trucks and micros knock you off; lighter traffic only shoves, except on hard", () => {
  for (const kind of ["truck", "micro"] as const) expect(falls(run(scene(kind, "easy"), 120)), kind).toBe(1);
  for (const kind of ["taxi", "tempo", "cow"] as const) {
    const s = scene(kind), seen = run(s, 120);
    expect(falls(seen), kind).toBe(0);
    expect(seen.filter((e) => e.type === "bump" && e.other === "vehicle-7").length, kind).toBeGreaterThan(0);
    expect(seen.some((e) => e.type === "nearmiss"), kind).toBe(false);
    expect(s.riders[0].z, kind).toBeGreaterThan(5040); // never stuck behind it
  }
  expect(falls(run(scene("taxi", "hard"), 120))).toBe(1);
});

test("one vehicle can only ever knock you down once", () => {
  for (const level of ["easy", "normal", "hard"] as const) {
    const s = scene("truck", level), p = s.riders[0];
    // The truck keeps coming back for more.
    const seen = run(s, 60 * 40, () => { if (p.mode === "riding" && p.safeTicks === 0 && Math.abs(s.vehicles[0].z - p.z) > 30) Object.assign(s.vehicles[0], { z: p.z + 25, x: p.x, speed: -13 }); });
    expect(falls(seen), level).toBe(1);
    expect(p.mode, level).toBe("riding");
  }
});

test("nothing can hit you while you get going again", () => {
  const s = scene("truck"), p = s.riders[0];
  run(s, 60);
  expect(p.mode).toBe("crashed");
  while (p.mode === "crashed") run(s, 1);
  let id = 50;
  const seen = run(s, 230, () => { s.vehicles = [{ id: id++, kind: "truck", z: p.z, x: p.x, speed: 13, w: 2.4, l: 7 }]; });
  expect(falls(seen)).toBe(0);
  expect(p.speed).toBeGreaterThan(20);
});
