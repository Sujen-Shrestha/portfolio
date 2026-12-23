import { TEXT } from "../text";
import { expect, test } from "vitest";
import { ART } from "../load";
import { endingArt } from "./Results";

test("winning, finishing mid-pack and trailing in each have their own painting", () => {
  expect([1, 2, 3, 4, 5, 6, 7, 8].map((place) => endingArt("finished", place))).toEqual([ART.first, ...Array(4).fill(ART.middle), ...Array(3).fill(ART.last)]);
  expect(new Set([ART.first, ART.middle, ART.last]).size).toBe(3);
  expect(ART.first).toBeTruthy();
});
test("being caught or wrecked keeps its own painting whatever the place", () => {
  expect(endingArt("busted", 1)).toBe(ART.busted);
  expect(endingArt("wrecked", 8)).toBe(ART.wreck);
});

test("going over the edge shows the place it happened, in its own words", () => {
  expect(endingArt("drowned", 8, "sindhuli")).toContain("place-sindhuli");
  expect(endingArt("drowned", 8, "pokhara")).toContain("place-pokhara");
  for (const l of ["en", "ne"] as const) expect(new Set(Object.values(TEXT[l].drowned)).size).toBe(4);
});
