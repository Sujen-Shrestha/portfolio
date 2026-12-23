import { halfOf, type MapDef } from "../sim/types";

/** [distance from road centre, absolute height] */
export type Point = [number, number];
export type Section = { right: Point[]; left: Point[] };

/** Where the verge ends and the land begins to shape itself. */
const edgeOf = (map: MapDef) => halfOf(map) + 1.6;
const STEPS = 8; // rice terraces on the hillside

const wave = (i: number, k: number) => Math.sin(i * 0.043 + k * 0.7) * 0.5 + Math.sin(i * 0.017 + k * 0.31 + 2) * 0.38 + Math.sin(i * 0.091 + k * 1.9) * 0.12;
const cache = new WeakMap<MapDef, { water: number; sections: Section[] }>();

function build(map: MapDef) {
  const EDGE = edgeOf(map);
  const water = Math.min(...map.segments.map((s) => s.y)) - 1.6 - (map.drop ?? 0), hills = map.hills ?? 1;
  const sections = map.segments.map((s, i): Section => {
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
      h += (0.7 + k * 1.05) * (1.15 + wave(i, k * 0.4) * 0.8) * rise * hills;
      const x2 = x + 1 + k * 0.5;
      right.push([x2, s.y + h + lift(x2)]);
    }
    right.push([190, s.y + h * 1.25]);

    // Left: down to the lake, or over a wooded spur where the road turns inland.
    const shore = s.lake ?? 60, inland = Math.min(1, Math.max(0, (shore - 14) / 45));
    const spur = inland * Math.min(1, hills) * (7 + wave(i, 5) * 5), drop = Math.max(0, s.y - water);
    const left: Point[] = [[-EDGE, s.y], [-shore * 0.55 - EDGE * 0.45, s.y + spur * 0.6 - Math.min(0.4, drop * 0.04)], [-shore * 0.8 - EDGE * 0.2, s.y + spur - drop * 0.12 * (1 - inland)], [-shore, water + (s.y - water) * 0.55 * (1 - inland) + inland * spur], [-shore - 2 - drop * 0.35, water]];
    return { right, left };
  });
  return { water, sections };
}
const get = (map: MapDef) => { let c = cache.get(map); if (!c) cache.set(map, (c = build(map))); return c; };

export const waterLevel = (map: MapDef) => get(map).water;
export const section = (map: MapDef, i: number) => get(map).sections[Math.max(0, Math.min(map.segments.length - 1, i))];

/** Height of the land at any distance from the road, for standing things on it. */
export function groundAt(map: MapDef, i: number, x: number): number {
  if (Math.abs(x) <= edgeOf(map)) return map.segments[i].y;
  const pts = x > 0 ? section(map, i).right : section(map, i).left;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k];
    if (Math.abs(x) <= Math.abs(x1)) return y0 + ((y1 - y0) * (Math.abs(x) - Math.abs(x0))) / Math.max(0.01, Math.abs(x1) - Math.abs(x0));
  }
  return pts[pts.length - 1][1];
}
