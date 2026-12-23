import { expect, test } from "vitest";
import { createRace, step } from "./race";
import { brakeLit, signalLit } from "./riding";
import { sample } from "./track";
import { POKHARA } from "../data/pokhara";
import { BIKES } from "../data/bikes";
import type { Input, MapDef, RaceState, Segment } from "./types";

const idle: Input = { throttle: false, brake: false, steer: 0, attack: null };
const gas: Input = { ...idle, throttle: true };
const bike = BIKES.commuter;

const flat = (n: number, seg: Partial<Segment> = {}): Segment[] =>
  Array.from({ length: n }, () => ({ curve: 0, y: 0, surface: "tar" as const, props: [], ...seg }));
const mapOf = (segments: Segment[]): MapDef => ({ id: "t", course: "t", name: "t", nepali: "t", theme: "pokhara", rough: 1, about: { ne: "t", en: "t" }, segments, length: segments.length * 5 - 100 });

function start(map: MapDef): RaceState {
  const s = createRace({ map, seed: 1, playerBike: bike, rivals: 0 });
  for (let i = 0; i < 180; i++) step(s, { player: idle });
  return s;
}
const run = (s: RaceState, ticks: number, input: Input | ((s: RaceState) => Input), each?: () => void) => {
  for (let i = 0; i < ticks; i++) { step(s, { player: typeof input === "function" ? input(s) : input }); each?.(); }
};

test("nobody moves during the countdown", () => {
  const s = createRace({ map: mapOf(flat(200)), seed: 1, playerBike: bike, rivals: 0 });
  const z = s.riders[0].z;
  run(s, 179, gas);
  expect(s.phase).toBe("countdown");
  expect(s.riders[0].z).toBe(z);
});

test("full throttle reaches 90% of top speed within 9 s and never exceeds it", () => {
  const s = start(mapOf(flat(400)));
  let max = 0;
  run(s, 540, gas, () => { max = Math.max(max, s.riders[0].speed); });
  expect(s.riders[0].speed).toBeGreaterThan(38 * 0.9);
  expect(max).toBeLessThanOrEqual(38);
});

const sharpest = Math.max(...POKHARA.segments.map((g) => Math.abs(g.curve)));

test("the sharpest Pokhara bend throws a flat-out rider off the road", () => {
  const s = start(mapOf(flat(100, { curve: sharpest })));
  s.riders[0].speed = 38;
  run(s, 90, gas);
  expect(Math.abs(s.riders[0].x)).toBeGreaterThan(5);
});

test("braking and steering holds the sharpest Pokhara bend", () => {
  const s = start(mapOf(flat(100, { curve: sharpest })));
  s.riders[0].speed = 38;
  let widest = 0;
  run(s, 240, (st) => ({ ...idle, brake: st.riders[0].speed > 24, throttle: st.riders[0].speed < 22, steer: st.riders[0].x < 0 ? 1 : 0 }),
    () => { widest = Math.max(widest, Math.abs(s.riders[0].x)); });
  expect(widest).toBeLessThan(5);
});

test("a Pokhara crest at top speed launches the bike", () => {
  const s = start({ ...POKHARA, segments: POKHARA.segments.map((g) => ({ ...g, curve: 0, props: [] })) });
  s.vehicles = [];
  let jumps = 0;
  run(s, 60 * 150, gas, () => { s.vehicles = []; s.riders[0].x = 0; jumps += s.events.filter((e) => e.type === "jump").length; });
  expect(jumps).toBeGreaterThan(0);
});

test("off-road speed settles at 40% of top speed", () => {
  const s = start(mapOf(flat(400)));
  s.riders[0].x = 9;
  s.riders[0].speed = 38;
  run(s, 300, gas);
  expect(s.riders[0].speed).toBeLessThanOrEqual(15.2 + 1e-9);
  expect(s.riders[0].speed).toBeGreaterThan(12);
});

test("hitting a roadside prop crashes the rider, who remounts within 180 ticks", () => {
  const segs = flat(200);
  segs[20].props = [{ kind: "wall", x: 7 }];
  const s = start(mapOf(segs));
  const p = s.riders[0];
  p.x = 7; p.z = 60; p.speed = 20;
  let crashes = 0;
  while (p.mode === "riding" && s.tick < 2000) { step(s, { player: gas }); crashes += s.events.filter((e) => e.type === "crash").length; }
  expect(crashes).toBe(1);
  expect(p.frame).toBe(80);
  run(s, 180, idle);
  expect(p.mode).toBe("riding");
  expect(Math.abs(p.x)).toBeLessThanOrEqual(6.5); // beside the bike, never far off the road
});

test("the fifth crash wrecks the bike and ends the race", () => {
  const segs = flat(200).map((g, i) => (i % 10 === 0 && i > 5 ? { ...g, props: [{ kind: "wall", x: 7 }] } : g));
  const s = start(mapOf(segs));
  const p = s.riders[0];
  for (let i = 0; i < 6000 && p.mode !== "wrecked"; i++) {
    if (p.mode === "riding") p.x = 7;
    step(s, { player: gas });
  }
  expect(p.mode).toBe("wrecked");
  expect(p.frame).toBe(0);
  expect(s.phase).toBe("over");
});

test("riding close behind another rider raises top speed", () => {
  const s = createRace({ map: mapOf(flat(900)), seed: 1, playerBike: bike, rivals: 1 });
  const [p, r] = s.riders;
  s.phase = "racing";
  p.speed = 38;
  for (let i = 0; i < 240; i++) {
    r.z = p.z + 8; r.x = p.x; r.speed = 38; r.mode = "riding";
    step(s, { player: gas, "rival-0": gas });
  }
  expect(p.speed).toBeGreaterThan(39);
  expect(p.speed).toBeLessThanOrEqual(38 * 1.08);
});

test("crossing the line finishes the race", () => {
  const s = start(mapOf(flat(100)));
  s.riders[0].z = 395;
  s.riders[0].speed = 30;
  run(s, 60, gas);
  expect(s.riders[0].mode).toBe("finished");
  expect(s.phase).toBe("over");
});

test("the same seed and inputs replay identically", () => {
  const go = () => {
    const s = createRace({ map: POKHARA, seed: 42, playerBike: bike });
    run(s, 3600, (st) => ({ throttle: true, brake: st.tick % 400 > 360, steer: Math.sin(st.tick / 40) > 0 ? 1 : -1, attack: st.tick % 90 === 0 ? "kick" : null }));
    return s;
  };
  expect(go()).toEqual(go());
});

test("the road is continuous", () => {
  for (let z = 0; z < POKHARA.length; z += 1) {
    expect(Math.abs(sample(POKHARA, z + 1).y - sample(POKHARA, z).y)).toBeLessThan(0.35);
  }
  expect(POKHARA.length).toBe(7000);
});

test("the indicator on the side you turn to blinks, then cancels itself", () => {
  const s = start(mapOf(flat(400)));
  const p = s.riders[0], seen: boolean[] = [];
  p.speed = 25;
  expect(p.signal).toBe(0);
  run(s, 30, { ...gas, steer: 1 }, () => { p.x = 0; });
  expect(p.signal).toBe(1);
  run(s, 72, { ...gas, steer: 1 }, () => { p.x = 0; seen.push(signalLit(p)); });
  expect(seen).toContain(true);
  expect(seen).toContain(false);
  run(s, 40, { ...gas, steer: -1 }, () => { p.x = 0; });
  expect(p.signal).toBe(-1);
  run(s, 90, gas);
  expect(p.signal).toBe(0);
  expect(signalLit(p)).toBe(false);
});

test("the brake light comes on with the brake and goes out soon after it is let go", () => {
  const s = start(mapOf(flat(400))), p = s.riders[0];
  run(s, 120, gas);
  expect(brakeLit(p)).toBe(false);
  run(s, 1, { ...idle, brake: true });
  expect(brakeLit(p)).toBe(true);
  run(s, 30, { ...idle, brake: true });
  expect(brakeLit(p)).toBe(true);
  run(s, 20, gas);
  expect(brakeLit(p)).toBe(false);
});
test("coasting does not light the brake light, and neither does a bike lying on the road", () => {
  const s = start(mapOf(flat(400))), p = s.riders[0];
  run(s, 120, gas);
  run(s, 30, idle);
  expect(brakeLit(p)).toBe(false);
  run(s, 1, { ...idle, brake: true });
  p.mode = "crashed";
  expect(brakeLit(p)).toBe(false);
});
