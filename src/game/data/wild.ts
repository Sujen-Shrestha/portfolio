import { next } from "../sim/rng";
import type { Fork, Haunt, MapDef, Site } from "../sim/types";
import { bridge, dip, dress, forkRoad, halfBad, lay, pit, placeSites, rail, road, shapeLand, standClear, vary, type Dress } from "./course";
import { ROUTE } from "./legs";
import { mapById } from "./maps";
import { RECIPES, type Feature } from "./recipes";

const PLAIN = 150, LAST = 300, BEYOND = 1900; // metres with nothing at the start and the end, and of road past the gate
const CELL = 325; // about how long each piece of road is
const MOST: Partial<Record<Feature, number>> = { fork: 1, bridge: 3 };
/** One piece of the road: nothing much, a famous place, or something to deal with. */
type Cell = { from: number; to: number; site?: Site; what?: Feature | "opens" };
const five = (n: number) => Math.round(n / 5) * 5;
const middle = (c: Cell) => five((c.from + c.to) / 2);

/** A new road through one of the places, the same each time for the same leg and seed. Later legs bend harder and hold more. */
export function wildMap(place: string, leg: number, seed: number): MapDef {
  const home = mapById(place), r = RECIPES[place], half = home.half ?? 5;
  const dice = { rng: (Math.imul(seed, 0x9e3779b1) ^ Math.imul(leg, 0x85ebca6b)) | 0 }, random = () => next(dice), whole = () => Math.floor(random() * 1e9);
  const shuffle = <T,>(list: T[]) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const k = Math.min(1, (leg - 1) / 12), force = 0.55 + 0.45 * k;

  // Cut it into pieces, all long enough that what is in one keeps clear of what is in the next.
  const length = 5000 + 5 * Math.floor(random() * 401), n = Math.round((length - PLAIN - LAST) / CELL), step = (length - PLAIN - LAST) / n;
  const cuts = Array.from({ length: n + 1 }, (_, i) => five(PLAIN + i * step + (i && i < n ? (random() - 0.5) * 36 : 0)));
  const cells: Cell[] = cuts.slice(1).map((to, i) => ({ from: cuts[i], to }));

  // Share the pieces out. A fork needs three, and one each side to open out in.
  let many = Math.round(3 + 5 * k);
  const kinds: Feature[] = [], used = (f: Feature) => kinds.filter((q) => q === f).length;
  for (let deck: Feature[] = []; kinds.length < many; ) { if (!deck.length) deck = shuffle(r.features); const f = deck.pop()!; if (used(f) < (MOST[f] ?? 9)) kinds.push(f); }
  let fork: Cell | undefined;
  if (kinds.includes("fork")) {
    const at = Math.floor(random() * (n - 4));
    for (let i = 0; i < 5; i++) cells[at + i].what = i === 0 || i === 4 ? "opens" : "fork";
    fork = { from: cells[at + 1].from, to: cells[at + 3].to };
    many = Math.min(many, n - 3 - 4);
  }
  const free = shuffle(cells.filter((c) => !c.what));
  for (const f of kinds.filter((q) => q !== "fork").slice(0, Math.min(many, free.length - 3))) free.pop()!.what = f;
  const known = shuffle(home.sites!.filter((s) => s.id !== r.fork?.site));
  for (const c of free) { const s = known.pop(); if (s) c.site = { ...s, z: middle(c) }; }

  // The line of the road.
  const parts: [number, number, number][] = [[PLAIN, 0, 0]];
  let side = random() < 0.5 ? -1 : 1, y = 0;
  cells.forEach((c, i) => {
    const len = c.to - c.from, calm = c.what === "fork" || c.what === "opens" || c.what === "bridge", after = cells[i + 1]?.what;
    let climb = r.climb * (random() * 2 - 1) * (calm ? 0.3 : 1);
    if (Math.abs(y) > 35) climb = -Math.sign(y) * Math.abs(climb);
    const bend = () => (side = -side) * r.turn * force * (0.55 + 0.45 * random()) * (calm ? 0.45 : c.what === "snow" || c.what === "slide" ? 0.6 : 1);
    if (r.bend > r.turn && !c.what && !c.site?.id.startsWith("mulkot") || (r.bend > r.turn && c.what === "narrow")) { // a hairpin
      const a = five((len - 150) / 2);
      parts.push([a, 0, climb * 0.2], [150, (side = -side) * r.bend * force, climb * 0.6], [len - 150 - a, 0, climb * 0.2]);
    } else if (!calm && random() * 10 < r.straight) parts.push([len, 0, climb]);
    else if (r.hump && !c.what && after !== "opens" && after !== "bridge" && after !== "snow" && random() < 0.3) { parts.push([len - 120, bend(), climb], [60, 0, r.hump], [60, 0, -r.hump - 1]); y -= 1; }
    else if (!calm && !c.what && random() < 0.5 * k) { const a = five(len / 2); parts.push([a, bend(), climb / 2], [len - a, bend(), climb / 2]); }
    else parts.push([len, bend(), climb]);
    y += climb;
  });
  parts.push([LAST, 0, 0], [BEYOND, 0, 0]);
  const segments = road(parts, r.surface);
  const has = (f: Cell["what"]) => cells.filter((c) => c.what === f);

  // How wide it is, and how far off the drop.
  const widths = cells.flatMap((c): [number, number][] => { const h = c.what === "narrow" ? r.narrow : c.site && r.wide; return h ? [[c.from, half], [c.from + 80, h], [c.to - 80, h], [c.to, half]] : []; });
  if (widths.length) vary(segments, half, widths);
  const forks: Fork[] = [];
  if (fork && r.fork) { const spare = r.fork.len ? five((fork.to - fork.from - r.fork.len) / 2) : 0; forks.push({ from: fork.from + spare, to: fork.to - spare, left: r.fork.left, right: r.fork.right }); }
  if (r.shore) segments.forEach((s, i) => {
    const near = Math.min(Infinity, ...cells.filter((c) => c.site && r.inland?.includes(c.site.id)).map((c) => Math.max(0, Math.abs(i * 5 - c.site!.z) - 120)));
    s.lake = r.shore!(i) + 60 * Math.max(0, 1 - near / 120) ** 2;
  });
  forkRoad(segments, half, forks);
  for (const f of forks) for (let i = (f.from - 140) / 5; i <= (f.to + 140) / 5; i++) if (segments[i].lake) segments[i].lake = 60;

  // What there is to deal with.
  const slides = has("slide").map(middle);
  if (r.rail) {
    rail(segments, 230, length + 200);
    if (r.rail === "stone") segments.forEach((s, i) => { if (s.rail && Math.abs(s.curve) > r.turn) for (let j = i - 4; j <= i + 4; j++) if (segments[j]?.rail) segments[j].rail = "stone"; });
    for (let i = 3 + Math.round(3 * k); i > 0; i--) { const z = five(500 + random() * (length - 900)); for (let j = z / 5; j < z / 5 + 14; j++) segments[j].rail = undefined; } // washed away
  }
  for (const c of has("bridge")) { const long = random() < 0.4 ? 30 : 25; bridge(segments, half, middle(c) - long, middle(c) + long, random() < 0.4); }
  for (const c of has("rough")) lay(segments, c.from + 40, c.to - 40, r.broken);
  for (const c of has("snow")) lay(segments, c.from + 20, c.to - 20, { surface: "snow" });
  for (const c of has("tilt")) lay(segments, c.from + 40, c.to - 40, { tilt: (random() < 0.5 ? -1 : 1) * (0.5 + 0.4 * k) });
  pit(segments, half, 2 * PLAIN, length - 100, 220 - 130 * k, whole());
  for (const c of has("mended")) halfBad(segments, c.from + 30, c.to - 30, random() < 0.5 ? -1 : 1);

  // Its famous places and the names around them.
  const sites = cells.flatMap((c) => (c.site ? [c.site] : []));
  const onFork = r.fork?.site && forks[0] && home.sites!.find((s) => s.id === r.fork!.site);
  if (onFork) sites.push({ ...onFork, z: forks[0].from + 200 });
  sites.sort((a, b) => a.z - b.z);
  const areas = sites.map((s, i) => ({ to: sites[i + 1] ? (s.z + sites[i + 1].z) / 2 : Infinity, names: home.areas![home.sites!.findIndex((q) => q.id === s.id)].names }));
  const kalanki = sites.find((s) => s.id === "kalanki");
  if (kalanki) dip(segments, kalanki.z - 130, kalanki.z + 130, 6.6, [kalanki.z - 25, kalanki.z + 35]);
  const mirrors = sites.find((s) => s.id === "mulkot");
  if (mirrors) for (let z = mirrors.z - 50; z <= mirrors.z + 85; z += 5) segments[z / 5].mirrors = true;

  // Where officers wait. However few there are, they are spread along the way.
  const clear = (z: number) => { const s = segments[z / 5]; return !s.deck && !s.ways && !s.trench && !segments[z / 5 + 1].deck && !segments[z / 5 - 1].deck; };
  const posts: number[] = [];
  for (let i = 0; i < 8; i++) { let z = five(500 + ((length - 900) * (i + random() * 0.6)) / 8); while (!clear(z) || posts.some((q) => Math.abs(q - z) < 20)) z += 5; posts.push(z); }
  const patrols = [4, 1, 6, 2, 7, 0, 3, 5].map((i) => posts[i]);

  const towns: [number, number][] = r.city ? [[30, length + 700]] : [[60, 290], ...sites.filter((s) => !r.marks[s.id] && s.id !== r.fork?.site).map((s): [number, number] => [s.z - 130, s.z + 130])];
  const zones: Dress["zones"] = sites.flatMap((s) => (r.looks?.[s.id] ? [{ from: s.z - 180, to: s.z + 180, ...r.looks[s.id] }] : []));
  if (forks[0] && r.fork?.look) zones.push({ from: forks[0].from - 200, to: forks[0].to + 200, ...r.fork.look });
  shapeLand(segments, sites, r.marks);
  dress(segments, sites, r.marks, { ...r.dress, patrols, seed: whole(), half, forks, slides, towns, zones });
  placeSites(segments, sites, r.marks, r.grove, r.board);
  standClear(segments, half);
  if (mirrors) segments[mirrors.z / 5 + 20].props.push({ kind: "shrine", x: half + 4.2 });

  // What lies in wait.
  const prowl: Haunt[] = [];
  const gap = 900 - 500 * k;
  if (r.prowl) for (let z = five(450 + random() * 300), i = 0; z < length - 200; z += five(gap * (0.7 + 0.6 * random())), i++) if (clear(z)) prowl.push({ ...r.prowl[i % r.prowl.length], z, side: random() < 0.5 ? -1 : 1 });
  if (forks[0]) r.wild?.forEach((kind, i, all) => prowl.push({ kind, z: five(forks[0].from + 240 + ((forks[0].to - forks[0].from - 440) * (i + random() * 0.5)) / all.length), side: random() < 0.5 ? -1 : 1, way: -1 }));

  const map: MapDef = {
    ...home, course: "wild", segments, length, sites, areas, patrols, loop: undefined, pursuers: home.pursuers && home.pursuers + Math.ceil(leg / ROUTE.length), forks: forks.length ? forks : undefined, slides: slides.length ? slides : undefined,
    prowl: prowl.length ? prowl : undefined, goats: home.goats && { every: home.goats.every, skip: towns },
  };
  r.finish?.(map, random);
  return map;
}
