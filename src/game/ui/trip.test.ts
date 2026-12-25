import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { loadSave, settleTrip, type Save } from "../save";
import { createRace } from "../sim/race";
import { nextLeg, startTrip, type Trip } from "../sim/trip";
import { TEXT } from "../text";
import { readHud } from "./readHud";
import { readTrip } from "./Results";

const LATIN = /[A-Za-z0-9]/, blank = (): Save => ({ ...loadSave({ getItem: () => null } as unknown as Storage).save, language: "en" });
const at = (z: number): Trip => { const t = startTrip(4, BIKES.commuter); t.race.phase = "racing"; t.race.tick = 5000; Object.assign(t.race.riders[0], { z, speed: 20 }); return t; };

test("on a trip the dashboard tells how far you have come, where you are, and how far to the next place", () => {
  const t = at(1510), d = readHud(t.race, "en", t).trip!;
  expect(d).toEqual({ total: "1.5 km", place: "Mustang", next: "Pokhara", left: `${((t.race.map.length - 1510) / 1000).toFixed(1)} km` });
  const ne = readHud(t.race, "ne", t).trip!;
  for (const v of Object.values(ne)) expect(v).not.toMatch(LATIN);
});
test("a race shows what it always did", () => {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });
  expect(readHud(s, "en").trip).toBeNull();
  expect(readHud(s, "en")).toEqual({ ...readHud(s, "en", undefined), trip: null });
});
test("a long trip still reads well in both languages", () => {
  const t = at(1010); t.leg = 40; t.before = 411_600;
  expect(readHud(t.race, "en", t).trip!.total).toBe("412.5 km"); // the metres before the line do not count
  expect(readHud(t.race, "ne", t).trip!.total).toBe("४१२.५ किमि");
});
test("arriving somewhere new says so for a moment, without a second countdown", () => {
  const n = nextLeg(at(3000)), d = () => readHud(n.race, "en", n);
  expect(d().count).toBeNull();
  expect(d().site?.name).toBe("Welcome to Pokhara");
  expect(readHud(n.race, "ne", n).site?.name).toBe("पोखरामा स्वागत छ");
  n.race.tick += 400;
  expect(d().site?.name).not.toBe("Welcome to Pokhara");
});
test("the end of a trip tells its length, the places reached, what they paid, and whether it was the longest", () => {
  const end = (z: number, reached: number, mode: "wrecked" | "busted", before: Save) => { const t = at(z); t.reached = reached; t.race.riders[0].mode = mode; t.race.riders[0].frame = 0; const after = settleTrip(before, t); return { r: readTrip(t, before, after), after }; };
  const a = end(2010, 2, "wrecked", blank());
  expect(a.r).toMatchObject({ outcome: "wrecked", change: 0, trip: { m: 2000, places: 2, prize: 1000, best: true, longest: 2000 } });
  const b = end(1010, 0, "wrecked", a.after);
  expect(b.r.trip).toEqual({ m: 1000, places: 0, prize: 0, best: false, longest: 2000 });
  expect(end(3010, 1, "busted", a.after).r).toMatchObject({ outcome: "busted", change: -1000, trip: { prize: 500, best: true } });
  expect(end(510, 0, "busted", blank()).r.change).toBe(0); // nothing to pay it with
});
test("every new word is there in both languages", () => {
  for (const k of ["endless", "endlessWhat", "levels", "levelsWhat", "longest", "placesReached", "rideAgain", "modes", "noTrip"] as const) { expect(TEXT.en[k], k).toBeTruthy(); expect(TEXT.ne[k], k).toBeTruthy(); }
});
