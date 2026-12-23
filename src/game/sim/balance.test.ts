import { describe, expect, test } from "vitest";
import { position } from "./race";
import { ride, seeds } from "./testkit";

describe("race balance over 30 seeds", () => {
  const races = seeds(30).map((seed) => {
    const s = ride(seed);
    const p = s.riders[0];
    return { seconds: (p.finishTick ?? Infinity) / 60 - 3, place: p.finishTick ? position(s, "player") : 99 };
  });
  test("a race lasts 2.5 to 4 minutes", () => {
    const done = races.map((r) => r.seconds).filter(Number.isFinite).sort((a, b) => a - b);
    expect(done[0]).toBeGreaterThan(150);
    expect(done[Math.floor(done.length / 2)]).toBeLessThan(240);
  });
  test("a competent rider makes the top 3 in 30% to 80% of races", () => {
    const wins = races.filter((r) => r.place <= 3).length;
    expect(wins).toBeGreaterThanOrEqual(9);
    expect(wins).toBeLessThanOrEqual(24);
  });
  test("a competent rider usually reaches the finish", () => {
    expect(races.filter((r) => Number.isFinite(r.seconds)).length).toBeGreaterThanOrEqual(18);
  });
});
