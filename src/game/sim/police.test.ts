import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { barriers, heatLevel } from "./police";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import { BIKES } from "../data/bikes";
import type { Input, RaceState } from "./types";

const gas: Input = { ...IDLE, throttle: true };
const map = flatMap();

function scene(): RaceState {
  const s = createRace({ map, seed: 9, playerBike: BIKES.commuter, rivals: 1 });
  s.phase = "racing";
  s.vehicles = [];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 20 });
  Object.assign(s.riders[1], { z: 9000, speed: 0, weapon: null });
  return s;
}
const cops = (s: RaceState) => s.riders.filter((r) => r.kind === "police");
const tick = (s: RaceState, n = 1, player: Input = IDLE) => { for (let i = 0; i < n; i++) step(s, { player, "rival-0": IDLE }); };

test("five patrol bikes wait along the road, the first within 20 seconds", () => {
  const s = createRace({ map, seed: 1, playerBike: BIKES.commuter });
  expect(cops(s).map((c) => c.z)).toEqual([600, 1900, 3050, 4650, 5850]);
  expect(cops(s).every((c) => c.speed === 0)).toBe(true);
});

test("heat levels start at 25, 55 and 85", () => {
  expect([0, 24.9, 25, 54, 55, 84, 85, 100].map(heatLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
});

function landPunch(s: RaceState) {
  const [p, r] = s.riders;
  Object.assign(r, { z: p.z, x: 1.2, speed: p.speed, mode: "riding", stamina: 100, safeTicks: 0 });
  step(s, { player: { ...IDLE, attack: "punch" }, "rival-0": IDLE });
  tick(s, 8);
}

test("a hit near an officer adds 12 heat, and none when nobody sees it", () => {
  const seen = scene();
  cops(seen)[0].z = 5080;
  landPunch(seen);
  expect(seen.heat).toBe(12);
  const unseen = scene();
  landPunch(unseen);
  expect(unseen.heat).toBe(0);
});

test("hitting a vehicle adds 8 heat", () => {
  const s = scene();
  s.vehicles = [{ id: 1, kind: "truck", z: 5010, x: 0, speed: 0, w: 1.7, l: 3.8 }];
  tick(s, 60);
  expect(s.heat).toBe(8);
});

test("speeding past a waiting officer starts a chase but never more than level 1", () => {
  const s = scene();
  s.riders[0].speed = 36;
  cops(s)[0].z = 5050;
  let peak = 0;
  for (let i = 0; i < 60 * 8; i++) { tick(s, 1, gas); peak = Math.max(peak, s.heat); }
  expect(peak).toBeGreaterThanOrEqual(25);
  expect(peak).toBeLessThanOrEqual(31);
});

test("a chasing officer comes into view beside the player", () => {
  const s = scene();
  s.heat = 40;
  let beside = 0;
  for (let i = 0; i < 60 * 15; i++) { s.heat = 40; s.lastOffence = s.tick; tick(s, 1, gas); if (cops(s).some((c) => Math.abs(c.z - s.riders[0].z) < 4)) beside++; }
  expect(beside).toBeGreaterThan(120);
});

test("a chase fades after 10 s without a new offence, even with an officer near", () => {
  const s = scene();
  s.heat = 30;
  s.lastOffence = 0;
  tick(s, 60 * 9, gas);
  expect(s.heat).toBeGreaterThan(25);
  tick(s, 60 * 5, gas);
  expect(s.heat).toBeLessThan(25);
});

test("knocking down an officer adds 30 heat", () => {
  const s = scene();
  const c = cops(s)[0];
  Object.assign(c, { z: 5000, x: 1.2, speed: 20, stamina: 5 });
  step(s, { player: { ...IDLE, attack: "punch" }, "rival-0": IDLE });
  tick(s, 7);
  expect(c.mode).toBe("crashed");
  expect(s.heat).toBe(42);
});

test("heat holds for 6 s out of sight, then falls 5 per second", () => {
  const s = scene();
  s.heat = 20;
  tick(s, 355);
  expect(s.heat).toBe(20);
  tick(s, 65);
  expect(s.heat).toBeCloseTo(15, 0);
});

test("level 1 sends one pursuer, level 2 sends two who use the baton", () => {
  const one = scene();
  one.heat = 30;
  tick(one, 2, gas);
  expect(one.pursuers).toHaveLength(1);

  const two = scene();
  two.heat = 60;
  let baton = 0;
  for (let i = 0; i < 60 * 40; i++) {
    two.heat = 60;
    Object.assign(two.riders[0], { mode: "riding", stamina: 100, speed: Math.min(two.riders[0].speed, 25) });
    tick(two, 1, gas);
    baton += two.events.filter((e) => e.type === "hit" && e.rider.startsWith("police") && e.kind === "weapon").length;
  }
  expect(two.pursuers).toHaveLength(2);
  expect(baton).toBeGreaterThan(0);
});

test("a pursuer calms down once heat drops below level 1", () => {
  const s = scene();
  s.heat = 30;
  tick(s, 5, gas);
  s.heat = 10;
  tick(s, 2, gas);
  expect(s.pursuers).toHaveLength(0);
});

test("level 3 places one roadblock well ahead with a passable gap", () => {
  const s = scene();
  s.heat = 90;
  tick(s, 1, gas);
  expect(s.events.filter((e) => e.type === "roadblock")).toHaveLength(1);
  expect(s.roadblock!.z - s.riders[0].z).toBeGreaterThanOrEqual(250);
  const z = s.roadblock!.z;
  tick(s, 30, gas);
  expect(s.roadblock!.z).toBe(z);
});

const through = (offset: number) => {
  const s = scene();
  s.roadblock = { z: 5030, gapX: 1 };
  s.riders[0].x = 1 + offset;
  let crashed = false;
  for (let i = 0; i < 120; i++) { tick(s); crashed ||= s.riders[0].mode === "crashed"; }
  return !crashed;
};
test("the gap is at least 2.5 m wide and the rest of the road is blocked", () => {
  expect([-1.25, 0, 1.25].map(through)).toEqual([true, true, true]);
  expect([-2.5, 2.5].map(through)).toEqual([false, false]);
});

test("barriers are drawn exactly where the road is blocked", () => {
  for (const gapX of [-3.2, -2.1, -1, 1, 2.1, 3.2]) {
    const { xs, width } = barriers(gapX);
    const left = Math.max(...xs.filter((x) => x < gapX)) + width / 2, right = Math.min(...xs.filter((x) => x > gapX)) - width / 2;
    expect(left).toBeCloseTo(gapX - 1.4);
    expect(right).toBeCloseTo(gapX + 1.4);
    expect(Math.min(...xs) - width / 2).toBeLessThanOrEqual(-7);
    expect(Math.max(...xs) + width / 2).toBeGreaterThanOrEqual(7);
  }
});

test("a waiting officer does not arrest someone who is not wanted", () => {
  const s = scene();
  Object.assign(s.riders[0], { mode: "crashed", modeTicks: 0, speed: 0 });
  Object.assign(cops(s)[0], { z: 5002, x: 1, speed: 0 });
  tick(s, 100);
  expect(s.riders[0].mode).not.toBe("busted");
});

test("a pursuer beside a fallen player for 45 ticks busts them", () => {
  const s = scene();
  s.heat = 40;
  s.pursuers = ["police-0"];
  Object.assign(s.riders[0], { mode: "crashed", modeTicks: 0, speed: 0 });
  Object.assign(cops(s)[0], { z: 5002, x: 1, speed: 0 });
  tick(s, 44);
  expect(s.riders[0].mode).toBe("crashed");
  tick(s, 1);
  expect(s.riders[0].mode).toBe("busted");
  expect(s.phase).toBe("over");
});

test("riding at 10 m/s next to an officer is not a bust", () => {
  const s = scene();
  for (let i = 0; i < 120; i++) {
    Object.assign(s.riders[0], { speed: 10 });
    Object.assign(cops(s)[0], { z: s.riders[0].z, x: 2, speed: 10 });
    tick(s);
  }
  expect(s.riders[0].mode).toBe("riding");
});

test("no bust during the countdown or after finishing", () => {
  const s = createRace({ map, seed: 1, playerBike: BIKES.commuter, rivals: 0 });
  Object.assign(cops(s)[0], { z: 10, x: 0 });
  for (let i = 0; i < 179; i++) step(s, { player: IDLE });
  expect(s.riders[0].mode).toBe("riding");
  const f = scene();
  Object.assign(f.riders[0], { mode: "finished", finishTick: 1, speed: 0 });
  Object.assign(cops(f)[0], { z: 5000, x: 1 });
  tick(f, 100);
  expect(f.riders[0].mode).toBe("finished");
});

test("rivals are never arrested", () => {
  const s = scene();
  const r = s.riders[1];
  Object.assign(r, { mode: "crashed", modeTicks: 0, speed: 0 });
  Object.assign(cops(s)[0], { z: r.z, x: r.x + 1 });
  tick(s, 60);
  expect(r.mode).not.toBe("busted");
  expect(s.phase).toBe("racing");
});

const downWith = (gap: number) => {
  const s = scene();
  s.heat = 40;
  s.pursuers = ["police-0"];
  s.riders[0].speed = 36;
  crash(s, s.riders[0]);
  Object.assign(cops(s)[0], { z: 5000 - gap, x: 1.2, speed: 38 });
  tick(s, 400, gas);
  return s.riders[0].mode;
};
test("an officer alongside overshoots a fallen rider, but one behind makes the arrest", () => {
  expect(downWith(0)).toBe("riding");
  expect(downWith(35)).toBe("busted");
});
