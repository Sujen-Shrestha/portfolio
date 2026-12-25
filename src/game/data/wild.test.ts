import { existsSync, readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import old from "../assets/atlas.json";
import crew from "../assets/crew.json";
import gang from "../assets/gang-sheet.json";
import { roadAt } from "../sim/track";
import { SEG, type MapDef } from "../sim/types";
import { ROUTE } from "./legs";
import { mapById } from "./maps";
import { RECIPES } from "./recipes";
import { wildMap } from "./wild";

const LEGS = [1, 6, 13], SEEDS = Array.from({ length: 25 }, (_, i) => i + 1);
const all = (place: string) => LEGS.flatMap((leg) => SEEDS.map((seed) => [`leg ${leg} seed ${seed}`, wildMap(place, leg, seed)] as const));
const drawn = (id: string) => { const f = new URL(`../assets/sets/${id}.json`, import.meta.url); return new Set([...Object.keys({ ...old, ...crew, ...gang }), ...(existsSync(f) ? Object.keys(JSON.parse(readFileSync(f, "utf8"))) : [])]); };
/** Where the big things are: each fork, slide and bridge, from and to. */
function big(m: MapDef): [number, number][] {
  const out: [number, number][] = [...(m.forks ?? []).map((f): [number, number] => [f.from, f.to]), ...(m.slides ?? []).map((z): [number, number] => [z, z])];
  m.segments.forEach((s, i) => { if (s.deck && !m.segments[i - 1].deck) { let k = i; while (m.segments[k + 1].deck) k++; out.push([i * SEG, k * SEG]); } });
  return out.sort((a, b) => a[0] - b[0]);
}

describe.each(ROUTE)("wild %s", (place) => {
  const maps = all(place), home = mapById(place);
  test("the same trip has the same road, and another trip another", () => {
    expect(wildMap(place, 3, 7)).toEqual(wildMap(place, 3, 7));
    const bends = (seed: number) => wildMap(place, 3, seed).segments.map((s) => s.curve);
    expect(bends(1)).not.toEqual(bends(2));
  });
  test("it is the right length, whole, and never bends too hard or climbs too steeply", () => {
    for (const [at, m] of maps) {
      expect(m.id).toBe(place); expect(m.course).toBe("wild"); expect(m.theme).toBe(home.theme);
      expect(m.length % 5, at).toBe(0); expect(m.length, at).toBeGreaterThanOrEqual(5000); expect(m.length, at).toBeLessThanOrEqual(7000);
      expect(m.segments.length * SEG, at).toBeGreaterThanOrEqual(m.length + 1700);
      let steep = 0, bad = 0;
      m.segments.forEach((s, i) => { if (![s.curve, s.y, s.half ?? 1, s.mid ?? 0].every(Number.isFinite) || Math.abs(s.curve) > RECIPES[place].bend + 1e-9 || Math.abs(s.y) > 90) bad++; if (i) steep = Math.max(steep, Math.abs(s.y - m.segments[i - 1].y) / SEG); });
      expect(bad, at).toBe(0); expect(steep, at).toBeLessThan(0.35);
    }
  });
  test("only the lake, the gorge and the cliff are deadly, all the way along", () => {
    for (const [at, m] of maps) {
      expect(m.edge, at).toBe(home.edge);
      const segs = m.segments.slice(0, m.length / SEG);
      if (m.edge) { expect(segs.every((s) => s.lake !== undefined), at).toBe(true); expect(segs.filter((s) => s.lake! < 20).length / segs.length, at).toBeGreaterThan(0.5); }
      else segs.forEach((s, i) => { if (!s.deck) expect(s.lake ?? 99, `${at} ${i * 5}`).toBeGreaterThan(-(roadAt(m, i * SEG, -1).x - roadAt(m, i * SEG, -1).half) + 11); });
    }
  });
  test("everything beside it has been drawn, and nothing stands on the road or on a bridge", () => {
    const have = drawn(place), wrong = new Set<string>();
    for (const [at, m] of maps) m.segments.forEach((s, i) => { for (const p of s.props) {
      if (!have.has(p.kind)) wrong.add(`${p.kind} is not drawn`);
      if (s.deck) wrong.add(`${p.kind} on a bridge, ${at} ${i * 5}`);
      if (["parkgate", "dhoka"].includes(p.kind)) continue;
      const r = roadAt(m, i * SEG, p.x);
      if (Math.abs(p.x - r.x) - r.half <= 1) wrong.add(`${p.kind} on the road, ${at} ${i * 5}`);
    } });
    expect([...wrong]).toEqual([]);
  });
  test("forks, landslides and bridges keep their distance", () => {
    for (const [at, m] of maps) {
      const b = big(m);
      b.forEach(([from, to], i) => { expect(from, at).toBeGreaterThanOrEqual(150); expect(to, at).toBeLessThanOrEqual(m.length - 300); if (i) expect(from - b[i - 1][1], at).toBeGreaterThanOrEqual(200); });
    }
  });
  test("its own famous places appear, in another order each time", () => {
    const orders = new Set<string>(), known = new Set(home.sites!.map((s) => s.id));
    for (const [at, m] of maps) {
      expect(m.sites!.length, at).toBeGreaterThanOrEqual(3);
      expect(m.sites!.every((s) => known.has(s.id) && s.z % 5 === 0 && s.z < m.length), at).toBe(true);
      expect(new Set(m.sites!.map((s) => s.id)).size).toBe(m.sites!.length);
      expect(m.sites!.map((s) => s.z)).toEqual(m.sites!.map((s) => s.z).sort((a, b) => a - b));
      expect(m.areas![m.areas!.length - 1].to).toBe(Infinity);
      orders.add(m.sites!.map((s) => s.id).join());
    }
    expect(orders.size).toBeGreaterThan(5);
  });
  test("there are more hazards on later legs", () => {
    const holes = (leg: number) => SEEDS.reduce((n, seed) => { const m = wildMap(place, leg, seed); return n + m.segments.filter((s) => s.holes).length / m.length; }, 0);
    const bends = (leg: number) => SEEDS.reduce((n, seed) => { const m = wildMap(place, leg, seed); return n + m.segments.reduce((q, s) => q + Math.abs(s.curve), 0) / m.length; }, 0);
    expect(holes(13)).toBeGreaterThan(holes(1) * 1.4);
    expect(bends(13)).toBeGreaterThan(bends(1) * 1.3);
  });
  test("there are enough posts for the officers, none on a bridge or a fork", () => {
    for (const [at, m] of maps) { expect(m.patrols!.length, at).toBeGreaterThanOrEqual(5); for (const z of m.patrols!) { const s = m.segments[z / 5]; expect(!!s.deck || !!s.ways, at).toBe(false); expect(z).toBeLessThan(m.length); } }
  });
  test("no two officers wait on the same spot", () => {
    for (let seed = -100; seed < 100; seed++) { const { patrols } = wildMap(place, 4, seed), at = [...patrols!].sort((a, b) => a - b); at.forEach((z, i) => { if (i) expect(z - at[i - 1], `seed ${seed}`).toBeGreaterThanOrEqual(20); }); }
  });
  test("where few officers may chase at once, one more may each lap", () => {
    const at = (leg: number) => wildMap(place, leg, 1).pursuers;
    if (home.pursuers) expect([at(5), at(11), at(17)]).toEqual([home.pursuers + 1, home.pursuers + 2, home.pursuers + 3]); else expect(at(5)).toBeUndefined();
  });
  test("it is made in no time", () => {
    const t = performance.now();
    for (let i = 0; i < 20; i++) wildMap(place, 6, 100 + i);
    expect((performance.now() - t) / 20).toBeLessThan(60);
  });
});
