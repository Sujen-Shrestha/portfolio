import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { bridge, forkRoad, rail, vary } from "../data/course";
import { MAPS } from "../data/maps";
import { createRace, IDLE, step } from "./race";
import { flatMap } from "./testkit";
import { roadAt } from "./track";
import type { Input, MapDef, RaceState } from "./types";

const gas: Input = { ...IDLE, throttle: true };
const FORK = { from: 1000, to: 2000, left: { half: 3.8, surface: "gravel" as const, name: { ne: "क", en: "a" } }, right: { half: 7, stretch: 1.25, name: { ne: "ख", en: "b" } } };
function forked(): MapDef { const m: MapDef = { ...flatMap(), half: 7 }; forkRoad(m.segments, 7, [FORK]); m.forks = [FORK]; return m; }
function alone(map: MapDef, at: Partial<RaceState["riders"][0]>): RaceState {
  const s = createRace({ map, seed: 2, playerBike: BIKES.commuter });
  s.phase = "racing"; s.riders = [s.riders[0]]; s.vehicles = [];
  Object.assign(s.riders[0], { z: 900, x: 0, speed: 30, ...at });
  return s;
}
const ride = (s: RaceState, n: number, input: Input = gas, each?: () => void) => { for (let i = 0; i < n; i++) { step(s, { player: input }); each?.(); } };

test("the road widens and narrows smoothly where a map says so", () => {
  const m: MapDef = { ...flatMap(), half: 5 };
  vary(m.segments, 5, [[500, 3.6], [800, 3.6], [900, 6]]);
  expect(roadAt(m, 650, 0).half).toBeCloseTo(3.6);
  expect(roadAt(m, 1200, 0).half).toBeCloseTo(6);
  for (let z = 0; z < 1500; z++) expect(Math.abs(roadAt(m, z + 1, 0).half - roadAt(m, z, 0).half)).toBeLessThan(0.06);
});
test("a rider on the grass of a narrow stretch is slowed, where the wide road would carry them", () => {
  const m: MapDef = { ...flatMap(), half: 5 };
  vary(m.segments, 5, [[500, 3.6], [1500, 3.6]]);
  const s = alone(m, { x: 4.4 });
  ride(s, 60);
  expect(s.riders[0].speed).toBeLessThan(20);
});

test("a fork divides the road without a jump, and the side you ride on is the way you go", () => {
  const m = forked();
  expect(roadAt(m, 999, -3).half).toBeGreaterThan(7.5);
  for (const [x, side] of [[-3, -1], [3, 1]]) {
    const s = alone(m, { x }), p = s.riders[0];
    let was = p.x, apart = 0;
    ride(s, 60 * 45, gas, () => { expect(Math.abs(p.x - was)).toBeLessThan(0.3); was = p.x; if (p.z < 2000) apart = Math.max(apart, Math.abs(p.x)); });
    expect(p.mode).toBe("riding");
    expect(p.z).toBeGreaterThan(2050);
    expect(apart).toBeGreaterThan(14);
    expect(Math.abs(p.x)).toBeLessThan(7);
    expect(Math.sign(p.x)).toBe(side);
  }
});
test("the short way is gravel, the long way is good tarmac, and it is a close call between them", () => {
  const time = (x: number) => { const s = alone(forked(), { x }); while (s.riders[0].z < 2050) step(s, { player: gas }); return s.tick; };
  const rough = time(-3), smooth = time(3);
  expect(rough).toBeLessThan(smooth);
  expect(smooth / rough).toBeLessThan(1.3);
});
test("traffic takes both ways and stays on the tarmac of whichever it took", () => {
  const s = createRace({ map: forked(), seed: 5, playerBike: BIKES.commuter }), taken = new Set<number>();
  s.phase = "racing"; s.riders = [s.riders[0]];
  Object.assign(s.riders[0], { z: 15000, speed: 0 });
  const off: string[] = [];
  ride(s, 60 * 70, IDLE, () => {
    for (const v of s.vehicles) if (v.speed) {
      const r = roadAt(s.map, v.z, v.x);
      if (Math.abs(v.x - r.x) >= r.half) off.push(`${v.kind} at ${v.z}`);
      if (v.z > 1200 && v.z < 1800) taken.add(Math.sign(v.x));
    }
  });
  expect(off).toEqual([]);
  expect(taken.size).toBe(2);
});
test("rivals split up at a fork, and all come out the other end", () => {
  const s = createRace({ map: forked(), seed: 4, playerBike: BIKES.commuter }), sides = new Map<string, number>();
  s.phase = "racing"; s.vehicles = []; s.riders = s.riders.filter((r) => r.kind !== "police");
  Object.assign(s.riders[0], { z: 60, x: -30, speed: 0 });
  ride(s, 60 * 90, IDLE, () => { for (const r of s.riders) if (r.kind === "rival" && r.z > 1300 && r.z < 1700) sides.set(r.id, Math.sign(r.x)); });
  expect(new Set(sides.values()).size).toBe(2);
  for (const r of s.riders) if (r.kind === "rival") expect(r.z, r.id).toBeGreaterThan(2100);
});

const cliff = (half = 5): MapDef => { const m: MapDef = { ...flatMap(), half, edge: "cliff" }; m.segments.forEach((s) => { s.lake = half + 3.6; }); rail(m.segments, 0, 9000); return m; };
test("a rail holds a rider who drifts into it, at the cost of speed", () => {
  const s = alone(cliff(), { x: -4, speed: 18 });
  ride(s, 120, { ...gas, steer: -0.5 });
  const p = s.riders[0];
  expect(p.mode).toBe("riding");
  expect(p.x).toBeGreaterThan(-6.4);
  expect(p.speed).toBeLessThan(20);
});
test("too much speed into the rail sends you over the edge", () => {
  const s = alone(cliff(), { x: -2, speed: 36 });
  s.map.segments.forEach((g) => { g.curve = 0.02; });
  ride(s, 90);
  expect(s.riders[0].mode).toBe("wrecked");
});
test("a bridge has rails on both sides and a drop beyond both", () => {
  for (const side of [-1, 1]) {
    const m: MapDef = { ...flatMap(), half: 5 };
    bridge(m.segments, 5, 900, 1200);
    const slow = alone(m, { z: 950, x: side * 3, speed: 15 });
    ride(slow, 90, { ...gas, steer: side * 0.6 });
    expect(slow.riders[0].mode).toBe("riding");
    expect(Math.abs(slow.riders[0].x)).toBeLessThan(6.4);
    const fast = alone(m, { z: 950, x: side * 2, speed: 36, lean: side });
    ride(fast, 60, { ...gas, steer: side });
    expect(fast.riders[0].mode).toBe("wrecked");
  }
});

test("broken road is slower than smooth, and snow slower and more slippery", () => {
  const run = (patch: object) => { const m = flatMap(); m.segments.forEach((s) => Object.assign(s, patch)); const s = alone(m, { speed: 20 }); ride(s, 60 * 12); return s.riders[0].speed; };
  const smooth = run({});
  expect(run({ rough: 1 })).toBeLessThan(smooth * 0.92);
  expect(run({ surface: "snow" })).toBeLessThan(run({ surface: "gravel" }));
  const swerve = (surface: "tar" | "snow") => { const m = flatMap(); m.segments.forEach((s) => { s.surface = surface; }); const s = alone(m, { speed: 25 }); ride(s, 30, { ...gas, steer: 0.5 }); return s.riders[0].x; };
  expect(swerve("snow")).toBeLessThan(swerve("tar") * 0.85);
});
test("a tilted road slides you gently toward its low side", () => {
  const slide = (tilt: number) => { const m = flatMap(); m.segments.forEach((s) => { s.tilt = tilt; }); const s = alone(m, { x: 0 }); ride(s, 60); return s.riders[0].x; };
  expect(slide(-1)).toBeGreaterThan(0.5); // left side high
  expect(slide(-1)).toBeLessThan(2.5);
  expect(slide(1)).toBeCloseTo(-slide(-1));
});
test("a pothole costs speed, unless you steer round it or jump it", () => {
  const hit = (x: number) => { const m = flatMap(); m.segments[190].holes = [0]; const s = alone(m, { x, speed: 30 }); let bumps = 0; ride(s, 120, gas, () => { bumps += s.events.filter((e) => e.type === "bump").length; }); return { bumps, speed: s.riders[0].speed }; };
  expect(hit(0).bumps).toBe(1);
  expect(hit(2).bumps).toBe(0);
  expect(hit(0).speed).toBeLessThan(hit(2).speed);
});

const slippy = (): MapDef => ({ ...flatMap(), half: 6, slides: [2000] });
test("a landslide comes down as the player nears, always leaving a way past on the left", () => {
  const s = createRace({ map: slippy(), seed: 3, playerBike: BIKES.commuter }), p = s.riders[0];
  s.phase = "racing"; s.riders = [p]; s.vehicles = [];
  Object.assign(p, { z: 1500, x: -4, speed: 33 });
  let told = 0;
  ride(s, 60 * 17, gas, () => { told += s.events.filter((e) => e.type === "slide").length; });
  expect(told).toBe(1);
  expect(p.mode).toBe("riding");
  Object.assign(p, { z: 1700, speed: 0 });
  ride(s, 60 * 6, IDLE);
  const rocks = s.vehicles.filter((v) => v.kind === "rock");
  expect(rocks.length).toBeGreaterThan(4);
  for (const r of rocks) { expect(Math.abs(r.z - 2000)).toBeLessThan(25); expect(r.x - r.w / 2).toBeGreaterThan(-6 + 3.2); }
  expect(Math.min(...rocks.map((r) => r.x))).toBeLessThan(1.5);
});
test("rivals ride past a landslide, and traffic stops short of it instead of driving through", () => {
  const s = createRace({ map: slippy(), seed: 3, playerBike: BIKES.commuter });
  s.phase = "racing"; s.riders = s.riders.filter((r) => r.kind !== "police");
  Object.assign(s.riders[0], { z: 1780, x: -5.5, speed: 0 });
  ride(s, 60 * 5, IDLE);
  let through = 0;
  ride(s, 60 * 80, IDLE, () => { for (const v of s.vehicles) if (v.speed) for (const r of s.vehicles) if (r.kind === "rock" && r.y === 0 && Math.abs(v.z - r.z) < v.l / 2 && Math.abs(v.x - r.x) < (v.w + r.w) / 2 - 0.3) through++; });
  expect(through).toBe(0);
  expect(s.riders.filter((r) => r.kind === "rival" && r.z > 2100).length).toBeGreaterThanOrEqual(6);
});
test("the way past is as wide on every road where slides happen", () => {
  for (const m of MAPS) for (const z of m.slides ?? []) expect(roadAt(m, z, 0).half * 2, m.id).toBeGreaterThan(8);
});

/** The furthest anyone is moved sideways in one tick while this rider goes through a fork. */
function leap(s: RaceState, to: number, input: (x: number) => Input): number {
  const p = s.riders[0]; let most = 0, x = p.x, bike: number | null = null;
  for (let i = 0; i < 6000 && p.z < to && p.mode !== "wrecked"; i++) {
    step(s, { player: input(p.x) });
    most = Math.max(most, Math.abs(p.x - x), bike !== null && p.fallen ? Math.abs(p.fallen.x - bike) : 0);
    x = p.x; bike = p.fallen?.x ?? null;
  }
  return most;
}
test("crossing from one arm of a fork to the other is ridden, never a jump", () => {
  const roads: [string, MapDef][] = [["plain", forked()], ["railed", (() => { const m = forked(); rail(m.segments, 900, 2100); return m; })()], ...MAPS.filter((m) => m.forks).map((m): [string, MapDef] => [m.id, m])];
  for (const [name, map] of roads) for (const f of map.forks!) for (const side of [-1, 1] as const) for (const after of [20, 90, 250]) {
    const s = alone(map, { z: f.from + after, x: side * 0.4, speed: 22 });
    expect(leap(s, f.to + 60, (x) => ({ ...gas, steer: x * side > -3 ? -side : side })), `${name} from ${side} at ${after}`).toBeLessThan(0.6);
  }
});
test("a bike thrown down between the arms stays where it slid to", () => {
  const map = forked(), s = alone(map, { z: 1250, x: 1.5, speed: 20 });
  s.map.segments[Math.floor(1256 / 5)] = { ...s.map.segments[Math.floor(1256 / 5)], props: [{ x: 1.5, kind: "tree" } as never] };
  expect(leap(s, 1400, () => gas)).toBeLessThan(0.8);
  expect(s.events).toBeDefined();
});
