import { expect, test } from "vitest";
import { roll, STEP, treads, TYRES } from "./tyre";
import { RIVALS } from "../data/rivals";

test("the tread climbs the back of the tyre as it turns, and thins toward the edges", () => {
  const a = treads(0.1, 0.35), b = treads(0.2, 0.35);
  for (const t of a) { const u = b.find((q) => q.k === t.k); if (u) expect(u.y).toBeGreaterThan(t.y); }
  const mid = a.reduce((m, t) => (Math.abs(t.y - 0.35) < Math.abs(m.y - 0.35) ? t : m)), end = a.reduce((m, t) => (Math.abs(t.y - 0.35) > Math.abs(m.y - 0.35) ? t : m));
  expect(mid.h).toBeGreaterThan(end.h * 1.5);
  expect(a.some((t) => t.stripe) || treads(0.1 + STEP * 2, 0.35).some((t) => t.stripe)).toBe(true);
});
test("it turns faster with speed, stops with the bike, and never so fast that it seems to run backwards", () => {
  expect(roll(0)).toBe(0);
  expect(roll(20)).toBeGreaterThan(roll(5) * 1.3);
  expect(roll(60) / 60).toBeLessThan(STEP / 2); // at 60 frames a second
});
test("every rider and officer has tyres", () => {
  for (const look of ["player", "police", ...RIVALS.map((r) => r.look)]) expect(TYRES[look], look).toBeDefined();
});
