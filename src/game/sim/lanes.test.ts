import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { MAPS } from "../data/maps";
import { createRace, IDLE, step } from "./race";
import { drive } from "./rivals";
import { flatMap } from "./testkit";
import type { RaceState, Vehicle } from "./types";

function road(half: number, vehicles: Partial<Vehicle>[], seed = 1): RaceState {
  const s = createRace({ map: { ...flatMap(), half }, seed, playerBike: BIKES.commuter });
  s.phase = "racing";
  s.riders = [s.riders[0]];
  Object.assign(s.riders[0], { z: 15000, x: 0, speed: 0 });
  s.vehicles = vehicles.map((v, i) => ({ id: i + 1, kind: "taxi", z: 2000, x: -half * 0.25, speed: 13, w: 1.7, l: 3.8, ...v }));
  return s;
}
const run = (s: RaceState, n: number, each: () => void) => { for (let i = 0; i < n; i++) { step(s, { player: IDLE }); each(); } };

test("on a highway vehicles move between the two lanes on their own side, smoothly, indicating first", () => {
  for (const speed of [13, -13]) {
    const home = speed > 0 ? -1 : 1, s = road(7, [{ x: home * 7 * 0.25, speed }]), v = s.vehicles[0];
    let was = v.x, blinked = 0, least = 99, changes = 0, moving = false;
    const seen = new Set<string>();
    run(s, 60 * 60, () => {
      const d = Math.abs(v.x - was);
      expect(d).toBeLessThan(0.05);
      expect(v.x * home).toBeGreaterThan(1);
      if (d > 0 && !moving) { changes++; least = Math.min(least, blinked); }
      moving = d > 0;
      blinked = v.aim !== undefined ? blinked + 1 : 0;
      if (!moving) seen.add(Math.abs(v.x).toFixed(1));
      was = v.x;
    });
    expect(changes).toBeGreaterThanOrEqual(3);
    expect(least).toBeGreaterThanOrEqual(40);
    expect([...seen].sort()).toEqual(["1.8", "5.0"]);
  }
});
test("on a narrow street they pull out to the middle to overtake, then tuck back in", () => {
  const s = road(4.6, [{ x: -4.6 * 0.54 }]), v = s.vehicles[0];
  let out = 0, back = 0, fastest = 0;
  run(s, 60 * 60, () => { if (v.x > -0.1) out++; if (out && v.x < -2.4) back++; expect(v.x).toBeLessThan(0.2); fastest = Math.max(fastest, v.speed); });
  expect(out).toBeGreaterThan(60);
  expect(back).toBeGreaterThan(60);
  expect(fastest).toBeGreaterThan(15);
  if (v.x < -2.4) expect(v.speed).toBeCloseTo(13);
});
test("nobody swerves into a rider alongside, or into another vehicle", () => {
  for (const x of [-7 * 0.72, -7 * 0.45]) {
    const s = road(7, [{}]), v = s.vehicles[0], p = s.riders[0];
    run(s, 60 * 40, () => { Object.assign(p, { z: v.z, x, speed: 13 }); expect(v.x - p.x).toBeGreaterThan(v.w / 2 + 0.35); });
  }
  const t = road(7, [{}, { x: -7 * 0.72, z: 2001 }]);
  run(t, 60 * 40, () => expect(Math.abs(t.vehicles[0].x - t.vehicles[1].x)).toBeGreaterThan(1.7));
});
test("every map has traffic changing lanes", () => {
  for (const map of MAPS) {
    const s = createRace({ map, seed: 3, playerBike: BIKES.commuter }), from = new Map(s.vehicles.map((v) => [v.id, v.x]));
    s.phase = "racing";
    const moved = new Set<number>();
    run(s, 60 * 25, () => { for (const v of s.vehicles) if (v.speed && Math.abs(v.x - from.get(v.id)!) > 1.5) moved.add(v.id); });
    expect(moved.size, map.id).toBeGreaterThan(4);
  }
});
test("rivals read the indicator and leave the lane a vehicle is moving into", () => {
  const steer = (aim?: number) => { const s = road(7, [{ z: 5030, x: -5, aim }]), r = s.riders[0]; Object.assign(r, { z: 5000, x: -1.75, speed: 30 }); return drive(s, r, 33, null).steer; };
  expect(Math.abs(steer(-1.75))).toBeGreaterThan(Math.abs(steer()) + 0.3);
});
