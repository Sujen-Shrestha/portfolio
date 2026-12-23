import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import { BIKES } from "../data/bikes";
import { RIVALS } from "../data/rivals";
import type { Input, RaceState, SimEvent, Vehicle } from "./types";

const gas: Input = { ...IDLE, throttle: true };
function scene(rival = 1): RaceState {
  const s = createRace({ map: { ...flatMap(), half: 7 }, seed: 4, playerBike: BIKES.commuter });
  s.phase = "racing";
  s.vehicles = [];
  s.riders = [s.riders[0], s.riders[1 + rival]];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 30 });
  Object.assign(s.riders[1], { z: 9000, speed: 0, weapon: null });
  return s;
}
const run = (s: RaceState, n: number, inputs: Record<string, Input> = { player: IDLE }, each?: () => void) => {
  const seen: SimEvent[] = [];
  for (let i = 0; i < n; i++) { step(s, inputs); seen.push(...s.events); each?.(); }
  return seen;
};
const HOSTILE = RIVALS.findIndex((r) => r.hostile), CALM = RIVALS.findIndex((r) => !r.hostile);

test("a blow costs whoever takes it some speed, heavy blows more", () => {
  const lost = (weapon: "lathi" | null) => {
    const s = scene(), [p, r] = s.riders;
    Object.assign(r, { z: 5000, x: 1.4, speed: 30, weapon });
    const swing: Input = { ...IDLE, attack: weapon ? "weapon" : "punch", steer: -0.05 };
    for (let i = 0; i < 40; i++) { const before = p.speed; Object.assign(r, { z: p.z, x: p.x + 1.4 }); step(s, { player: IDLE, [r.id]: swing }); if (s.events.some((e) => e.type === "hit" && e.other === "player")) return before - p.speed; }
    return 0;
  };
  expect(lost(null)).toBeGreaterThan(2);
  expect(lost("lathi")).toBeGreaterThan(lost(null) + 1);
});

/** Player on foot with a rider bearing down on them. */
function onFoot(s: RaceState) {
  const [p, r] = s.riders;
  crash(s, p);
  run(s, 90, { player: IDLE, [r.id]: IDLE });
  Object.assign(p, { x: 0, stamina: 60 });
  Object.assign(p.fallen!, { z: p.z + 60, x: 0, speed: 0 });
  Object.assign(r, { z: p.z - 25, x: 0, speed: 30 });
}
test("a rider can run you down on foot: you are knocked flying, and twice finishes you", () => {
  const s = scene(), [p, r] = s.riders;
  onFoot(s);
  const seen = run(s, 60, { player: IDLE, [r.id]: gas });
  expect(seen.filter((e) => e.type === "trample")).toEqual([{ type: "trample", rider: r.id, other: "player" }]);
  expect(p.mode).toBe("crashed");
  expect(p.stamina).toBeLessThan(60);
  run(s, 90, { player: IDLE, [r.id]: IDLE });
  Object.assign(r, { z: p.z - 25, x: p.x, speed: 30 });
  run(s, 60, { player: IDLE, [r.id]: gas });
  expect(p.mode).toBe("wrecked");
  expect(p.stamina).toBe(0);
  expect(s.phase).toBe("over");
});
test("nobody is finished by the first rider over them, however tired they were", () => {
  const s = scene(), [p] = s.riders;
  p.stamina = 0;
  crash(s, p);
  expect(p.stamina).toBeGreaterThanOrEqual(60);
});
test("you can sidestep a rider while on foot", () => {
  const s = scene(), [p, r] = s.riders;
  onFoot(s);
  const seen = run(s, 60, { player: { ...gas, steer: 1 }, [r.id]: gas });
  expect(p.x).toBeGreaterThan(1);
  expect(seen.some((e) => e.type === "trample")).toBe(false);
});
test("a rider you have hurt aims for you on foot; a peaceful one steers round", () => {
  const runDown = (rival: number, grudge: number) => {
    let n = 0;
    for (const x of [-3, -1, 0, 1, 3]) {
      const s = scene(rival), [p, r] = s.riders;
      onFoot(s);
      Object.assign(r, { z: p.z - 50, x, grudges: grudge ? { player: grudge } : {} });
      if (run(s, 150).some((e) => e.type === "trample")) n++;
    }
    return n;
  };
  expect(runDown(HOSTILE, 2)).toBeGreaterThanOrEqual(3);
  expect(runDown(CALM, 0)).toBe(0);
});

const pass = (x: number, speed: number, over: Partial<Vehicle> = {}) => {
  const s = scene(), p = s.riders[0];
  s.vehicles = [{ id: 7, kind: "bus", z: 5040, x, speed, w: 2.5, l: 9.5, ...over }];
  return run(s, 120, { player: gas }, () => { p.x = 0; }).filter((e) => e.type === "nearmiss");
};
test("squeezing past a vehicle at speed is a near miss, once", () => {
  expect(pass(2.1, -13)).toEqual([{ type: "nearmiss", rider: "player", other: "vehicle-7" }]);
});
test("a wide berth, a crawl past, or an actual crash is no near miss", () => {
  expect(pass(4.5, -13)).toEqual([]);
  expect(pass(2.1, 26)).toEqual([]);
  expect(pass(0.5, -13)).toEqual([]);
});
test("a cheer says who it is about", () => {
  const s = scene(), [p, r] = s.riders;
  Object.assign(r, { z: 5005, speed: 30 });
  crash(s, p, r.id);
  expect(run(s, 40, { player: IDLE, [r.id]: gas }).filter((e) => e.type === "cheer")).toEqual([{ type: "cheer", rider: r.id, other: "player" }]);
});
test("holding a dodge key never keeps you from reaching the bike", () => {
  for (const steer of [-1, 1]) {
    const s = scene(), p = s.riders[0];
    onFoot(s);
    s.riders[1].z = 9000;
    s.riders[1].speed = 0;
    run(s, 1200, { player: { ...gas, steer }, [s.riders[1].id]: IDLE });
    expect(p.mode).toBe("riding");
  }
});
