import { existsSync, readFileSync, statSync } from "node:fs";
import { describe, expect, test } from "vitest";
import base from "../assets/atlas.json";
import { signText } from "../render/signs";
import { groundAt, waterLevel } from "../render/terrain";
import { THEMES } from "../render/themes";
import { createRace, IDLE, position, step } from "../sim/race";
import { gust } from "../sim/riding";
import { scripted } from "../sim/testkit";
import { sample } from "../sim/track";
import { SEG, type RaceState } from "../sim/types";
import { BIKES } from "./bikes";
import { MAPS, mapById } from "./maps";

const LATIN = /[A-Za-z0-9]/, NEPALI = /[\u0900-\u097f]/;
const asset = (p: string) => new URL(`../assets/${p}`, import.meta.url);
const set = (id: string): Record<string, unknown[]> => (existsSync(asset(`sets/${id}.json`)) ? JSON.parse(readFileSync(asset(`sets/${id}.json`), "utf8")) : {});

test("there are six maps, all different, and an unknown id falls back to Pokhara", () => {
  expect(MAPS.map((m) => m.id)).toEqual(["pokhara", "chitwan", "prithvi", "kathmandu", "mustang", "sindhuli"]);
  expect(new Set(MAPS.map((m) => m.course)).size).toBe(6);
  expect(new Set(MAPS.map((m) => m.length)).size).toBe(6);
  expect(mapById("nowhere").id).toBe("pokhara");
  expect(mapById("mustang").id).toBe("mustang");
});
test("maps are offered from the gentlest to the hardest", () => {
  const rough = MAPS.map((m) => m.rough);
  expect(rough).toEqual([...rough].sort((a, b) => a - b));
  expect(rough[0]).toBe(1);
  expect(rough[5]).toBe(5);
});

describe.each(MAPS.map((m) => [m.id, m] as const))("%s", (id, map) => {
  test("the road is long enough, smooth, and ridable at some speed all the way", () => {
    expect(map.segments.length * SEG).toBeGreaterThanOrEqual(map.length + 1000);
    for (let z = 0; z < map.length; z++) expect(Math.abs(sample(map, z + 1).y - sample(map, z).y)).toBeLessThan(0.35);
    expect(Math.max(...map.segments.map((s) => Math.abs(s.curve)))).toBeLessThan(0.024);
  });
  test("its famous places come in order and are named in both languages", () => {
    const sites = map.sites!;
    expect(sites.length).toBe(7);
    sites.forEach((s, i) => { expect(s.z % 5).toBe(0); expect(s.z).toBeGreaterThan(i ? sites[i - 1].z + 400 : 100); expect(s.z).toBeLessThan(map.length); expect(s.name).not.toMatch(NEPALI); expect(s.nepali).not.toMatch(LATIN); });
    for (const w of [map.about, ...map.routes!, ...map.areas!.flatMap((a) => a.names)]) { expect(w.ne).not.toMatch(LATIN); expect(w.en).not.toMatch(NEPALI); }
  });
  test("everything beside the road has been drawn, and nothing stands on the road", () => {
    const drawn = new Set([...Object.keys(base), ...Object.keys(set(id))]);
    for (const s of map.segments) for (const p of s.props) { expect(drawn.has(p.kind), p.kind).toBe(true); expect(Math.abs(p.x), p.kind).toBeGreaterThan(map.half! + 1); }
    for (const a of map.animals ?? []) expect(drawn.has(a), a).toBe(true);
    expect(THEMES[map.theme]).toBeTruthy();
    expect(existsSync(asset(`place-${id}.webp`))).toBe(true);
  });
  test("its own scenery stays a small download, with words on every sign", () => {
    if (id === "pokhara") return;
    expect(statSync(asset(`sets/${id}.webp`)).size).toBeLessThan(450 * 1024);
    for (const [name, f] of Object.entries(set(id))) for (const l of ["ne", "en"] as const) {
      const words = signText(name, 3, 340, map, l);
      expect(words.length, name).toBe((f[7] as unknown[] | undefined)?.length ?? 0);
      for (const w of words) { expect(w.text).toMatch(l === "ne" ? NEPALI : LATIN); expect(w.text).not.toMatch(l === "ne" ? LATIN : NEPALI); }
    }
  });
  test("a competent rider can finish it, in two to four and a half minutes", () => {
    const times: number[] = [];
    let good = 0;
    for (let seed = 1; seed <= 8; seed++) {
      const s = createRace({ map, seed, playerBike: BIKES.commuter });
      while (s.phase !== "over" && s.tick < 300 * 60) step(s, { player: scripted(s) });
      if (s.riders[0].finishTick) { times.push(s.riders[0].finishTick / 60 - 3); if (position(s, "player") <= 5) good++; }
    }
    expect(times.length).toBeGreaterThanOrEqual(4);
    expect(good).toBeGreaterThanOrEqual(1);
    expect(Math.min(...times)).toBeGreaterThan(120);
    expect(Math.max(...times)).toBeLessThan(270);
  });
});

const start = (id: string): RaceState => { const s = createRace({ map: mapById(id), seed: 1, playerBike: BIKES.commuter }); s.phase = "racing"; s.vehicles = []; s.riders = [s.riders[0]]; return s; };
test("Kathmandu's road is the narrowest and its traffic the thickest", () => {
  const thick = (id: string) => { const m = mapById(id); return createRace({ map: m, seed: 1, playerBike: BIKES.commuter }).vehicles.filter((v) => v.speed).length / m.length; };
  for (const m of MAPS) if (m.id !== "kathmandu") { expect(mapById("kathmandu").half!).toBeLessThan(m.half!); expect(thick("kathmandu")).toBeGreaterThan(thick(m.id) * 1.3); }
});
test("only the lake, the gorge and the cliffs can swallow you", () => {
  for (const m of MAPS) {
    const s = start(m.id), p = s.riders[0], i = m.segments.findIndex((g, k) => k > 60 && (g.lake ?? 99) < 16);
    Object.assign(p, { z: Math.max(300, i * 5 + 2), x: -17.5, speed: 6 });
    s.map = { ...m, segments: m.segments.map((g) => ({ ...g, props: [] })) };
    for (let k = 0; k < 20; k++) step(s, { player: IDLE });
    expect(p.mode, m.id).toBe(m.edge ? "wrecked" : "riding");
  }
  expect(MAPS.filter((m) => m.edge).map((m) => [m.id, m.edge])).toEqual([["pokhara", "lake"], ["prithvi", "river"], ["sindhuli", "cliff"]]);
});
test("what stands beside a drop is level with the road, not sunk down the bank", () => {
  for (const m of MAPS) m.segments.forEach((s, i) => { if ((s.lake ?? 60) < 20) for (const p of s.props) if (p.kind === "guard") expect(s.y - groundAt(m, i, p.x), `${m.id} ${i * 5}`).toBeLessThan(0.3); });
});
test("the gorge and the cliffs fall far below the road", () => {
  for (const id of ["prithvi", "sindhuli"]) { const m = mapById(id); for (const s of m.sites!) expect(m.segments[s.z / 5].y - waterLevel(m), s.id).toBeGreaterThan(12); }
  expect(groundAt(mapById("chitwan"), 300, 60) - mapById("chitwan").segments[300].y).toBeLessThan(3); // the Terai is flat
});
test("Mustang is gravel, and its wind pushes riders about, both ways, but gently enough to hold", () => {
  const m = mapById("mustang");
  expect(m.segments.filter((s) => s.surface === "gravel").length).toBeGreaterThan(m.segments.length * 0.7);
  const blows = Array.from({ length: 7200 }, (_, t) => gust(m, t));
  expect(Math.max(...blows)).toBeGreaterThan(1);
  expect(Math.min(...blows)).toBeLessThan(-1);
  expect(Math.max(...blows.map(Math.abs))).toBeLessThan(3.5);
  for (const o of MAPS) if (o.id !== "mustang") expect(gust(o, 500)).toBe(0);
});
test("Sindhuli has the tightest bends, with a warning before each hairpin", () => {
  const sharp = (id: string) => Math.max(...mapById(id).segments.map((s) => Math.abs(s.curve)));
  for (const m of MAPS) if (m.id !== "sindhuli") expect(sharp("sindhuli")).toBeGreaterThan(sharp(m.id) * 1.3);
  const segs = mapById("sindhuli").segments;
  let warned = 0;
  segs.forEach((s, i) => { if (Math.abs(s.curve) > 0.015 && Math.abs(segs[i - 1].curve) <= 0.015) { expect(segs.slice(Math.max(0, i - 24), i).some((q) => q.props.some((p) => p.kind === "sign")), `at ${i * 5}`).toBe(true); warned++; } });
  expect(warned).toBeGreaterThan(8);
});
