import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { createRace, makeRider } from "../sim/race";
import { flatMap } from "../sim/testkit";
import { inMirror } from "./mirror";

const scene = (behind: number, across: number) => {
  const s = createRace({ map: { ...flatMap(), half: 7 }, seed: 1, playerBike: BIKES.commuter, rivals: 0 });
  Object.assign(s.riders[0], { z: 1000, x: -1 });
  s.riders = [s.riders[0], makeRider("rival-0", "rival", BIKES.commuter, 1000 - behind, -1 + across)];
  s.vehicles = [];
  return s;
};
const seen = (s: ReturnType<typeof scene>, side: -1 | 1) => inMirror(s, side).filter((q) => Math.abs(q.at) < 1);

test("each mirror shows who is behind on its own side, and nobody who is ahead", () => {
  expect(seen(scene(8, -2.5), -1).map((q) => q.name)).toEqual(["chiya/front"]);
  expect(seen(scene(8, -2.5), 1)).toEqual([]);
  expect(seen(scene(8, 2.5), 1)).toHaveLength(1);
  expect(seen(scene(8, 2.5), -1)).toEqual([]);
  for (const side of [-1, 1] as const) expect(seen(scene(-8, side * 2), side)).toEqual([]);
});
test("someone right behind shows in both, and grows as they close in", () => {
  for (const side of [-1, 1] as const) {
    expect(seen(scene(20, 0), side)).toHaveLength(1);
    expect(seen(scene(8, 0), side)[0].scale).toBeGreaterThan(seen(scene(30, 0), side)[0].scale * 2);
  }
});
test("traffic shows the end that faces you: noses of those following, tails of those gone by", () => {
  const s = scene(-50, 0), v = { id: 1, kind: "bus" as const, z: 975, x: -2, speed: 13, w: 2.5, l: 9.5 };
  s.vehicles = [v, { ...v, id: 2, x: 4, speed: -13 }];
  expect(seen(s, -1).map((q) => q.name)).toContain("bus-front");
  expect(seen(s, 1).map((q) => q.name)).toContain("bus-back");
});
