import { expect, test } from "vitest";
import { createRace, step } from "../sim/race";
import { scripted } from "../sim/testkit";
import { BIKES } from "./bikes";
import { ROUTE } from "./legs";
import { wildMap } from "./wild";

test.each(ROUTE)("a competent rider gets through random roads in %s", (place) => {
  const lost: string[] = [];
  for (let seed = 1; seed <= 4; seed++) {
    const map = wildMap(place, 1 + ROUTE.indexOf(place), seed), s = createRace({ map, seed, playerBike: BIKES.commuter, level: "easy" }), p = s.riders[0];
    while (s.phase !== "over" && s.tick < 300 * 60) step(s, { player: scripted(s) });
    if (p.mode !== "finished") lost.push(`seed ${seed}: ${p.mode} at ${Math.round(p.z)} of ${map.length}, frame ${p.frame}`);
  }
  expect(lost.length, lost.join("; ")).toBeLessThanOrEqual(1);
}, 120_000);
