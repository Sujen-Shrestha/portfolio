import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import old from "../assets/atlas.json";
import crew from "../assets/crew.json";
import gang from "../assets/gang-sheet.json";
import { BIKES } from "../data/bikes";
import { MAPS, mapById } from "../data/maps";
import { edges, groundAt } from "../render/terrain";
import { REACHES } from "../render/scene";
import { createRace, IDLE, step } from "./race";
import { flatMap } from "./testkit";
import { roadAt } from "./track";
import { flashing } from "./traffic";
import type { Input, MapDef, RaceState, Vehicle } from "./types";

/** Every sheet that is loaded whatever the map. */
const base = { ...old, ...crew, ...gang };

const gas: Input = { ...IDLE, throttle: true };
function alone(map: MapDef, at: Partial<RaceState["riders"][0]>): RaceState {
  const s = createRace({ map, seed: 2, playerBike: BIKES.commuter });
  s.phase = "racing"; s.riders = [s.riders[0]]; s.vehicles = [];
  Object.assign(s.riders[0], { z: 900, x: 0, speed: 25, ...at });
  return s;
}
const made = (surface: "tar" | "snow") => { const m: MapDef = { ...flatMap(), half: 30 }; m.segments.forEach((s) => { s.surface = surface; }); return m; };

test("on ice the bike goes on sliding after the bars are straight, and takes far longer to stop", () => {
  const slide = (surface: "tar" | "snow") => { const s = alone(made(surface), {}), p = s.riders[0]; for (let i = 0; i < 45; i++) step(s, { player: { ...gas, steer: 1 } }); for (let i = 0; i < 8; i++) step(s, { player: gas }); const x = p.x; for (let i = 0; i < 60; i++) step(s, { player: gas }); return p.x - x; };
  expect(slide("tar")).toBeLessThan(0.6);
  expect(slide("snow")).toBeGreaterThan(1.8);
  const stop = (surface: "tar" | "snow") => { const s = alone(made(surface), {}), p = s.riders[0]; for (let i = 0; i < 600 && p.speed > 1; i++) step(s, { player: { ...IDLE, brake: true } }); return p.z - 900; };
  expect(stop("snow")).toBeGreaterThan(stop("tar") * 2);
});
test("but ice can still be ridden", () => {
  const s = alone(made("snow"), {}), p = s.riders[0];
  for (let i = 0; i < 90; i++) step(s, { player: { ...gas, steer: -1 } });
  expect(p.x).toBeLessThan(-3);
  for (let i = 0; i < 180; i++) step(s, { player: { ...gas, steer: 1 } });
  expect(p.x).toBeGreaterThan(-1);
});
test("Mustang's black road has no potholes; its gravel still does", () => {
  const segs = mapById("mustang").segments;
  expect(segs.some((s) => s.surface === "tar")).toBe(true);
  expect(segs.filter((s) => s.surface === "tar" && (s.holes || s.rough))).toEqual([]);
  expect(segs.some((s) => s.surface === "gravel" && s.holes)).toBe(true);
});
test("in Kathmandu the road is good until Swayambhu, and bad only after it", () => {
  const m = mapById("kathmandu"), swayambhu = m.sites!.find((s) => s.id === "swayambhu")!.z, segs = m.segments;
  expect(segs.slice(0, swayambhu / 5 + 1).filter((s) => s.rough || s.holes)).toEqual([]);
  expect(segs.slice(swayambhu / 5, swayambhu / 5 + 100).some((s) => s.rough)).toBe(true);
});
test("only Kathmandu has an underpass, at Kalanki, under the crossroads", () => {
  expect(MAPS.filter((m) => m.segments.some((s) => s.roof)).map((m) => m.id)).toEqual(["kathmandu"]);
  const m = mapById("kathmandu"), at = m.sites!.find((s) => s.id === "kalanki")!.z / 5, s = m.segments[at];
  expect(s.roof).toBe(true);
  expect(s.trench).toBeGreaterThan(5);
  expect(groundAt(m, at, 14) - s.y).toBeGreaterThan(5); // the city goes on above
  expect(m.segments.slice(at, at + 40).some((q) => !q.trench)).toBe(true); // and up again
});
test("its walls hold you on both sides", () => {
  for (const side of [-1, 1]) {
    const s = alone(mapById("kathmandu"), { z: 390, speed: 30 }), p = s.riders[0];
    for (let i = 0; i < 90; i++) { step(s, { player: { ...gas, steer: side } }); if (s.map.segments[Math.floor(p.z / 5)].trench! > 2) expect(Math.abs(p.x)).toBeLessThan(roadAt(s.map, p.z, p.x).half + 1.1); }
    expect(p.mode).toBe("riding");
  }
});
test("past Mugling one side of the Prithvi Highway is good and the other broken, and they change over", () => {
  const m = mapById("prithvi"), z0 = m.sites!.find((s) => s.id === "mugling")!.z;
  expect(m.segments.slice(0, z0 / 5).some((s) => s.bad)).toBe(false);
  expect(new Set(m.segments.filter((s) => s.bad).map((s) => s.bad)).size).toBe(2);
  const i = m.segments.findIndex((s) => s.bad), side = m.segments[i].bad!;
  expect(roadAt(m, i * 5 + 1, side * 3)).toMatchObject({ surface: "gravel" });
  expect(roadAt(m, i * 5 + 1, side * 3).rough).toBeGreaterThan(0.5);
  expect(roadAt(m, i * 5 + 1, -side * 3)).toMatchObject({ surface: "tar", rough: 0 });
});
test("someone about to meet you head on flashes their lights in good time; nobody else does", () => {
  const s = alone({ ...flatMap(), half: 7 }, { x: -2, speed: 30 });
  const v = (over: Partial<Vehicle>): Vehicle => ({ id: 1, kind: "bus", z: 980, x: -2, speed: -15, w: 2.5, l: 9.5, ...over });
  expect(flashing(s, v({}))).toBe(true);
  expect(flashing(s, v({ x: 4 }))).toBe(false); // in its own lane
  expect(flashing(s, v({ x: 4, aim: -1 }))).toBe(true); // pulling out at you
  expect(flashing(s, v({ speed: 15 }))).toBe(false); // going your way
  expect(flashing(s, v({ z: 1300 }))).toBe(false); // still far off
  expect(flashing(s, v({ z: 895 }))).toBe(false); // gone by
});
test("nothing beside the road is drawn so wide that it hangs over the tarmac", () => {
  for (const m of MAPS) {
    const file = new URL(`../assets/sets/${m.id}.json`, import.meta.url), frames = { ...base, ...(existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {}) } as unknown as Record<string, number[]>;
    m.segments.slice(0, m.length / 5).forEach((s, i) => { for (const p of s.props) {
      if (p.kind === "parkgate" || p.kind === "dhoka" || p.kind === "pole") continue; // an arch to ride through, and a lamp's arm
      const [a, b] = REACHES(p.kind, p.x, frames[p.kind]), [l, r] = edges(m, i);
      if (s.ways && p.x > s.ways[0].x && p.x < s.ways[1].x) continue;
      expect(p.x < 0 ? p.x + b - l : r - (p.x + a), `${m.id} ${p.kind} at ${i * 5}`).toBeLessThan(0.05);
    } });
  }
});
test("no poles or wires in the underpass", () => {
  for (const s of mapById("kathmandu").segments) if (s.trench) expect(s.props.filter((p) => p.kind === "pole")).toEqual([]);
});
