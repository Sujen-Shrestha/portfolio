import { expect, test } from "vitest";
import type { RaceState } from "../sim/types";
import { createEffects, nearness, NEAR } from "./effects";
import type { Pen } from "./pen";

/** Radii of the round particles painted in one frame. */
function painted(fx: ReturnType<typeof createEffects>) {
  const radii: number[] = [];
  const pen = new Proxy({}, { get: (_, k) => (k === "arc" ? (_x: number, _y: number, r: number) => radii.push(r) : () => {}), set: () => true }) as unknown as Pen;
  fx.draw(pen, 1000, 1000, 0.01, 0, 0);
  return radii;
}
const near = (gap: number) => nearness("rival-0", gap, gap + 4.7, 4.7);

test("only riders close to the player count as near, and the player always does", () => {
  expect(near(0)).toBe(1);
  expect(near(10)).toBeLessThan(0.5);
  expect(near(NEAR - 1)).toBeGreaterThan(0);
  expect(near(NEAR + 1)).toBe(0);
  expect(near(-3)).toBe(1);
  expect(nearness("player", 0, 40, 4.7)).toBe(1);
});

test("spray and crash dust shrink with distance and stop for riders far off", () => {
  const at = (gap: number, go: (fx: ReturnType<typeof createEffects>, k: number) => void) => { const fx = createEffects(false); go(fx, near(gap)); return painted(fx); };
  const spray = (fx: ReturnType<typeof createEffects>, k: number) => fx.spray(0.5, 0.5, k);
  const crash = (fx: ReturnType<typeof createEffects>, k: number) => fx.notice({ events: [{ type: "crash", rider: "rival-0" }] } as unknown as RaceState, () => ({ x: 0.5, y: 0.5, k }));
  for (const go of [spray, crash]) {
    expect(at(0, go).length).toBeGreaterThan(0);
    expect(Math.max(...at(12, go))).toBeLessThan(Math.max(...at(0, go)) * 0.5);
    expect(at(100, go)).toEqual([]);
  }
});
