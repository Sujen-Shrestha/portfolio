import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import type { Input, RaceState, SimEvent } from "./types";

const gas: Input = { ...IDLE, throttle: true };
function scene(half?: number): RaceState {
  const s = createRace({ map: { ...flatMap(), half }, seed: 4, playerBike: BIKES.commuter, rivals: 2 });
  s.phase = "racing";
  s.vehicles = [];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 34 });
  Object.assign(s.riders[1], { z: 9000, speed: 0, weapon: null });
  Object.assign(s.riders[2], { z: 9500, speed: 0, weapon: null });
  return s;
}
const run = (s: RaceState, n: number, player: Input = IDLE, each?: () => void) => {
  const seen: SimEvent[] = [];
  for (let i = 0; i < n; i++) { step(s, { player, "rival-0": IDLE, "rival-1": IDLE }); seen.push(...s.events); each?.(); }
  return seen;
};
const until = (s: RaceState, ok: () => boolean, player: Input) => { let n = 0; while (!ok() && n < 1200) { run(s, 1, player); n++; } return n; };

test("a crash throws the bike clear and the rider runs back to it", () => {
  const s = scene(), p = s.riders[0];
  crash(s, p);
  let widest = 0, high = 0;
  run(s, 75, IDLE, () => { widest = Math.max(widest, Math.hypot(p.fallen!.z - p.z, p.fallen!.x - p.x)); high = Math.max(high, p.fallen!.y); });
  expect(widest).toBeGreaterThan(5);
  expect(high).toBeGreaterThan(0.8);
  const gap = () => Math.hypot(p.fallen!.z - p.z, p.fallen!.x - p.x);
  run(s, 45);
  const before = gap();
  run(s, 20);
  expect(gap()).toBeLessThan(before);
  until(s, () => p.mode === "riding", IDLE);
  expect(p.fallen).toBeNull();
  expect(p.mode).toBe("riding");
});

test("holding accelerate gets you back on the bike sooner", () => {
  const time = (input: Input) => { const s = scene(); crash(s, s.riders[0]); return until(s, () => s.riders[0].mode === "riding", input); };
  expect(time(gas)).toBeLessThan(time(IDLE) - 15);
  expect(time(gas)).toBeLessThan(330);
});

test("a battered bike takes longer to start", () => {
  const time = (frame: number) => { const s = scene(); s.riders[0].frame = frame; crash(s, s.riders[0]); return until(s, () => s.riders[0].mode === "riding", gas); };
  expect(time(40)).toBeGreaterThan(time(100) + 20);
});

test("a dead bike will not start: you reach it, try, and lose", () => {
  const s = scene(), p = s.riders[0];
  p.frame = 20;
  crash(s, p);
  expect(p.frame).toBe(0);
  expect(p.mode).toBe("crashed");
  const seen = run(s, 600, gas);
  expect(seen.filter((e) => e.type === "stall")).toHaveLength(1);
  expect(p.mode).toBe("wrecked");
  expect(s.phase).toBe("over");
});

test("police can grab you while you are running to the bike", () => {
  const s = scene(), p = s.riders[0], c = s.riders.find((r) => r.kind === "police")!;
  s.heat = 40;
  s.pursuers = [c.id];
  crash(s, p);
  run(s, 80, gas);
  expect(p.mode).toBe("crashed");
  for (let i = 0; i < 60 && p.mode === "crashed"; i++) { Object.assign(c, { z: p.z - 1, x: p.x + 1, speed: 5 }); run(s, 1, gas); }
  expect(p.mode).toBe("busted");
});

test("running into the back of a much slower rider brings you down", () => {
  const s = scene(), r = s.riders[1];
  Object.assign(r, { z: 5012, x: 0.2, speed: 12 });
  const seen = run(s, 60, gas);
  expect(seen).toContainEqual(expect.objectContaining({ type: "crash", rider: "player", other: "rival-0" }));
});

test("a gentle nudge from behind does not", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(p, { speed: 20 });
  Object.assign(r, { z: 5003, x: 0.2, speed: 16 });
  expect(run(s, 60).filter((e) => e.type === "crash")).toHaveLength(0);
});

test("swerving hard into a rider hurts and shoves them", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(p, { speed: 25, lean: 1 });
  Object.assign(r, { z: 5000, x: 1.1, speed: 25 });
  const seen: SimEvent[] = [];
  for (let i = 0; i < 30; i++) seen.push(...(step(s, { player: { ...gas, steer: 1 }, "rival-0": gas, "rival-1": IDLE }), s.events));
  expect(seen.filter((e) => e.type === "bump")).toHaveLength(1);
  expect(r.stamina).toBeLessThan(100);
  expect(r.x).toBeGreaterThan(1.3);
});

test("a bike lying in the road jolts whoever hits it, but does not bring them down", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(r, { z: 5030, x: 3, speed: 0, mode: "crashed", modeTicks: 0, fallen: { z: 5030, x: 0, y: 0, vx: 0, vy: 0, speed: 0 } });
  expect(run(s, 60, gas)).toContainEqual(expect.objectContaining({ type: "bump", rider: "player", other: "wreck" }));
  expect(p.mode).toBe("riding");
});

test("whoever knocks a rider down celebrates; crashing alone impresses nobody", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(p, { speed: 20 });
  Object.assign(r, { z: 5000, x: 1.2, speed: 20, stamina: 5 });
  const seen = [...run(s, 1, { ...gas, attack: "punch" }), ...run(s, 60, gas)];
  expect(seen.filter((e) => e.type === "cheer")).toEqual([expect.objectContaining({ rider: "player" })]);
  const alone = scene();
  crash(alone, alone.riders[1]);
  expect(run(alone, 60).filter((e) => e.type === "cheer")).toHaveLength(0);
});

test("a rider shoved into traffic counts as your knockdown", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(r, { z: 5200, lastHitBy: "player", lastHitTick: s.tick });
  crash(s, r, "vehicle-3");
  expect(p.cheerTicks).toBeGreaterThan(0);
});

test("the highway is wider than a city street, and the edge follows the road", () => {
  expect(POKHARA.half).toBeGreaterThanOrEqual(7);
  const speedAt = (half: number) => { const s = scene(half); s.riders[0].x = 6; run(s, 240, gas); return s.riders[0].speed; };
  expect(speedAt(7)).toBeGreaterThan(30);
  expect(speedAt(5)).toBeLessThan(17);
});

test("traffic stops for a rider on foot", () => {
  const s = scene(), p = s.riders[0];
  Object.assign(p, { speed: 0, x: 2.7 });
  crash(s, p);
  Object.assign(p.fallen!, { x: 2.7, vx: 0 });
  s.vehicles = [{ id: 1, kind: "taxi", z: 5030, x: 2.7, speed: -13, w: 1.7, l: 3.8 }];
  run(s, 90);
  expect(s.vehicles[0].z).toBeGreaterThan(p.z + 2);
});

/** The player and one vehicle meeting at the given speeds; true if the player goes down. */
function meet(mine: number, theirs: number, kind: "truck" | "micro" = "truck") {
  const s = scene(7), p = s.riders[0];
  Object.assign(p, { speed: mine, x: 0 });
  s.vehicles = [{ id: 1, kind, z: p.z + (theirs < mine ? 4.2 : -4.2), x: 0.2, speed: theirs, w: 2.4, l: 7 }];
  const seen = run(s, 20);
  return { down: p.mode === "crashed", bumped: seen.some((e) => e.type === "bump"), speed: p.speed };
}
test("speed decides whether a truck knocks you off", () => {
  expect(meet(34, 13).down).toBe(true); // flat out into its back
  expect(meet(20, -13).down).toBe(true); // head-on
  const slow = meet(18, 13); // catching it up gently
  expect(slow.down).toBe(false);
  expect(slow.bumped).toBe(true);
  expect(meet(0, -13).down).toBe(false); // standing still, brushed by a passing one
});
test("a gentle scrape costs less speed than a hard one", () => {
  expect(18 - meet(18, 13).speed).toBeLessThan(5);
});
test("rivals too only fall to traffic at speed", () => {
  const hit = (speed: number) => { const s = scene(7), r = s.riders[1]; Object.assign(r, { z: 6000, x: 0, speed }); s.vehicles = [{ id: 1, kind: "truck", z: 6004.2, x: 0.2, speed: 13, w: 2.4, l: 7 }]; run(s, 20); return r.mode; };
  expect(hit(34)).toBe("crashed");
  expect(hit(17)).toBe("riding");
});
test("a harder swerve hurts more, and a full-speed slam throws a rider off", () => {
  const swerve = (speed: number, shove = 0) => {
    const s = scene(), [p, r] = s.riders;
    Object.assign(p, { speed, lean: 1, vx: shove });
    Object.assign(r, { z: 5000, x: 0.7, speed });
    step(s, { player: { ...gas, steer: 1 }, "rival-0": gas, "rival-1": IDLE });
    return r;
  };
  expect(swerve(10).stamina).toBeGreaterThan(swerve(25).stamina);
  expect(swerve(25).mode).toBe("riding");
  expect(swerve(30, 5).mode).toBe("crashed");
});
test("running into someone a little slower nudges them on and costs you speed", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(p, { speed: 24 });
  Object.assign(r, { z: 5001.5, x: 0.1, speed: 17 });
  step(s, { player: gas, "rival-0": IDLE, "rival-1": IDLE });
  expect(p.speed).toBeLessThan(22);
  expect(r.speed).toBeGreaterThan(18);
  expect([p.mode, r.mode]).toEqual(["riding", "riding"]);
});
