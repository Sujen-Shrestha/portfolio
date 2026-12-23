import { expect, test } from "vitest";
import { OUTRO, pullBack } from "./outro";

test("the camera drifts back slowly after the finish, starting and ending gently", () => {
  const at = Array.from({ length: OUTRO + 1 }, (_, i) => pullBack(i));
  expect(at[0]).toBe(0);
  expect(at[OUTRO]).toBeCloseTo(1);
  expect(OUTRO / 60).toBeGreaterThanOrEqual(2);
  expect(OUTRO / 60).toBeLessThanOrEqual(3.5);
  at.slice(1).forEach((k, i) => { expect(k).toBeGreaterThanOrEqual(at[i]); expect(k - at[i]).toBeLessThan(0.02); });
  expect(at[1]).toBeLessThan(0.002);
});
