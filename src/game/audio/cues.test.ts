import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import marks from "../assets/voices.json";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { createRace } from "../sim/race";
import type { RaceState, SimEvent } from "../sim/types";
import { createCues, LINES } from "./cues";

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
  expect(existsSync(new URL("../assets/voices.mp3", import.meta.url))).toBe(true);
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
test("a micro's conductor calls out as you pass", () => {
  const s = scene();
  s.vehicles = [{ id: 1, kind: "micro", z: 2810, x: -3, speed: 13, w: 2, l: 5 }];
  expect(["lakeside", "chowk"]).toContain(lines(s)[0]);
});
