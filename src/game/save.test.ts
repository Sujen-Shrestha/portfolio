import { expect, test, vi } from "vitest";
import { bestKey, fineText, loadSave, NEWS, settle, topRuns, writeSave, type Save } from "./save";
import { createRace } from "./sim/race";
import { BIKES } from "./data/bikes";
import { POKHARA } from "./data/pokhara";
import { COUNTDOWN } from "./sim/types";

const KEY = "sadak-raja:save";
const memory = (init?: string) => {
  const m = new Map<string, string>(init === undefined ? [] : [[KEY, init]]);
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage;
};
const blocked = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } } as unknown as Storage;
const fresh: Save = { version: 1, money: 0, best: {}, runs: {}, trips: [], sound: { voice: true, effects: true, music: true }, level: "normal", language: "en", map: "pokhara", news: NEWS };

function result(place: number, seconds = 150) {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });
  const t = COUNTDOWN + seconds * 60;
  Object.assign(s.riders[0], { mode: "finished", finishTick: t });
  for (let i = 1; i < place; i++) Object.assign(s.riders[i], { mode: "finished", finishTick: t - i });
  return s;
}

test("the top three win Rs 5000, 3000 and 1500, and nobody else wins", () => {
  expect([1, 2, 3, 4].map((p) => settle(fresh, result(p)).money)).toEqual([5000, 3000, 1500, 0]);
});
test("a bust costs Rs 1000 but never more than you have", () => {
  const s = result(1);
  Object.assign(s.riders[0], { mode: "busted", finishTick: null });
  expect(settle({ ...fresh, money: 2500 }, s).money).toBe(1500);
  expect(settle({ ...fresh, money: 400 }, s).money).toBe(0);
});
test("best time improves only when faster, and only on a finish", () => {
  const one = settle(fresh, result(5, 150));
  expect(one.best["pokhara-tour"]).toBe(150);
  expect(settle(one, result(5, 160)).best["pokhara-tour"]).toBe(150);
  expect(settle(one, result(5, 140)).best["pokhara-tour"]).toBe(140);
  const s = result(5, 100);
  Object.assign(s.riders[0], { mode: "wrecked", finishTick: null });
  expect(settle(one, s).best["pokhara-tour"]).toBe(150);
});
test("a save survives a round trip", () => {
  const st = memory();
  expect(writeSave({ ...fresh, money: 900, level: "easy", language: "ne", map: "mustang", sound: { voice: false, effects: true, music: false } }, st)).toBe(true);
  expect(loadSave(st)).toEqual({ save: { ...fresh, money: 900, level: "easy", language: "ne", map: "mustang", sound: { voice: false, effects: true, music: false } }, persistent: true });
});
test("blocked storage still gives a playable save", () => {
  expect(loadSave(blocked)).toEqual({ save: fresh, persistent: false });
  expect(writeSave(fresh, blocked)).toBe(false);
});
test("damaged saves reset instead of crashing", () => {
  for (const bad of ["{oops", "null", "[]", '"hi"', '{"version":1,"money":"lots","best":7,"sound":3,"level":"silly","language":"fr"}', '{"version":1,"money":-5,"best":{"pokhara":"x"}}']) {
    expect(loadSave(memory(bad)), bad).toEqual({ save: { ...fresh, news: expect.any(Number) }, persistent: true });
  }
});
test("a save from a newer version is left untouched", () => {
  const st = memory('{"version":2,"money":77}');
  expect(loadSave(st)).toEqual({ save: fresh, persistent: false });
  expect(writeSave({ ...fresh, money: 5 }, st)).toBe(false);
  expect(st.getItem(KEY)).toBe('{"version":2,"money":77}');
});

test("the fine reads sensibly, even with an empty purse", () => {
  expect(fineText(-1000)).toBe("Fine paid: Rs 1,000");
  expect(fineText(-400)).toBe("Fine paid: Rs 400");
  expect(fineText(0)).toBe("Nothing in your purse to fine. Lucky you.");
});

test("a save that was muted before sounds were split stays silent", () => {
  expect(loadSave(memory('{"version":1,"money":5,"best":{},"muted":true}')).save.sound).toEqual({ voice: false, effects: false, music: false });
});
test("each difficulty keeps its own best time", () => {
  const s = result(1, 120);
  s.level = "easy";
  const after = settle({ ...fresh, best: { "pokhara-tour": 150 } }, s);
  expect(after.best["pokhara-tour"]).toBe(150);
  expect(after.best[bestKey(s.map, "easy")]).toBe(120);
});
test("without a choice yet, the game follows the browser's language", () => {
  for (const [browser, want] of [["ne-NP", "ne"], ["en-US", "en"], ["fr", "en"]]) {
    vi.stubGlobal("navigator", { language: browser });
    expect(loadSave(memory('{"version":1,"money":5,"best":{}}')).save.language, browser).toBe(want);
    expect(loadSave(memory('{"version":1,"money":5,"best":{},"language":"ne"}')).save.language).toBe("ne");
  }
  vi.unstubAllGlobals();
});

test("the three fastest finishes on each road are kept with their places, and survive a reload", () => {
  const st = memory(), key = bestKey(POKHARA, "normal");
  let save = fresh;
  for (const [place, t] of [[4, 200], [1, 150], [2, 180], [8, 240]]) save = settle(save, result(place, t));
  expect(topRuns(save, key)).toEqual([{ s: 150, p: 1 }, { s: 180, p: 2 }, { s: 200, p: 4 }]);
  writeSave(save, st);
  expect(topRuns(loadSave(st).save, key)).toEqual(topRuns(save, key));
});
test("a best time from before places were kept is still listed, and nonsense is dropped", () => {
  const { save } = loadSave(memory('{"version":1,"money":5,"best":{"a":90},"runs":{"a":[{"s":100,"p":3},{"s":"x"},null,{"s":95,"p":99}],"b":7}}'));
  expect(topRuns(save, "a")).toEqual([{ s: 90, p: null }, { s: 95, p: null }, { s: 100, p: 3 }]);
  expect(topRuns(save, "b")).toEqual([]);
});
