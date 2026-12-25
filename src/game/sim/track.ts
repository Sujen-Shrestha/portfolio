import { halfOf, SEG, type MapDef, type Segment, type Surface } from "./types";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function sample(map: MapDef, z: number) {
  const segs = map.segments;
  const f = Math.max(0, Math.min(segs.length - 3, z / SEG));
  const i = Math.floor(f), t = f - i;
  const a = segs[i], b = segs[i + 1];
  // A segment's slope belongs to its middle, so blend from the nearest middles.
  const rise = (k: number) => (segs[Math.max(0, k) + 1].y - segs[Math.max(0, k)].y) / SEG;
  return {
    curve: lerp(a.curve, b.curve, t),
    y: lerp(a.y, b.y, t),
    slope: t < 0.5 ? lerp(rise(i - 1), rise(i), t + 0.5) : lerp(rise(i), rise(i + 1), t - 0.5),
    surface: a.surface,
  };
}

export type Road = { x: number; half: number; surface: Surface; rough: number; tilt: number; stretch: number };
/** The bad side of a half-mended road. */
const BROKEN = { surface: "gravel" as const, rough: 0.8 };
/** The road under someone at x: where a fork divides it, the arm on their side. */
export function roadAt(map: MapDef, z: number, x: number): Road {
  const segs = map.segments, f = Math.max(0, Math.min(segs.length - 2, z / SEG)), i = Math.floor(f), t = f - i, a = segs[i], b = segs[i + 1], base = halfOf(map);
  if (a.ways) {
    const k = x < 0 ? 0 : 1, p = a.ways[k], q = b.ways?.[k] ?? p;
    return { x: lerp(p.x, q.x, t), half: lerp(p.half, q.half, t), surface: p.surface, rough: p.rough ?? 0, tilt: 0, stretch: p.stretch ?? 1 };
  }
  const broken = !!a.bad && (x - (a.mid ?? 0)) * a.bad > 0;
  return { x: lerp(a.mid ?? 0, b.mid ?? a.mid ?? 0, t), half: lerp(a.half ?? base, b.half ?? base, t), surface: broken ? BROKEN.surface : a.surface, rough: broken ? BROKEN.rough : a.rough ?? 0, tilt: lerp(a.tilt ?? 0, b.tilt ?? 0, t), stretch: 1 };
}
/** How far to either side someone may stand or a bike may lie, so much beyond the tar. The island of a fork is land like any other. */
export function verges(map: MapDef, z: number, x: number, left: number, right = left): [number, number] {
  const road = roadAt(map, z, x);
  if (!map.segments[Math.floor(z / SEG)]?.ways) return [road.x - road.half - left, road.x + road.half + right];
  const l = roadAt(map, z, -1), r = roadAt(map, z, 1);
  return [l.x - l.half - left, r.x + r.half + right];
}
/** Whether someone is past the edge of the world: in the lake, down the cliff, or off a bridge. */
export function overEdge(map: MapDef, z: number, x: number): boolean {
  const s = map.segments[Math.floor(z / SEG)];
  if (!s) return false;
  return x < -(s.lake ?? 999) || (!!s.deck && x > (s.mid ?? 0) + (s.half ?? halfOf(map)) + 2.6);
}
/** Metres to the drop for someone riding along the edge of the road on that side; null if there is none within a good kick. */
export function brink(map: MapDef, z: number, x: number, side: number): number | null {
  const s = map.segments[Math.floor(z / SEG)], road = roadAt(map, z, x);
  if (!s || (s.trench ?? 0) > 1 || (x - road.x) * side < road.half - 2.5) return null;
  const edge = side < 0 ? -(s.lake ?? 999) : s.deck && !s.ways ? (s.mid ?? 0) + (s.half ?? halfOf(map)) + 2.6 : 999;
  return (edge - road.x) * side - road.half <= 9 ? Math.max(0, (edge - x) * side) : null;
}
/** Metres over which a road opens out before a fork, and over which the arms part. */
export const OPENS = 120, PARTS = 200;
/** The fork at or near z, counting so many metres before it. */
export const forkNear = (map: MapDef, z: number, before = OPENS) => map.forks?.find((f) => z > f.from - before && z < f.to + OPENS);

/** One stretch of road: bend and climb both ease in and out. */
export type Section = { len: number; curve?: number; climb?: number; surface?: Segment["surface"] };

export function buildSegments(sections: Section[]): Segment[] {
  const out: Segment[] = [];
  let base = 0;
  for (const s of sections) {
    const n = Math.round(s.len / SEG);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const ease = Math.min(1, t * 4, (1 - t) * 4);
      out.push({
        curve: (s.curve ?? 0) * ease * ease * (3 - 2 * ease),
        y: base + (s.climb ?? 0) * (0.5 - 0.5 * Math.cos(Math.PI * t)),
        surface: s.surface ?? "tar",
        props: [],
      });
    }
    base += s.climb ?? 0;
  }
  return out;
}
