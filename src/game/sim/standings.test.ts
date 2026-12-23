import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { createRace, IDLE, position, step } from "./race";
import { createForecast } from "./standings";
import { scripted } from "./testkit";

const finished = (seed: number) => {
  const s = createRace({ map: POKHARA, seed, playerBike: BIKES.commuter });
  while (s.phase !== "over" && s.tick < 260 * 60) step(s, { player: scripted(s) });
  return s;
};
const seed = Array.from({ length: 20 }, (_, i) => i + 1).find((n) => { const s = finished(n); return s.riders[0].mode === "finished" && position(s, "player") < 7; })!;

test("the standings give everyone's true time, worked out without disturbing the race", () => {
  const s = finished(seed), place = position(s, "player"), before = JSON.stringify({ ...s, map: 0 });
  const f = createForecast(s);
  f.advance(50);
  const table = f.finish();
  expect(JSON.stringify({ ...s, map: 0 })).toBe(before);
  expect(table).toHaveLength(8);
  expect(table[place - 1].id).toBe("player");
  const times = table.flatMap((r) => (r.seconds === null ? [] : [r.seconds]));
  expect(times).toEqual([...times].sort((a, b) => a - b));
  expect(times.length).toBeGreaterThanOrEqual(6);
  // The same as waiting at the line.
  for (let i = 0; i < 60 * 60; i++) step(s, { player: IDLE });
  for (const r of s.riders) if (r.kind === "rival" && r.finishTick !== null) expect(table.find((x) => x.id === r.id)!.seconds, r.id).toBeCloseTo((r.finishTick - 180) / 60);
});
test("a rider whose bike is finished has no time and comes last", () => {
  const s = finished(seed), late = s.riders.find((r) => r.kind === "rival" && r.finishTick === null)!;
  late.mode = "wrecked"; late.frame = 0; late.z = s.map.length - 1;
  const table = createForecast(s).finish();
  expect(table[table.length - 1]).toMatchObject({ id: late.id, seconds: null });
});
