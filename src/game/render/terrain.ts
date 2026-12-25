import { halfOf, type MapDef } from "../sim/types";

/** [distance from road centre, absolute height] */
export type Point = [number, number];
export type Section = { right: Point[]; left: Point[] };

/** The outer edges of the road at a segment, round both arms of a fork. */
export function edges(map: MapDef, i: number): [number, number] {
  const s = map.segments[i], h = s.half ?? halfOf(map), m = s.mid ?? 0;
  return s.ways ? [s.ways[0].x - s.ways[0].half, s.ways[1].x + s.ways[1].half] : [m - h, m + h];
}
const VERGE = 1.6; // metres of level ground beside the road before the land begins to shape itself
/** Metres of rise for each metre across a fully tilted road. */
export const CAMBER = 0.07;
const STEPS = 8; // rice terraces on the hillside

const wave = (i: number, k: number) => Math.sin(i * 0.043 + k * 0.7) * 0.5 + Math.sin(i * 0.017 + k * 0.31 + 2) * 0.38 + Math.sin(i * 0.091 + k * 1.9) * 0.12;
const cache = new WeakMap<MapDef, { water: number; sections: Section[] }>();

function build(map: MapDef) {
  const water = Math.min(...map.segments.map((s) => s.y + (s.trench ?? 0))) - 1.6 - (map.drop ?? 0), hills = map.hills ?? 1;
  // Hills sink toward a river, so that a bridge leaves from a low bank and not out of a cut hillside.
  const VALLEY = 16, decks = map.segments.flatMap((s, i) => (s.deck ? [i] : [])), bank = map.segments.map(() => 1);
  for (const d of decks) for (let k = -VALLEY; k <= VALLEY; k++) if (bank[d + k] !== undefined) { const t = Math.abs(k) / VALLEY; bank[d + k] = Math.min(bank[d + k], 0.1 + 0.9 * t * t * (3 - 2 * t)); }
  const sections = map.segments.map((g, i): Section => {
    const s = g.trench ? { ...g, y: g.y + g.trench } : g; // the land goes on above a sunken road
    const [l, r] = edges(map, i), EDGE = r + VERGE, WEST = VERGE - l;
    if (s.deck) { // nothing out there but the river
      const down = (side: number, from: number, n: number, far: number): Point[] => Array.from({ length: n }, (_, k) => [side * (from - 0.8 + (k ? 0.2 : 0) + (k > 1 ? ((far - from) * (k - 1)) / (n - 2) : 0)), k ? water : s.y]);
      return { right: down(1, EDGE, STEPS * 2 + 2, 190), left: down(-1, WEST, 5, WEST + 4) };
    }
    // Right: each terrace is a flat tread, then a short steep riser.
    const right: Point[] = [[EDGE, s.y]];
    let h = 0;
    for (let k = 0; k < STEPS; k++) {
      const x = EDGE + 4.4 + k * 4.2 + k * k * 1.9 + wave(i, k) * 1.5;
      const lift = (at: number) => (s.knoll ? s.knoll.h * Math.exp(-(((at - s.knoll.x) / (s.knoll.w * 1.45)) ** 4)) : 0);
      right.push([x, s.y + h + 0.15 + lift(x)]);
      // Level near a landmark, but the hills carry on behind it.
      const flat = s.rise ?? 1, back = s.knoll ? Math.min(1, Math.max(0, (x - s.knoll.x - s.knoll.w * 0.35) / 16)) * s.knoll.near : 0;
      const rise = flat + (1 - flat) * back;
      h += (0.7 + k * 1.05) * (1.15 + wave(i, k * 0.4) * 0.8) * rise * hills * bank[i];
      const x2 = x + 1 + k * 0.5;
      right.push([x2, s.y + h + lift(x2)]);
    }
    right.push([190, s.y + h * 1.25]);

    // Left: down to the lake, or over a wooded spur where the road turns inland.
    const shore = Math.max(s.lake ?? 60, WEST + 0.5), inland = Math.min(1, Math.max(0, (shore - 14) / 45));
    const spur = bank[i] * inland * Math.min(1, hills) * (7 + wave(i, 5) * 5), drop = Math.max(0, s.y - water);
    const left: Point[] = [[-WEST, s.y], [-shore * 0.55 - WEST * 0.45, s.y + spur * 0.6 - Math.min(0.4, drop * 0.04)], [-shore * 0.8 - WEST * 0.2, s.y + spur - drop * 0.12 * (1 - inland)], [-shore, water + (s.y - water) * 0.55 * (1 - inland) + inland * spur], [-shore - 2 - drop * 0.35, water]];
    return { right, left };
  });
  return { water, sections };
}
const get = (map: MapDef) => { let c = cache.get(map); if (!c) cache.set(map, (c = build(map))); return c; };

export const waterLevel = (map: MapDef) => get(map).water;
export const section = (map: MapDef, i: number) => get(map).sections[Math.max(0, Math.min(map.segments.length - 1, i))];

/** Height of the land at any distance from the road, for standing things on it. */
export function groundAt(map: MapDef, i: number, x: number): number {
  const s = map.segments[i], h = s.half ?? halfOf(map), m = s.mid ?? 0, l = s.ways ? s.ways[0].x - s.ways[0].half : m - h, r = s.ways ? s.ways[1].x + s.ways[1].half : m + h;
  if (x >= l - (s.deck ? 0.8 : VERGE) && x <= r + (s.deck ? 0.8 : VERGE)) return s.y + (s.tilt && !s.ways ? s.tilt * CAMBER * Math.max(l, Math.min(r, x)) : 0);
  const pts = x > 0 ? section(map, i).right : section(map, i).left;
  for (let k = 1; k < pts.length; k++) {
    const x0 = pts[k - 1][0], y0 = pts[k - 1][1], x1 = pts[k][0], y1 = pts[k][1];
    if (Math.abs(x) <= Math.abs(x1)) return y0 + ((y1 - y0) * (Math.abs(x) - Math.abs(x0))) / Math.max(0.01, Math.abs(x1) - Math.abs(x0));
  }
  return pts[pts.length - 1][1];
}
