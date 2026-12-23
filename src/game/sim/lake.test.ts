import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { flatMap } from "./testkit";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";

function atShore(rival = false) {
  const map = flatMap();
  map.segments.forEach((s) => { s.lake = 11; });
  const s = createRace({ map, seed: 1, playerBike: BIKES.commuter, rivals: 1 });
  s.phase = "racing";
  s.vehicles = [];
  Object.assign(s.riders[0], { z: 500, x: 0, speed: 12 });
  Object.assign(s.riders[1], { z: 700, x: 0, speed: 12 });
  s.riders[rival ? 1 : 0].x = -10.5;
  return s;
}

test("riding into the lake wrecks the bike and ends the race", () => {
  const s = atShore();
  let splashes = 0;
  for (let i = 0; i < 60; i++) { step(s, { player: { ...IDLE, throttle: true, steer: -1 } }); splashes += s.events.filter((e) => e.type === "splash" && e.rider === "player").length; }
  expect(splashes).toBe(1);
  expect(s.riders[0].mode).toBe("wrecked");
  expect(s.phase).toBe("over");
});
test("a rider sliding after a crash can still go in", () => {
  const s = atShore();
  Object.assign(s.riders[0], { mode: "crashed", modeTicks: 0, vx: -6 });
  for (let i = 0; i < 40; i++) step(s, { player: IDLE });
  expect(s.riders[0].mode).toBe("wrecked");
});
test("rivals can be kicked in too, and the race goes on", () => {
  const s = atShore(true);
  s.riders[1].vx = -6;
  for (let i = 0; i < 40; i++) step(s, { player: IDLE, "rival-0": IDLE });
  expect(s.riders[1].mode).toBe("wrecked");
  expect(s.phase).toBe("racing");
});
test("the shoulder before the water is safe", () => {
  const s = atShore();
  s.riders[0].x = -9;
  for (let i = 0; i < 60; i++) step(s, { player: IDLE });
  expect(s.riders[0].mode).toBe("riding");
});
test("Pokhara has long lakeside stretches, always with room to recover, and real climbs", () => {
  const wet = POKHARA.segments.filter((s) => s.lake! < 18);
  expect(wet.length * 5).toBeGreaterThan(2500);
  expect(Math.min(...POKHARA.segments.map((s) => s.lake!))).toBeGreaterThanOrEqual(9);
  const ys = POKHARA.segments.map((s) => s.y);
  expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(30);
});
