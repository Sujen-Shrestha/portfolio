import { expect, test } from "vitest";
import { createSteering } from "./steer";

test("a held key eases the bars over instead of snapping them", () => {
  const steer = createSteering();
  const path = Array.from({ length: 20 }, () => steer.read(1));
  expect(path[0]).toBeGreaterThan(0);
  expect(path[0]).toBeLessThan(0.3);
  path.reduce((a, b) => { expect(b).toBeGreaterThanOrEqual(a); expect(b - a).toBeLessThan(0.2); return b; }, 0);
  expect(path[14]).toBe(1); // still at full lock within a quarter of a second
});
test("letting go straightens up, and switching sides answers at once", () => {
  const steer = createSteering();
  for (let i = 0; i < 20; i++) steer.read(1);
  expect(steer.read(0)).toBeLessThan(1);
  for (let i = 0; i < 15; i++) steer.read(0);
  expect(steer.read(0)).toBe(0);
  for (let i = 0; i < 20; i++) steer.read(1);
  expect(steer.read(-1)).toBeLessThan(0); // so a punch thrown now goes the right way
});
test("reset centres the bars", () => { const s = createSteering(); for (let i = 0; i < 9; i++) s.read(1); s.reset(); expect(s.read(0)).toBe(0); });
