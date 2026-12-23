import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import type { Input, RaceState } from "./types";

const gas: Input = { ...IDLE, throttle: true };
function scene(rivals = 2): RaceState {
  const s = createRace({ map: flatMap(), seed: 6, playerBike: BIKES.commuter, rivals });
  s.phase = "racing";
  s.vehicles = [];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 30 });
  for (let i = 1; i <= rivals; i++) Object.assign(s.riders[i], { z: 9000 + i * 400, speed: 0, weapon: null });
  return s;
}
const cops = (s: RaceState) => s.riders.filter((r) => r.kind === "police");
const run = (s: RaceState, n: number, player: Input = IDLE, each?: () => void) => { for (let i = 0; i < n; i++) { step(s, { player }); each?.(); } };

test("you set off from where the bike lay, not from the middle of the road", () => {
  const s = scene(0), p = s.riders[0];
  crash(s, p);
  run(s, 90);
  Object.assign(p.fallen!, { x: 6, vx: 0 });
  for (let i = 0; i < 900 && p.mode !== "riding"; i++) run(s, 1, gas);
  expect(p.mode).toBe("riding");
  expect(p.x).toBeCloseTo(6, 0);
});

test("an officer who falls is out for good", () => {
  const s = scene(0), c = cops(s)[0];
  Object.assign(c, { z: 5010, speed: 25 });
  s.heat = 60;
  s.pursuers = [c.id];
  crash(s, c, "player");
  run(s, 900, gas, () => { s.heat = 60; });
  expect(c.mode).toBe("wrecked");
  expect(s.pursuers).not.toContain(c.id);
});

test("with every officer down there are no more chases or roadblocks", () => {
  const s = scene(0);
  for (const c of cops(s)) crash(s, c);
  run(s, 300, gas, () => { s.heat = 95; });
  expect(s.pursuers).toEqual([]);
  expect(s.roadblock).toBeNull();
});

test("officers chase and hit rivals too", () => {
  let chased = 0, hits = 0;
  for (let seed = 1; seed <= 6; seed++) {
    const s = createRace({ map: POKHARA, seed, playerBike: BIKES.commuter });
    for (let i = 0; i < 60 * 60; i++) { step(s, { player: IDLE }); if (cops(s).some((c) => c.target)) chased++; hits += s.events.filter((e) => e.type === "hit" && e.rider.startsWith("police") && e.other?.startsWith("rival")).length; }
  }
  expect(chased).toBeGreaterThan(600);
  expect(hits).toBeGreaterThan(2);
});

test("police never take a rival out of the race; only the lake or a dead bike does", () => {
  const s = scene(1), r = s.riders[1];
  crash(s, r);
  for (let i = 0; i < 300; i++) { Object.assign(cops(s)[0], { z: r.z, x: r.x + 1, speed: 0 }); run(s, 1); }
  expect(r.mode).not.toBe("busted");
  r.mode = "riding"; r.frame = 10; r.safeTicks = 0;
  crash(s, r);
  run(s, 900);
  expect(r.mode).toBe("wrecked");
});

test("taking the lead is announced once, and again only after losing it", () => {
  const s = scene(1), [p, r] = s.riders;
  Object.assign(r, { z: 5060, speed: 0, mode: "riding" });
  let leads = 0;
  const count = () => { leads += s.events.filter((e) => e.type === "lead").length; };
  run(s, 600, gas, () => { r.speed = 0; count(); });
  expect(p.z).toBeGreaterThan(r.z);
  expect(leads).toBe(1);
});

test("the Pokhara tour passes its famous places in order", () => {
  const sites = POKHARA.sites!;
  expect(sites.map((s) => s.id)).toEqual(["lakeside", "barahi", "falls", "stupa", "museum", "temple", "sarangkot"]);
  sites.forEach((s, i) => { expect(s.z).toBeGreaterThan(i ? sites[i - 1].z + 400 : 100); expect(s.z).toBeLessThan(POKHARA.length); });
  for (const id of ["cafe", "barahi", "falls", "stupa", "museum", "temple", "viewpoint"]) expect(POKHARA.segments.some((s) => s.props.some((p) => p.kind === id))).toBe(true);
});

test("an officer after a rival never strikes a player who is not wanted", () => {
  const s = scene(1), [p, r] = s.riders, c = cops(s)[0];
  let hurt = 0;
  for (let i = 0; i < 1800; i++) {
    Object.assign(p, { x: 0, speed: 30, mode: "riding" });
    Object.assign(r, { z: p.z, x: 3.4, speed: 30, mode: "riding", stamina: 100, safeTicks: 0 });
    Object.assign(c, { z: p.z, x: 1.7, speed: 30, mode: "riding", target: r.id, huntTicks: 600 });
    run(s, 1, gas);
    hurt += s.events.filter((e) => e.type === "hit" && e.rider === c.id && e.other === "player").length;
  }
  expect(hurt).toBe(0);
});

test("an officer giving up a chase pulls off the road before stopping", () => {
  const s = scene(0), c = cops(s)[0];
  Object.assign(c, { z: 5200, x: 0, speed: 34 });
  let slowOnRoad = 0;
  run(s, 600, IDLE, () => { if (c.speed < 24 && Math.abs(c.x) < 5) slowOnRoad++; });
  expect(slowOnRoad).toBe(0);
  expect(c.speed).toBe(0);
});

test("an officer setting off gathers speed on the verge before joining the road", () => {
  const s = scene(0), [p] = s.riders, c = cops(s)[0];
  Object.assign(c, { z: 5120 });
  s.heat = 40;
  let blocking = 0, joined = false;
  run(s, 900, gas, () => { s.heat = 40; Object.assign(p, { x: -3, speed: 34, mode: "riding" }); if (Math.abs(c.x) < 4.8) { joined = true; if (c.speed < 22) blocking++; } });
  expect(joined).toBe(true);
  expect(blocking).toBe(0);
});

test("riders are warned when an officer comes after the player, but not over and over", () => {
  const s = scene(1), [p] = s.riders, c = cops(s)[0];
  let alarms = 0;
  const near = (heat: number, ticks: number) => run(s, ticks, gas, () => { s.heat = heat; s.lastOffence = s.tick; Object.assign(p, { x: 3, speed: 30, mode: "riding" }); Object.assign(c, { z: p.z + 30, x: -6, speed: 30, mode: "riding" }); alarms += s.events.filter((e) => e.type === "alarm").length; });
  near(0, 300); // riding by on other business
  expect(alarms).toBe(0);
  near(40, 600);
  expect(alarms).toBe(1);
});
