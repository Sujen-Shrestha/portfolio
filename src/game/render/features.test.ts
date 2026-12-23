import { expect, test } from "vitest";
import { bridge, forkRoad } from "../data/course";
import { flatMap } from "../sim/testkit";
import type { MapDef } from "../sim/types";
import { signText } from "./signs";
import { edges, groundAt, section, waterLevel } from "./terrain";
import { wirePoints } from "./wires";

const name = { ne: "क", en: "a" };
test("the land starts where the road ends, however wide it is, and the island in a fork is level", () => {
  const m: MapDef = { ...flatMap(), half: 7 };
  forkRoad(m.segments, 7, [{ from: 1000, to: 2000, left: { half: 3.8, name }, right: { half: 7, name } }]);
  const [l, r] = edges(m, 300);
  expect(l).toBeCloseTo(-15.8 - 3.8); expect(r).toBeCloseTo(19 + 7);
  expect(section(m, 300).left[0][0]).toBeLessThan(l);
  expect(section(m, 300).right[0][0]).toBeGreaterThan(r);
  expect(groundAt(m, 300, 0)).toBeCloseTo(m.segments[300].y);
  expect(groundAt(m, 300, r)).toBeCloseTo(m.segments[300].y);
});
test("beyond a bridge there is only water, on both sides", () => {
  const m: MapDef = { ...flatMap(), half: 5, drop: 8 };
  bridge(m.segments, 5, 1000, 1200);
  for (const x of [-9, 9, 40]) expect(groundAt(m, 220, x)).toBeCloseTo(waterLevel(m), 1);
  expect(groundAt(m, 220, 4)).toBeCloseTo(m.segments[220].y);
  expect(groundAt(m, 260, 9)).toBeGreaterThan(waterLevel(m) + 5);
});
test("a tilted road is higher on one side, for whatever stands on it too", () => {
  const m = flatMap();
  m.segments[50].tilt = 1;
  expect(groundAt(m, 50, 4)).toBeGreaterThan(groundAt(m, 50, -4) + 0.3);
});
test("wires hang from the arms of one pole to the same arms of the next, sagging between", () => {
  const w = wirePoints({ x: 100, y: 50, k: 10 }, { x: 300, y: 90, k: 30 });
  for (const [a, mid, b] of w) {
    expect(Math.abs(a[0] - 100)).toBeLessThanOrEqual(10); expect(Math.abs(b[0] - 300)).toBeLessThanOrEqual(30);
    expect((a[0] - 100) / 10).toBeCloseTo((b[0] - 300) / 30);
    expect((50 - a[1]) / 10).toBeCloseTo((90 - b[1]) / 30);
    expect(mid[1]).toBeGreaterThan((a[1] + b[1]) / 2);
  }
});
test("warning signs say what is ahead, in the player's language", () => {
  const m = flatMap();
  expect(signText("sign", 1, 100, m, "en", "bridge")[0].text).toBe("BRIDGE");
  expect(signText("sign", 1, 100, m, "ne", "slide")[0].text).toBe("पहिरो");
  expect(signText("sign", 1, 100, m, "en")[0].text).toBe("SLOW!");
  m.forks = [{ from: 1000, to: 2000, left: { half: 4, surface: "gravel", name: { ne: "जङ्गल", en: "Forest" } }, right: { half: 7, stretch: 1.2, name: { ne: "राजमार्ग", en: "Highway" } } }];
  expect(signText("splitboard", 1, 800, m, "en").map((s) => s.text)).toEqual(["Forest", "Highway"]);
  expect(signText("splitboard", 1, 800, m, "ne").map((s) => s.text)).toEqual(["जङ्गल", "राजमार्ग"]);
});

test("police barricades carry the police's name, one language at a time", () => {
  expect(signText("barrier", 0, 0, flatMap(), "ne")[0].text).toBe("प्रहरी");
  expect(signText("barrier", 0, 0, flatMap(), "en")[0].text).toBe("POLICE");
});
