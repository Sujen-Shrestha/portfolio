import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import type { Difficulty } from "../data/difficulty";
import { MAPS, mapById } from "../data/maps";
import { prowlerFrame } from "../render/sprites";
import { createRace, IDLE, step } from "./race";
import { flatMap } from "./testkit";
import type { Input, ProwlerKind, RaceState, SimEvent } from "./types";

const gas: Input = { ...IDLE, throttle: true };
function meet(kind: ProwlerKind, me: Partial<RaceState["riders"][0]> = {}, level: Difficulty = "normal", side: -1 | 1 = 1) {
  const s = createRace({ map: { ...flatMap(), prowl: [{ kind, z: 600, side }] }, seed: 2, playerBike: BIKES.commuter, level });
  s.phase = "racing"; s.riders = [s.riders[0]]; s.vehicles = [];
  Object.assign(s.riders[0], { z: 480, x: 0, speed: 28, ...me });
  return s;
}
const run = (s: RaceState, ticks: number, input: (s: RaceState) => Input = () => gas) => { const seen: SimEvent[] = []; for (let i = 0; i < ticks; i++) { step(s, { player: input(s) }); seen.push(...s.events); } return seen; };
const count = (seen: SimEvent[], type: SimEvent["type"]) => seen.filter((e) => e.type === type).length;

test("a dog comes out at whoever rides straight on, and bites", () => {
  for (const speed of [10, 18, 28, 36]) for (const side of [-1, 1] as const) {
    const s = meet("dog", { speed, z: 540 }, "normal", side), seen = run(s, 600, (q) => ({ ...IDLE, throttle: q.riders[0].speed < speed }));
    expect(count(seen, "growl"), `${speed}`).toBe(1);
    expect(count(seen, "bite"), `${speed} from ${side}`).toBeGreaterThan(0);
    expect(count(seen, "crash")).toBe(0);
  }
});
test("swerving as it springs saves you", () => {
  const seen = run(meet("dog"), 240, (s) => (s.prowlers[0].mode === "leap" ? { ...gas, steer: -1 } : gas));
  expect(count(seen, "bite")).toBe(0);
});
test("a kick sends it off, from whichever side it comes", () => {
  for (const side of [-1, 1] as const) {
    const s = meet("dog", { speed: 14, z: 560 }, "normal", side), seen = run(s, 400, (q) => ({ ...IDLE, throttle: q.riders[0].speed < 14, attack: Math.abs(q.prowlers[0].z - q.riders[0].z) < 6 ? "kick" : null }));
    expect(count(seen, "yelp"), `${side}`).toBe(1);
    expect(s.prowlers[0].mode).toBe("gone");
  }
});
test("a tiger or a rhino throws you off, except on an easy race", () => {
  for (const kind of ["tiger", "rhino"] as const) {
    expect(count(run(meet(kind), 400), "crash"), kind).toBe(1);
    const easy = run(meet(kind, {}, "easy"), 400);
    expect(count(easy, "bite"), kind).toBeGreaterThan(0);
    expect(count(easy, "crash"), kind).toBe(0);
  }
});
test("a charging rhino can be ridden round", () => {
  const s = meet("rhino"), seen = run(s, 300, (q) => ({ ...gas, steer: q.prowlers[0].z - q.riders[0].z < 30 && q.riders[0].x > -3.5 ? -1 : 0 }));
  expect(count(seen, "growl")).toBe(1);
  expect(count(seen, "bite")).toBe(0);
});
test("they leave alone anyone just back on the bike, or on foot", () => {
  const safe = meet("dog"); safe.mercyUntil = 9999;
  expect(run(safe, 300)).toEqual([]);
  const down = meet("tiger", { z: 575, speed: 0 }); down.riders[0].mode = "crashed"; down.riders[0].fallen = { z: 578, x: 1, y: 0, speed: 0, vx: 0, vy: 0 };
  expect(count(run(down, 60, () => IDLE), "bite")).toBe(0);
});
test("only Kathmandu and Chitwan have them for now, clear of bridges and the underpass, and all are drawn", () => {
  expect(MAPS.filter((m) => m.prowl).map((m) => m.id).sort()).toEqual(["chitwan", "kathmandu"]);
  expect(mapById("kathmandu").prowl!.every((h) => h.kind === "dog")).toBe(true);
  expect(new Set(mapById("chitwan").prowl!.map((h) => h.kind))).toEqual(new Set(["dog", "tiger", "rhino"]));
  const read = (f: string) => { const u = new URL(`../assets/${f}.json`, import.meta.url); return existsSync(u) ? Object.keys(JSON.parse(readFileSync(u, "utf8"))) : []; };
  for (const m of MAPS) for (const h of m.prowl ?? []) {
    const s = m.segments[h.z / 5];
    expect(!s.deck && !s.trench && !!s.ways === !!h.way && h.z < m.length, `${m.id} ${h.z}`).toBe(true);
    const drawn = new Set([...read("crew"), ...read(`sets/${m.id}`)]);
    for (const mode of ["wait", "run", "leap", "gone"] as const) for (let id = 0; id < 3; id++) for (let tick = 0; tick < 40; tick += 3) if (mode !== "leap" || h.kind !== "rhino") { const f = prowlerFrame({ id, kind: h.kind, mode, z: 0, x: 0, y: 0, speed: 9, vx: 1, way: 0, side: 1, ticks: 0, rest: 0 }, tick); expect(drawn.has(f), f).toBe(true); }
  }
});
