import { expect, test } from "vitest";
import { IDLE, ride, seeds } from "./testkit";

test("at least 5 of 7 rivals finish without the player's help", () => {
  for (const seed of seeds(20)) {
    const s = ride(seed, () => IDLE, 260, (r) => r.riders.filter((o) => o.kind === "rival" && o.finishTick !== null).length >= 5);
    expect(s.riders.filter((r) => r.kind === "rival" && r.finishTick !== null).length, `seed ${seed}`).toBeGreaterThanOrEqual(5);
  }
}, 60_000);
