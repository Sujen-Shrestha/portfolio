import { SEG, type MapDef, type Segment } from "./types";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function sample(map: MapDef, z: number) {
  const segs = map.segments;
  const f = Math.max(0, Math.min(segs.length - 3, z / SEG));
  const i = Math.floor(f), t = f - i;
  const a = segs[i], b = segs[i + 1], c = segs[i + 2];
  return {
    curve: lerp(a.curve, b.curve, t),
    y: lerp(a.y, b.y, t),
    slope: lerp((b.y - a.y) / SEG, (c.y - b.y) / SEG, t),
    surface: a.surface,
  };
}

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
