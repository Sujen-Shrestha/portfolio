import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { LEVELS } from "../data/difficulty";
import { MAPS } from "../data/maps";
import { createRace, step } from "./race";
import { scripted } from "./testkit";

// The six races must play exactly as they always have. If this changes on purpose, record it again with -u.
for (const map of MAPS) for (const level of LEVELS) test(`${map.id} on ${level} plays as it always has`, () => {
  const s = createRace({ map, seed: 11, playerBike: BIKES.commuter, level });
  while (s.tick < 3600 && s.phase !== "over") step(s, { player: scripted(s) });
  expect([s.tick, s.rng, s.heat, ...s.riders.map((r) => [r.id, r.mode, r.z.toFixed(6), r.x.toFixed(6), r.frame].join(" "))]).toMatchSnapshot();
}, 60_000);
