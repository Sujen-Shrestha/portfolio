import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { mapById, MAPS } from "../data/maps";
import { createRace, IDLE, step } from "./race";
import { roadAt } from "./track";
import { showersFor } from "./weather";
import type { RaceState } from "./types";

const race = (id: string, seed = 3) => createRace({ map: mapById(id), seed, playerBike: BIKES.commuter });
/** The player by themselves on a straight, the road held at this wetness. */
function alone(wet: number) {
  const s = race("pokhara"), p = s.riders[0];
  Object.assign(s, { phase: "racing", tick: 400, riders: [p], vehicles: [], prowlers: [], showers: [], wet, map: { ...s.map, segments: s.map.segments.map((g) => ({ ...g, curve: 0, holes: undefined, tilt: 0 })) } });
  Object.assign(p, { z: 400, x: 0, speed: 30 });
  return { s, p };
}
const ride = (s: RaceState, n: number, input: object) => { for (let i = 0; i < n; i++) step(s, { player: { ...IDLE, ...input } }); };

test("it rains in Pokhara only, after a dry start, and the road dries between showers", () => {
  for (const m of MAPS) expect(race(m.id).showers.length > 0, m.id).toBe(m.id === "pokhara");
  for (let seed = 0; seed < 20; seed++) {
    const all = showersFor(seed);
    expect(all[0][0]).toBeGreaterThan(17 * 60);
    expect(all[0][0]).toBeLessThan(33 * 60); // nobody finishes without meeting it
    all.slice(1).forEach(([from], i) => expect(from - all[i][1]).toBeGreaterThan(29 * 60));
  }
  const s = race("pokhara"), [from, to] = s.showers[0], seen: string[] = [];
  Object.assign(s, { phase: "racing", tick: from - 2, vehicles: [], prowlers: [] });
  const go = (until: number) => { while (s.tick < until) { step(s, { player: IDLE }); for (const e of s.events) if (e.type === "rain") seen.push(e.rider); } };
  go(from + 6 * 60);
  expect([s.rain, s.wet]).toEqual([1, 1]);
  go(to + 5 * 60);
  expect(s.rain).toBe(0);
  expect(s.wet).toBeGreaterThan(0.5);
  go(to + 15 * 60);
  expect(s.wet).toBe(0);
  expect(seen).toEqual(["player"]);
});

test("a wet road takes longer to stop on, and the bike slides on after the bars are straight", () => {
  const stop = (wet: number) => { const { s, p } = alone(wet), from = p.z; ride(s, 400, { brake: true }); return p.z - from; };
  expect(stop(1)).toBeGreaterThan(stop(0) * 1.5);
  const slide = (wet: number) => { const { s, p } = alone(wet); ride(s, 25, { throttle: true, steer: 1 }); const x = p.x; ride(s, 40, { throttle: true }); return p.x - x; };
  expect(slide(1)).toBeGreaterThan(slide(0) + 0.8);
});

test("street dogs and no cows in Kathmandu; goats on every other road, one side at a time, never in town", () => {
  for (const m of MAPS) for (let seed = 1; seed < 6; seed++) {
    const beasts = race(m.id, seed).vehicles.filter((v) => v.kind === "cow"), goats = beasts.filter((v) => v.look?.startsWith("goat"));
    if (m.id === "kathmandu") {
      expect(goats).toEqual([]);
      expect(beasts.length).toBeGreaterThan(3);
      expect(m.animals!.every((a) => a.startsWith("dog"))).toBe(true);
      expect(beasts.every((v) => v.w < 1)).toBe(true);
      continue;
    }
    expect(goats.length, m.id).toBeGreaterThan(8);
    for (const g of goats) {
      expect(m.goats!.skip?.some(([a, b]) => g.z > a + 25 && g.z < b - 25) ?? false, `${m.id} ${g.z}`).toBe(false);
      const road = roadAt(m, g.z, 0), herd = goats.filter((o) => Math.abs(o.z - g.z) < 12);
      expect(herd.every((o) => (o.x - road.x) * (g.x - road.x) > 0), `${m.id} ${g.z}`).toBe(true);
    }
  }
});

test("a goat steps out of the way of a truck, then goes back", () => {
  const s = race("prithvi"), g = s.vehicles.find((v) => v.look?.startsWith("goat"))!, truck = s.vehicles.find((v) => v.kind === "truck")!, home = g.x;
  Object.assign(s, { phase: "racing", tick: 400, riders: [s.riders[0]], vehicles: [g, truck] });
  Object.assign(truck, { z: g.z - 25, x: g.x + 0.3, speed: 13 });
  let near = 99;
  for (let i = 0; i < 240; i++) { step(s, { player: IDLE }); if (Math.abs(truck.z - g.z) < 3) near = Math.min(near, Math.abs(truck.x - g.x)); }
  expect(near).toBeGreaterThan(1.1);
  for (let i = 0; i < 400; i++) step(s, { player: IDLE });
  expect(Math.abs(g.x - home)).toBeLessThan(0.2);
});

test("officers and rivals trade blows on every map", () => {
  for (const m of MAPS) {
    let by = 0, back = 0;
    for (let seed = 1; seed < 5; seed++) {
      const s = race(m.id, seed);
      while (s.tick < 9000 && s.phase !== "over") {
        step(s, { player: { ...IDLE, throttle: s.riders[0].speed < 20 } });
        for (const e of s.events) if (e.type === "hit") { if (e.rider.startsWith("police") && e.other!.startsWith("rival")) by++; if (e.rider.startsWith("rival") && e.other!.startsWith("police")) back++; }
      }
    }
    expect(by, m.id).toBeGreaterThan(1);
    expect(back, m.id).toBeGreaterThan(1);
  }
}, 60_000);
