import { next } from "../sim/rng";
import type { Fork, RailKind, Segment, Site, Way } from "../sim/types";
import { buildSegments, OPENS, PARTS } from "../sim/track";
import type { Words } from "../text";

export const w = (ne: string, en: string): Words => ({ ne, en });
/** A landmark at a site: its sprite, how far right of the road (negative is left), and the low hill it stands on. */
export type Mark = { kind: string; x: number; hill?: number; wide?: number };
export type Marks = Record<string, Mark>;
const onLand = (sites: Site[], marks: Marks) => sites.filter((s) => marks[s.id]?.x > 0);

/** Sections written short: length, bend, climb. Gravel if the whole stretch is. */
export const road = (parts: [number, number?, number?][], surface?: Segment["surface"]) => buildSegments(parts.map(([len, curve, climb]) => ({ len, curve, climb, surface })));

const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const each = (segments: Segment[], a: number, b: number, f: (s: Segment, z: number) => void) => { for (let i = Math.max(0, Math.ceil(a / 5)); i <= Math.min(segments.length - 1, b / 5); i++) f(segments[i], i * 5); };
/** Widen and narrow the road: half its width at each distance, eased between, and held after the last. */
export function vary(segments: Segment[], half: number, points: [number, number][]) {
  const marks: [number, number][] = [[Math.max(0, points[0][0] - 60), half], ...points];
  segments.forEach((s, i) => {
    const z = i * 5, k = marks.findIndex((p) => p[0] > z);
    if (k === 0) return;
    const [z0, h0] = marks[k < 0 ? marks.length - 1 : k - 1], [z1, h1] = marks[k] ?? [z0 + 1, h0];
    s.half = h0 + (h1 - h0) * ease((z - z0) / (z1 - z0));
  });
}
const PART = 12; // metres each arm of a fork swings out
/** Divide the road: it opens out, parts round an island, and comes back together. */
export function forkRoad(segments: Segment[], half: number, forks: Fork[]) {
  for (const f of forks) {
    const way = (side: -1 | 1, z: number): Way => { const w = side < 0 ? f.left : f.right; return { x: side * (w.half + PART * Math.min(ease((z - f.from) / PARTS), ease((f.to - z) / PARTS))), half: w.half, surface: w.surface ?? "tar", rough: w.rough, stretch: w.stretch, brick: w.brick }; };
    const base = segments[Math.max(0, Math.round((f.from - OPENS) / 5) - 1)].half ?? half;
    each(segments, f.from - OPENS, f.to + OPENS, (s, z) => {
      if (z >= f.from && z < f.to) { s.ways = [way(-1, z), way(1, z)]; }
      const k = ease(Math.min((z - f.from + OPENS) / OPENS, (f.to + OPENS - z) / OPENS)), h = base;
      const left = -h + (h - 2 * f.left.half) * k, right = h + (2 * f.right.half - h) * k;
      s.mid = (left + right) / 2; s.half = (right - left) / 2;
    });
  }
}
/** Stand a barrier along the left edge. */
export const rail = (segments: Segment[], a: number, b: number, kind: RailKind = "steel") => each(segments, a, b, (s) => { s.rail = kind; });
/** Carry the road over a river: rails on both sides, nothing beyond. */
export const bridge = (segments: Segment[], half: number, a: number, b: number, truss = false) => each(segments, a, b, (s) => { s.deck = truss ? "truss" : true; s.lake = (s.half ?? half) + 2.6; });
/** Break up, tilt or resurface a stretch. */
export function lay(segments: Segment[], a: number, b: number, what: { surface?: Segment["surface"]; rough?: number; tilt?: number }) {
  each(segments, a, b, (s, z) => { const k = ease(Math.min((z - a) / 40, (b - z) / 40)); if (what.surface) s.surface = what.surface; if (what.rough) s.rough = what.rough; if (what.tilt) s.tilt = what.tilt * k; });
}
/** Leave one side of the road broken and the other good. */
export const halfBad = (segments: Segment[], a: number, b: number, side: -1 | 1) => each(segments, a, b, (s) => { s.bad = side; if (s.holes) s.holes = s.holes.map((x) => side * Math.max(0.9, Math.abs(x))); });
/** Take the road down between walls, under whatever crosses above from one distance to another. */
export const dip = (segments: Segment[], a: number, b: number, deep: number, roof: [number, number]) => each(segments, a, b, (s, z) => { const k = ease(Math.min((z - a) / 95, (b - z) / 95)); s.trench = deep * k; s.y -= deep * k; if (z >= roof[0] && z <= roof[1]) s.roof = true; });
/** Mend the potholes wherever the tar is. */
export const mend = (segments: Segment[]) => segments.forEach((s) => { if (s.surface === "tar") s.holes = undefined; });
/** Metres each of the broader things reaches to either side of where it stands; the rest stay under 2.5. */
const REACH: Record<string, number> = { mustard: 3.8, splitboard: 3.45, gumba: 3, bamboo: 2.95, maize: 2.9, maniwall: 2.8, newar: 2.75, newahouse: 3.1, newashop: 3, dega: 2.7, pati: 2.95, divide: 1.4, barricade: 1.2, sal: 2.75, hut: 2.7, croc: 2.7, checkpost: 2.7 };
/** Move back anything whose branches or eaves would hang over the road. Lamp posts and gates are meant to. */
export const standClear = (segments: Segment[], half: number) => segments.forEach((s) => {
  const [l, r] = sides(s, half);
  for (const p of s.props) {
    if (p.kind === "pole" || p.kind === "parkgate" || p.kind === "dhoka" || (s.ways && p.x > s.ways[0].x && p.x < s.ways[1].x)) continue;
    const reach = (REACH[p.kind] ?? 2.5) + 0.15;
    if (p.kind !== "sign" && p.kind !== "board") p.x = p.x < 0 ? Math.min(p.x, l - reach) : Math.max(p.x, r + reach);
  }
});
/** Scatter potholes over a stretch, one every so many metres. */
export function pit(segments: Segment[], half: number, a: number, b: number, every: number, seed: number) {
  const rng = { rng: seed };
  each(segments, a, b, (s) => { if (!s.deck && !s.ways && next(rng) < 5 / every) s.holes = [(next(rng) * 2 - 1) * ((s.half ?? half) - 0.9)]; });
}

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
  const beyond = (k: number, x: number) => Math.max(x, sides(segments[k], board - 2.6)[1] + 4);
  for (const p of sites) {
    segments[p.z / 5 - 16].props.push({ kind: "board", x: beyond(p.z / 5 - 16, board) });
    const m = marks[p.id];
    if (!m) continue;
    segments[p.z / 5].props.push({ kind: m.kind, x: m.x });
    if (m.x < 0) continue;
    for (const [dz, dx, kind] of [[4, -1.25, tall], [3, 1.2, round], [5, 1.6, tall], [6, -0.7, round], [7, 0.75, tall], [8, 1.9, tall], [-1, -1.15, low], [-2, 1.1, low], [-2, -0.55, low], [-3, 0.7, low], [-1, 1.45, round], [9, 0.2, tall], [11, 1.3, round], [12, -0.4, tall]] as const) {
      segments[p.z / 5 + dz].props.push({ kind, x: beyond(p.z / 5 + dz, Math.max(11, m.x + dx * (m.wide ?? 10))) });
    }
  }
}

/** What stands in one part of a route, in place of the usual. */
type Zone = { from: number; to: number; left?: string[]; right?: string[]; town?: string[]; hill?: string[] };
export type Dress = {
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
  zones?: Zone[];
  /** What grows between the arms of a fork. */
  island?: string[];
  forks?: Fork[]; slides?: number[];
};
/** The outer edges of the road at a segment. */
const sides = (s: Segment, half: number): [number, number] => (s.ways ? [s.ways[0].x - s.ways[0].half, s.ways[1].x + s.ways[1].half] : [(s.mid ?? 0) - (s.half ?? half), (s.mid ?? 0) + (s.half ?? half)]);
/** Dress the roadside from lists of what grows and stands there. */
export function dress(segments: Segment[], sites: Site[], marks: Marks, d: Dress) {
  const rng = { rng: d.seed }, pick = (l: string[]) => l[Math.floor(next(rng) * l.length)];
  const [el, er, et, eh] = d.every, set = d.set ?? 4.4;
  segments.forEach((s, i) => {
    if (i < 6) return;
    const z = i * 5, [l, r] = sides(s, d.half), put = (kind: string, x: number) => s.props.push({ kind, x });
    if (d.patrols.includes(z)) put("checkpost", l - 3.6);
    if (s.deck || s.roof) return;
    const q = { ...d, ...d.zones?.find((k) => z >= k.from && z < k.to) };
    const town = d.towns.some(([a, b]) => z > a && z < b), open = inClearing(sites, marks, z);
    const over = sites.some((p) => marks[p.id]?.x < 0 && z > p.z - 90 && z < p.z + 15); // keep a bridge in sight
    const room = Math.max(0.2, Math.min(7, (s.lake ?? 60) + l - 4)), drop = (s.lake ?? 60) < 40;
    if (town && d.both) { if (i % et === 0) put(pick(q.town), l - set - next(rng) * 2); }
    else if (i % el === 0 && !over) put(pick(q.left), l - 2.8 - next(rng) * room);
    if (i % (town ? et : er) === 0 && !open && !s.mirrors) put(pick(town ? q.town : q.right), r + set + next(rng) * (town ? 2 : 8));
    if (i % eh === 0 && !open) put(pick(q.hill), r + set + 13 + next(rng) * 42);
    // As much on the left as on the right: woods and houses inland, treetops where the ground falls away.
    if (i % eh === 0 && !over) { if (!drop) put(pick(q.hill), l - set - 13 - next(rng) * 42); else if (i % 2 === 0) put(pick(TREES[pick(q.hill)] ?? q.hill), -(s.lake! * (0.86 + next(rng) * 0.5))); }
    if (d.island && s.ways) {
      const a = s.ways[0].x + s.ways[0].half + 3, b = s.ways[1].x - s.ways[1].half - 3;
      if (b > a) for (let k = 0; k < (b - a > 10 ? 2 : 1); k++) put(pick(d.island), a + next(rng) * (b - a));
    }
  });
  warn(segments, d);
}
/** Down a bank only trees will do. */
const TREES: Record<string, string[]> = { house: ["pine"], maize: ["tree"], block: ["tree"], newar: ["tree"] };

/** The ground between the arms of a fork: from where to where across. */
export const between = (s: Segment): [number, number] | null => (s.ways ? [s.ways[0].x + s.ways[0].half, s.ways[1].x - s.ways[1].half] : null);
/** Mark both points of the island: a board on the first, trestles along the widening edges, and signs for what lies ahead. */
function divide(segments: Segment[], f: Fork, half: number) {
  const a = Math.ceil(f.from / 5), b = Math.ceil(f.to / 5) - 1, room = (i: number) => { const g = between(segments[i]); return g ? g[1] - g[0] : 0; };
  let first = a, last = b;
  while (first < b && room(first) < 3.4) first++;
  while (last > first && room(last) < 3.4) last--;
  const clear = (i: number) => { const s = segments[i], g = between(s)!; s.props = s.props.filter((p) => p.x < g[0] || p.x > g[1]); return g; };
  const put = (i: number, kind: string, x: number, say?: string) => segments[i].props.push({ kind, x, ...(say && { say }) });
  const [l, r] = clear(first); put(first, "divide", (l + r) / 2);
  for (const i of [first + 2, first + 4, first + 6, last - 6, last - 4, last - 2]) { const [l, r] = clear(i); if (r - l > 5.2) { put(i, "barricade", l + 1.6); put(i, "barricade", r - 1.6); } else put(i, "barricade", (l + r) / 2); }
  for (const i of [first + 1, first + 3, first + 5, last - 5, last - 3, last - 1]) clear(i);
  const [e, w] = clear(last); put(last, "barricade", (e + w) / 2);
  // Word of the surface on each arm that is not plain tar, and of the meeting of the roads.
  const out = (i: number) => sides(segments[i], half);
  const kind = f.left.brick ? "brick" : f.left.surface && f.left.surface !== "tar" ? f.left.surface : f.left.rough ? "bumps" : null;
  if (kind) put(first, "sign", out(first)[0] - 1.5, kind);
  put(b - 17, "sign", out(b - 17)[0] - 1.5, "merge"); put(b - 17, "sign", out(b - 17)[1] + 1.5, "merge");
}

/** Yellow signs ahead of whatever is coming, on the rider's own side. */
function warn(segments: Segment[], d: Dress) {
  // The ground falls to the river in the last stretch before a bridge: nothing can stand there.
  segments.forEach((s, i) => { if (!s.deck && segments[i + 1]?.deck) s.props = s.props.filter((p) => p.kind === "pole"); });
  const taken = new Set<number>();
  const post = (z: number, say?: string, kind = "sign") => {
    let i = Math.round(z / 5);
    while (taken.has(i) || taken.has(i - 1) || taken.has(i + 1) || segments[i]?.deck || segments[i + 1]?.deck || segments[i]?.trench) i--; // never two on top of each other
    if (i < 7 || !segments[i]) return;
    taken.add(i);
    segments[i].props.push({ kind, x: sides(segments[i], d.half)[0] - (kind === "sign" ? 1.5 : 4.6), ...(say && { say }) });
  };
  for (const f of d.forks ?? []) { post(f.from - 190, undefined, "splitboard"); post(f.from - 330, "split"); }
  for (const f of d.forks ?? []) divide(segments, f, d.half);
  for (const z of d.slides ?? []) post(z - 270, "slide");
  const wide = (s?: Segment) => (s && !s.ways && !d.forks?.some((f) => { const z = segments.indexOf(s) * 5; return z > f.from - 130 && z < f.to + 130; }) ? s.half ?? d.half : null);
  segments.forEach((s, i) => {
    const z = i * 5, was = segments[i - 1], bend = (k: number) => Math.abs(segments[k]?.curve ?? 0) > 0.015;
    if (!was || i < 8) return;
    if (bend(i + 14) && !bend(i + 13)) post(z, "bend");
    if (s.trench && !was.trench) post(z - 90, "underpass");
    if (s.bad && s.bad !== was.bad) post(z - 80, "onelane");
    if (s.deck && !was.deck) post(z - 110, "bridge");
    if (s.rough && !was.rough && !s.ways) post(z - 60, "bumps");
    if (Math.abs(s.tilt ?? 0) > 0.2 && Math.abs(was.tilt ?? 0) <= 0.2) post(z - 80, "tilt");
    if (s.surface !== was.surface && s.surface !== "tar") post(z - 60, s.surface);
    const a = wide(segments[i - 24]), b = wide(s), c = wide(was);
    if (a && b && c && a - b > 0.8 && !(a - c > 0.8)) post(z - 110, "narrow");
    if (i % 110 === 30 && !bend(i)) post(z);
  });
}
