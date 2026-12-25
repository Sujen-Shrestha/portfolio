import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { flatMap, seeds } from "./testkit";
import { BIKES } from "../data/bikes";
import { RULES } from "../data/difficulty";
import { RIVALS } from "../data/rivals";
import { POKHARA } from "../data/pokhara";
import type { Input } from "./types";

const gas: Input = { ...IDLE, throttle: true };

test("there are seven distinct rivals", () => {
  expect(new Set(RIVALS.map((r) => r.look)).size).toBe(7);
});

test("rivals avoid a stopped truck in at least 90% of trials", () => {
  let clean = 0;
  for (const seed of seeds(50)) {
    const s = createRace({ map: flatMap(), seed, playerBike: BIKES.commuter, rivals: 1 });
    s.phase = "racing";
    const r = s.riders[1];
    Object.assign(r, { z: 300, x: -4 + (seed % 9), speed: 34 });
    s.vehicles = [{ id: 1, kind: "truck", z: 420, x: -2.6 + (seed % 3) * 2.6, speed: 0, w: 2.4, l: 7 }];
    for (let i = 0; i < 360; i++) step(s, { player: IDLE });
    if (r.frame === 100 && r.z > 430) clean++;
  }
  expect(clean).toBeGreaterThanOrEqual(45);
});

test("a rival with a grudge attacks that rider more often", () => {
  const swings = (grudge: number) => {
    let n = 0;
    for (const seed of seeds(30)) {
      const s = createRace({ map: flatMap(), seed, playerBike: BIKES.commuter, rivals: 1 });
      s.phase = "racing";
      s.vehicles = [];
      const [p, r] = s.riders;
      if (grudge) r.grudges.player = grudge;
      for (let i = 0; i < 300; i++) {
        Object.assign(p, { z: r.z, x: 0, speed: r.speed, mode: "riding", stamina: 100, safeTicks: 0 });
        step(s, { player: gas });
        if (r.attack?.tick === 0) n++;
      }
    }
    return n;
  };
  expect(swings(3)).toBeGreaterThan(swings(0) * 1.25);
});

test("pedestrians always get clear", () => {
  const s = createRace({ map: flatMap(), seed: 1, playerBike: BIKES.commuter, rivals: 0 });
  s.phase = "racing";
  s.vehicles = seeds(20).map((i) => ({ id: i, kind: "pedestrian" as const, z: 100 + i * 40, x: i % 2 ? 4.6 : -4.6, speed: 0, w: 0.6, l: 0.6 }));
  const p = s.riders[0];
  for (let i = 0; i < 1500; i++) {
    const ahead = s.vehicles.find((v) => v.z > p.z);
    step(s, { player: { ...gas, steer: ahead ? Math.sign(ahead.x - p.x) : 0 } });
    for (const v of s.vehicles) expect(Math.abs(v.x - p.x) < 0.6 && Math.abs(v.z - p.z) < 1).toBe(false);
  }
  expect(p.z).toBeGreaterThan(400);
});

test("hitting a cow crashes the rider and leaves the cow unbothered", () => {
  const s = createRace({ map: flatMap(), seed: 1, playerBike: BIKES.commuter, rivals: 0 });
  s.phase = "racing";
  const cow = { id: 1, kind: "cow" as const, z: 60, x: 0, speed: 0, w: 1.1, l: 2.2 };
  s.rules = RULES.hard; // elsewhere a cow only shoves
  s.vehicles = [{ ...cow }];
  Object.assign(s.riders[0], { x: 0, speed: 20 });
  let crashed = false;
  for (let i = 0; i < 200; i++) { step(s, { player: gas }); crashed ||= s.riders[0].mode === "crashed"; }
  expect(crashed).toBe(true);
  expect(s.vehicles[0]).toEqual(cow);
});

test("traffic never appears within 80 m of the player", () => {
  const s = createRace({ map: POKHARA, seed: 5, playerBike: BIKES.commuter });
  for (const v of s.vehicles) expect(Math.abs(v.z - s.riders[0].z)).toBeGreaterThan(80);
  let last = new Map(s.vehicles.map((v) => [v.id, v.z]));
  for (let i = 0; i < 9000; i++) {
    step(s, { player: gas });
    for (const v of s.vehicles) {
      if (Math.abs(v.z - (last.get(v.id) ?? -1e9)) > 5) expect(Math.abs(v.z - s.riders[0].z)).toBeGreaterThan(80);
    }
    last = new Map(s.vehicles.map((v) => [v.id, v.z]));
  }
});

/** Swings at a player riding alongside, who may have hit this rival first. */
const provoked = (index: number, grudge: number) => {
  let n = 0;
  for (const seed of seeds(12)) {
    const s = createRace({ map: flatMap(), seed, playerBike: BIKES.commuter });
    s.phase = "racing";
    s.vehicles = [];
    const p = s.riders[0], r = s.riders[1 + index];
    s.riders = [p, r];
    if (grudge) r.grudges.player = grudge;
    for (let i = 0; i < 600; i++) {
      Object.assign(p, { z: r.z, x: 0, speed: r.speed, mode: "riding", stamina: 100, safeTicks: 0 });
      step(s, { player: gas });
      if (r.attack?.tick === 0) n++;
    }
  }
  return n;
};
test("some rivals pick fights and the others keep the peace until you hit them", () => {
  const hostile = RIVALS.filter((r) => r.hostile), calm = RIVALS.filter((r) => !r.hostile);
  expect(hostile.length).toBeGreaterThanOrEqual(3);
  expect(calm.length).toBeGreaterThanOrEqual(3);
  for (const r of hostile) expect(provoked(RIVALS.indexOf(r), 0), r.name).toBeGreaterThan(12); // about one swing every ten seconds at least
  for (const r of calm) { expect(provoked(RIVALS.indexOf(r), 0), r.name).toBe(0); expect(provoked(RIVALS.indexOf(r), 2), r.name).toBeGreaterThan(0); }
});
test("a hostile rival comes looking for the player; a peaceful one rides on", () => {
  const closest = (index: number, z: number) => {
    const s = createRace({ map: flatMap(), seed: 3, playerBike: BIKES.commuter });
    s.phase = "racing";
    s.vehicles = [];
    const p = s.riders[0], r = s.riders[1 + index];
    s.riders = [p, r];
    Object.assign(p, { z: 500, x: -3, speed: 31 });
    Object.assign(r, { z: 500 + z, x: 3, speed: 34 });
    let min = 999;
    for (let i = 0; i < 900; i++) { p.speed = 31; p.x = -3; step(s, { player: IDLE }); min = Math.min(min, Math.hypot(r.z - p.z, r.x - p.x)); }
    return min;
  };
  expect(closest(RIVALS.findIndex((r) => r.hostile), 25)).toBeLessThan(3);
  expect(closest(RIVALS.findIndex((r) => !r.hostile), 25)).toBeGreaterThan(15);
});
test("buses, coaches, micros and jeeps share the road, the big ones being long", () => {
  const s = createRace({ map: POKHARA, seed: 2, playerBike: BIKES.commuter });
  const kinds = new Set(s.vehicles.map((v) => v.kind));
  for (const k of ["bus", "coach", "micro", "jeep"] as const) expect(kinds, k).toContain(k);
  expect(s.vehicles.find((v) => v.kind === "bus")!.l).toBeGreaterThan(8);
});
