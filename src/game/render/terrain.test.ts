import { expect, test } from "vitest";
import { POKHARA } from "../data/pokhara";
import { groundAt, section, waterLevel } from "./terrain";

test("the hillside climbs well above the road, in terraces", () => {
  const tops = POKHARA.segments.slice(0, 1040).flatMap((s, i) => (s.rise === 1 ? [Math.max(...section(POKHARA, i).right.map((p) => p[1])) - s.y] : []));
  expect(Math.min(...tops)).toBeGreaterThan(8);
  expect(Math.max(...tops)).toBeGreaterThan(30);
});
test("the hills change shape along the road without cliffs between slices", () => {
  for (let i = 1; i < 1040; i++) {
    const a = section(POKHARA, i - 1).right, b = section(POKHARA, i).right;
    a.forEach((p, k) => expect(Math.abs(p[1] - b[k][1])).toBeLessThan(7));
  }
});
test("the lake lies flat, below every part of the road", () => {
  const w = waterLevel(POKHARA);
  expect(w).toBeLessThan(Math.min(...POKHARA.segments.map((s) => s.y)));
  expect(groundAt(POKHARA, 150, -200)).toBeCloseTo(w);
});
test("the road itself is level across", () => {
  for (const x of [-6, 0, 6]) expect(groundAt(POKHARA, 80, x)).toBeCloseTo(POKHARA.segments[80].y);
});
test("each landmark stands on a rise in the land, not on a flat clearing", () => {
  for (const [id, x] of [["stupa", 36], ["temple", 28], ["sarangkot", 21], ["museum", 35]] as const) {
    const i = POKHARA.sites!.find((s) => s.id === id)!.z / 5;
    expect(groundAt(POKHARA, i, x) - POKHARA.segments[i].y, id).toBeGreaterThan(1.5);
  }
});
test("wooded hills carry on behind the landmarks", () => {
  for (const s of POKHARA.sites!) { const i = s.z / 5; expect(groundAt(POKHARA, i, 75) - POKHARA.segments[i].y, s.id).toBeGreaterThan(5); }
});
