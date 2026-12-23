import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import marks from "../assets/voices-ne.json";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { createRace } from "../sim/race";
import type { RaceState, SimEvent } from "../sim/types";
import { createCues, heard, LINES } from "./cues";

function scene(events: SimEvent[] = []) {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });
  Object.assign(s, { phase: "racing", tick: 5000, vehicles: [], events });
  s.riders.forEach((r, i) => { if (i) r.z = 6000 + i * 20; });
  s.riders[0].z = 2800;
  return s;
}
const lines = (s: RaceState, cues = createCues()) => cues(s).map((c) => c.line);

test("every line the game can speak has been recorded", () => {
  for (const l of LINES) expect(Object.keys(marks), l).toContain(l);
  for (const l of ["ne", "en"]) expect(existsSync(new URL(`../assets/voices-${l}.mp3`, import.meta.url))).toBe(true);
});
test("someone yells 'mama aayo' when the alarm goes up", () => {
  expect(lines(scene([{ type: "alarm", rider: "police-0" }]))).toEqual(["mama"]);
});
test("speaks for falls, wins, arrest, theft and a dead bike", () => {
  const of = (type: SimEvent["type"], extra: Partial<SimEvent> = {}) => lines(scene([{ type, rider: "player", ...extra }]));
  expect(of("crash")).toContain("ammai");
  expect(of("busted")).toContain("caught");
  expect(of("steal")).toContain("mine");
  expect(of("lead")).toContain("first");
  expect(of("stall")).toContain("nostart");
  expect(of("splash")).toContain("help");
  expect(lines(scene([{ type: "hit", rider: "rival-1", other: "player", kind: "punch" }]))).toContain("ouch");
});
test("counts the race down aloud", () => {
  const cues = createCues(), s = scene(), said: string[] = [];
  s.phase = "countdown";
  for (s.tick = 1; s.tick <= 180; s.tick++) { if (s.tick === 180) s.phase = "racing"; said.push(...lines(s, cues)); }
  expect(said).toEqual(["three", "two", "one", "go"]);
});
test("a micro's conductor calls out the next place on the road", () => {
  const near = (z: number) => { const s = scene(); s.riders[0].z = z; s.vehicles = [{ id: 1, kind: "micro", z: z + 10, x: -3, speed: 13, w: 2, l: 5 }]; return lines(s)[0]; };
  expect([100, 500, 1500, 2800, 4000, 5000, 6000].map(near)).toEqual(["lakeside", "barahi", "falls", "stupa", "museum", "temple", "sarangkot"]);
});

test("only the player's own voice is heard: rivals and police never cry out or gloat", () => {
  const near = (e: SimEvent, tick = 5000) => { const s = scene([e]); s.tick = tick; s.riders[2].z = s.riders[3].z = 2805; return lines(s); };
  for (const type of ["hit", "crash", "cheer", "bump", "splash", "trample"] as const) expect(near({ type, rider: "rival-1", other: "rival-2", kind: "punch" }), type).toEqual([]);
  for (const other of ["rival-1", "police-0"]) for (const tick of [5000, 5001]) {
    expect(near({ type: "hit", rider: "player", other, kind: "punch" }, tick)).toEqual([]);
    expect(near({ type: "hit", rider: other, other: "player", kind: "punch" }, tick)).toEqual(["ouch"]);
    expect(near({ type: "crash", rider: other, other: "player" }, tick)).toEqual([]);
    expect(near({ type: "cheer", rider: other, other: "player" }, tick)).toEqual([]);
  }
});
test("blows given and taken make a sound; what others do among themselves does not", () => {
  expect(heard({ type: "hit", rider: "player", other: "rival-1" })).toBe(true);
  expect(heard({ type: "hit", rider: "rival-1", other: "player" })).toBe(true);
  expect(heard({ type: "crash", rider: "rival-1", other: "player" })).toBe(true); // you knocked them down
  expect(heard({ type: "cheer", rider: "rival-1", other: "player" })).toBe(false);
  expect(heard({ type: "splash", rider: "rival-1", other: "player" })).toBe(false);
  expect(heard({ type: "crash", rider: "rival-1", other: "rival-2" })).toBe(false);
  expect(heard({ type: "alarm", rider: "police-0" })).toBe(false);
});
test("a near miss gets a gasp, and being run over a cry", () => {
  expect(lines(scene([{ type: "nearmiss", rider: "player", other: "vehicle-3" }]))).toEqual(["phew"]);
  expect(lines(scene([{ type: "trample", rider: "rival-1", other: "player" }]))).toEqual(["ammai"]);
});
