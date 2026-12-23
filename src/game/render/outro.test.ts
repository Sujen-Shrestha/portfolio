import { expect, test } from "vitest";
import { cameraBack, OUTRO, pullBack } from "./outro";

test("the camera drifts back slowly after the finish, starting and ending gently", () => {
  const at = Array.from({ length: OUTRO + 1 }, (_, i) => pullBack(i));
  expect(at[0]).toBe(0);
  expect(at[OUTRO]).toBeCloseTo(1);
  expect(OUTRO / 60).toBeGreaterThanOrEqual(2);
  expect(OUTRO / 60).toBeLessThanOrEqual(3.5);
  at.slice(1).forEach((k, i) => { expect(k).toBeGreaterThanOrEqual(at[i]); expect(k - at[i]).toBeLessThan(0.02); });
  expect(at[1]).toBeLessThan(0.002);
});

test("the camera also pulls back from an arrest and a wreck, but never mid-race", () => {
  for (const mode of ["finished", "busted", "wrecked"] as const) {
    expect(cameraBack({ mode, modeTicks: 0 }, 1)).toBe(0);
    expect(cameraBack({ mode, modeTicks: OUTRO / 2 }, 1)).toBeGreaterThan(0.3);
    expect(cameraBack({ mode, modeTicks: OUTRO + 5 }, 1)).toBeCloseTo(1);
  }
  for (const mode of ["riding", "crashed"] as const) expect(cameraBack({ mode, modeTicks: OUTRO }, 1)).toBe(0);
});
