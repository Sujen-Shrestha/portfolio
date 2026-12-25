import { expect, test } from "vitest";
import { BIKES } from "./data/bikes";
import { startTrip, tripMetres, type Trip } from "./sim/trip";
import { FINE, LEG_PRIZE, loadSave, settleTrip, writeSave, type Save } from "./save";

const memory = (raw?: string): Storage => { const m = new Map<string, string>(raw ? [["sadak-raja:save", raw]] : []); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage; };
const save = (over: Partial<Save> = {}): Save => ({ ...loadSave(memory()).save, ...over });
/** A trip that ended so many metres on. */
const ended = (z: number, reached = 0, mode: "wrecked" | "busted" = "wrecked"): Trip => { const t = startTrip(1, BIKES.commuter); t.reached = reached; Object.assign(t.race.riders[0], { z: z + 10, mode }); return t; };

test("a save from before there were trips still loads, with none", () => {
  const { save: s, persistent } = loadSave(memory(JSON.stringify({ version: 1, money: 700, best: { "pokhara-tour": 150 }, runs: {}, level: "hard", language: "en", map: "mustang" })));
  expect(persistent).toBe(true);
  expect(s).toMatchObject({ money: 700, best: { "pokhara-tour": 150 }, level: "hard", map: "mustang", trips: [] });
});
test("what makes no sense in the list of trips is dropped, and the longest come first", () => {
  const read = (trips: unknown) => loadSave(memory(JSON.stringify({ version: 1, trips }))).save.trips;
  expect(read([{ m: 100, places: 0 }, null, 5, { m: "x", places: 1 }, { m: -4, places: 1 }, { m: 900, places: 2.5 }, { m: 700, places: 1 }, { m: 200, places: 0 }, { m: 300, places: 0 }])).toEqual([{ m: 700, places: 1 }, { m: 300, places: 0 }, { m: 200, places: 0 }]);
  expect(read("no")).toEqual([]);
});
test("the three longest trips are kept, and come back from storage", () => {
  let s = save();
  for (const z of [500, 2500, 1000, 1500]) s = settleTrip(s, ended(z));
  expect(s.trips.map((r) => r.m)).toEqual([2500, 1500, 1000]);
  const st = memory(); writeSave(s, st);
  expect(loadSave(st).save.trips).toEqual(s.trips);
});
test("each new place pays, an arrest costs the fine, and money never goes below nothing", () => {
  expect(LEG_PRIZE).toBe(500);
  expect(settleTrip(save({ money: 100 }), ended(900, 3)).money).toBe(1600);
  expect(settleTrip(save({ money: 100 }), ended(900, 3, "busted")).money).toBe(1600 - FINE);
  expect(settleTrip(save({ money: 100 }), ended(900, 1, "busted")).money).toBe(0);
  expect(settleTrip(save(), ended(900, 3)).trips[0]).toEqual({ m: Math.round(tripMetres(ended(900))), places: 3 });
});
test("race records are left alone", () => {
  const s = save({ best: { a: 5 }, runs: { a: [{ s: 5, p: 1 }] } }), n = settleTrip(s, ended(900, 2));
  expect(n.best).toBe(s.best); expect(n.runs).toBe(s.runs);
});
