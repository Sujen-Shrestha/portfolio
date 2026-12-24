import { expect, test } from "vitest";
import { RULES } from "./data/difficulty";
import { POKHARA } from "./data/pokhara";
import { BIKES } from "./data/bikes";
import { createRace } from "./sim/race";
import { readHud } from "./ui/readHud";
import { signText } from "./render/signs";
import { fineText, rupees } from "./save";
import { digits, metres, TEXT } from "./text";
import old from "./assets/atlas.json";
import crew from "./assets/crew.json";
import gang from "./assets/gang-sheet.json";

/** Every sheet that is loaded whatever the map. */
const atlas = { ...old, ...crew, ...gang };

/** Every string inside a value, with the names of keyboard keys left out. */
const strings = (v: unknown): string[] => (typeof v === "string" ? [v.replace(/\[.*?\]/g, "")] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const LATIN = /[A-Za-z0-9]/, NEPALI = /[\u0900-\u097f]/;

test("Nepali text is only Nepali and English text only English", () => {
  for (const s of strings(TEXT.ne)) expect(s).not.toMatch(LATIN);
  for (const s of strings(TEXT.en)) expect(s).not.toMatch(NEPALI);
  for (const r of Object.values(RULES)) { expect(r.name.ne).not.toMatch(LATIN); expect(r.name.en).not.toMatch(NEPALI); }
});
test("both languages have the same entries", () => {
  const shape = (v: unknown): unknown => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v);
  expect(shape(TEXT.ne)).toEqual(shape(TEXT.en));
});
test("numbers, distances and money are written in Nepali digits", () => {
  expect(digits("ne", 1240)).toBe("१२४०");
  expect(digits("en", 1240)).toBe("1240");
  expect(metres(1240, "ne")).toBe("१.२ किमि");
  expect(rupees(5000, "ne")).toBe("रु ५,०००");
  expect(fineText(-1000, "ne")).not.toMatch(LATIN);
});
test("what the race shows is in one language at a time", () => {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter }), p = s.riders[0];
  Object.assign(s, { phase: "racing", tick: 5000 });
  const seen = (l: "ne" | "en") => { const { count, weapon, warn, ahead, behind, foe, site, next } = readHud(s, l); return [count, weapon, warn, ahead?.name, behind?.name, foe?.name, site, next?.name].filter((x): x is string => typeof x === "string"); };
  for (const z of [12, 340, 1000, 3300]) for (const weapon of [null, "lathi", "chain", "umbrella"] as const) for (const block of [null, { z: z + 50, gapX: 2 }]) {
    Object.assign(p, { z, weapon });
    s.roadblock = block;
    for (const t of seen("ne")) expect(t).not.toMatch(LATIN);
    for (const t of seen("en")) expect(t).not.toMatch(NEPALI);
  }
});
test("the next famous place and how far it is are always shown", () => {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });
  const at = (z: number) => { s.riders[0].z = z; return readHud(s).next; };
  expect(at(100)).toEqual({ name: "Lakeside", gap: 240 });
  expect(at(2000)).toEqual({ name: "Davis Falls", gap: 220 });
  expect(at(6800)).toBeNull();
});

test("every painted sign has words, in the chosen language only", () => {
  for (const [name, f] of Object.entries(atlas as unknown as Record<string, unknown[]>)) {
    const panels = f[7] as unknown[] | undefined;
    if (!panels) continue;
    for (const l of ["ne", "en"] as const) {
      const words = signText(name, 3, 340, POKHARA, l);
      expect(words.length, name).toBe(panels.length);
      for (const w of words) expect(w.text, name).toMatch(l === "ne" ? NEPALI : LATIN);
      for (const w of words) expect(w.text, name).not.toMatch(l === "ne" ? LATIN : NEPALI);
    }
  }
});
test("signs name many places, not just Lakeside", () => {
  const buses = new Set(Array.from({ length: 40 }, (_, id) => signText("micro-front", id, 340, POKHARA, "en")[0].text));
  expect(buses.size).toBeGreaterThanOrEqual(8);
  const cafes = (z: number) => new Set(Array.from({ length: 30 }, (_, i) => signText("cafe", i, z, POKHARA, "en")[0].text));
  expect(cafes(340).size).toBeGreaterThanOrEqual(4);
  expect([...cafes(340)].some((n) => cafes(5200).has(n))).toBe(false); // each part of town has its own
});
