import { next } from "../sim/rng";
import type { Segment, Site } from "../sim/types";
import { buildSegments } from "../sim/track";
import type { Words } from "../text";

export const w = (ne: string, en: string): Words => ({ ne, en });
/** A landmark at a site: its sprite, how far right of the road (negative is left), and the low hill it stands on. */
export type Mark = { kind: string; x: number; hill?: number; wide?: number };
export type Marks = Record<string, Mark>;
const onLand = (sites: Site[], marks: Marks) => sites.filter((s) => marks[s.id]?.x > 0);

/** Sections written short: length, bend, climb. Gravel if the whole stretch is. */
export const road = (parts: [number, number?, number?][], surface?: Segment["surface"]) => buildSegments(parts.map(([len, curve, climb]) => ({ len, curve, climb, surface })));

/** Level the hillside around each landmark, and raise a low hill under it, cresting just in front so the slope hides its foot. */
export function shapeLand(segments: Segment[], sites: Site[], marks: Marks) {
  const stood = onLand(sites, marks);
  segments.forEach((s, i) => {
    const z = i * 5, far = Math.min(...stood.map((p) => Math.abs(z - p.z)));
    s.rise = Math.max(0.06, Math.min(1, (far - 45) / 130));
    for (const p of stood) {
      const m = marks[p.id], off = z - (p.z - 6);
      if (Math.abs(off) < 110) s.knoll = { x: m.x, w: m.wide ?? 10, h: (m.hill ?? 0) * Math.exp(-((off / 42) ** 2)), near: Math.min(1, (110 - Math.abs(off)) / 70) };
    }
  });
}
/** Keeps roadside clutter from hiding a landmark. */
export const inClearing = (sites: Site[], marks: Marks, z: number) => onLand(sites, marks).some((s) => z > s.z - 70 && z < s.z + 25);

/** Name boards, the landmarks themselves, and a grove around each. */
export function placeSites(segments: Segment[], sites: Site[], marks: Marks, grove: { tall: string; round: string; low: string }, board = 9.6) {
  const { tall, round, low } = grove;
  for (const p of sites) {
    segments[p.z / 5 - 16].props.push({ kind: "board", x: board });
    const m = marks[p.id];
    if (!m) continue;
    segments[p.z / 5].props.push({ kind: m.kind, x: m.x });
    if (m.x < 0) continue;
    for (const [dz, dx, kind] of [[4, -1.25, tall], [3, 1.2, round], [5, 1.6, tall], [6, -0.7, round], [7, 0.75, tall], [8, 1.9, tall], [-1, -1.15, low], [-2, 1.1, low], [-2, -0.55, low], [-3, 0.7, low], [-1, 1.45, round], [9, 0.2, tall], [11, 1.3, round], [12, -0.4, tall]] as const) {
      segments[p.z / 5 + dz].props.push({ kind, x: Math.max(11, m.x + dx * (m.wide ?? 10)) });
    }
  }
}

type Dress = {
  patrols: number[];
  seed: number; half: number;
  left: string[]; right: string[]; town: string[]; hill: string[];
  /** Stretches of town, by distance. */
  towns: [number, number][];
  /** One prop every so many segments: left, right, in town, up the hill. */
  every: [number, number, number, number];
  /** Extra room big buildings need beyond the verge. */
  set?: number;
  /** Towns line both sides of the road. */
  both?: boolean;
};
/** Dress the roadside from lists of what grows and stands there. */
export function dress(segments: Segment[], sites: Site[], marks: Marks, d: Dress) {
  const rng = { rng: d.seed }, pick = (l: string[]) => l[Math.floor(next(rng) * l.length)];
  const [el, er, et, eh] = d.every, edge = d.half + (d.set ?? 4.4);
  segments.forEach((s, i) => {
    if (i < 6) return;
    const z = i * 5, town = d.towns.some(([a, b]) => z > a && z < b), open = inClearing(sites, marks, z);
    const over = sites.some((q) => marks[q.id]?.x < 0 && z > q.z - 90 && z < q.z + 15); // keep a bridge in sight
    const room = Math.max(0.2, Math.min(7, (s.lake ?? 60) - d.half - 4));
    if (town && d.both) { if (i % et === 0) s.props.push({ kind: pick(d.town), x: -(edge + next(rng) * 2) }); }
    else if (i % el === 0 && !over) { const kind = pick(d.left); s.props.push({ kind, x: -(d.half + (kind === "guard" ? 2.4 : 2.8 + next(rng) * room)) }); }
    if (i % (town ? et : er) === 0 && !open) s.props.push({ kind: pick(town ? d.town : d.right), x: edge + next(rng) * (town ? 2 : 8) });
    if (i % eh === 0 && !open) s.props.push({ kind: pick(d.hill), x: edge + 13 + next(rng) * 42 });
    // Slow down: a sharp bend, or now and then a reminder.
    const bend = (k: number) => Math.abs(segments[k]?.curve ?? 0) > 0.015;
    if ((bend(i + 14) && !bend(i + 13)) || (i % 90 === 30 && !bend(i))) s.props.push({ kind: "sign", x: -(d.half + 1.8) });
    if (d.patrols.includes(z)) s.props.push({ kind: "checkpost", x: -(d.half + 3.6) });
  });
}
