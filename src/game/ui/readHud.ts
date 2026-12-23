import { gust, signalLit, startTicks, TUMBLE } from "../sim/riding";
import { heatLevel } from "../sim/police";
import { position } from "../sim/race";
import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { nameIn, TEXT, type Language } from "../text";
import { COUNTDOWN, halfOf, SEG, TICKS, type MapDef, type RaceState, type Rider } from "../sim/types";

export type HudData = {
  map: MapDef; place: number; of: number; kmh: number; gone: number; total: number; stamina: number; frame: number; weapon: string; lean: number;
  heat: number; police: number | null; cops: number[]; foe: { name: string; stamina: number } | null; rivals: number[]; count: string | null; warn: string | null;
  /** Not on the bike, so no dashboard. */
  off: boolean;
  /** Nearest rivals still racing, in metres. */
  ahead: { name: string; gap: number } | null; behind: { name: string; gap: number } | null;
  site: { id: string; name: string } | null;
  /** The next famous place, and metres to it. */
  next: { name: string; gap: number } | null;
  /** Which way a strong wind is blowing. */
  wind: -1 | 0 | 1;
  copsDown: number;
  /** The side whose indicator is lit this instant. */
  signal: -1 | 0 | 1;
  onFoot: { down: boolean; dist: number; turn: number; starting: number | null } | null;
};

export function readHud(s: RaceState, l: Language = "en"): HudData {
  const t = TEXT[l];
  const p = s.riders[0];
  const rivals = s.riders.filter((r) => r.kind === "rival");
  const near = rivals.filter((r) => Math.abs(r.z - p.z) < 14 && r.mode === "riding").sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
  const chasing = s.riders.filter((r) => s.pursuers.includes(r.id) && r.mode === "riding").map((r) => Math.round(Math.abs(p.z - r.z)));
  const nameOf = (r: Rider) => nameIn(l, RIVALS.find((x) => x.look === lookOf(r.id))!);
  const gapTo = (dir: 1 | -1) => {
    const r = rivals.filter((o) => o.mode !== "wrecked" && (o.z - p.z) * dir > 0).sort((a, b) => (a.z - b.z) * dir)[0];
    return r ? { name: nameOf(r), gap: Math.round(Math.abs(r.z - p.z)) } : null;
  };
  // Someone is about to ride over you.
  const danger = p.mode === "crashed" && rivals.some((r) => r.mode === "riding" && r.speed > 10 && p.z - r.z > 0 && p.z - r.z < 45 && Math.abs(r.x - p.x) < 1.6);
  const lake = s.map.segments[Math.floor(p.z / SEG)]?.lake ?? 99;
  const site = s.map.sites?.find((q) => p.z > q.z - 75 && p.z < q.z + 70), next = s.map.sites?.find((q) => q.z > p.z);
  const blow = gust(s.map, s.tick);
  return {
    map: s.map, place: position(s, "player"), of: rivals.length + 1, kmh: Math.round(p.speed * 3.6), lean: p.lean,
    gone: Math.min(p.z, s.map.length), total: s.map.length,
    stamina: p.stamina, frame: p.frame, weapon: t[p.weapon ?? "fists"],
    heat: heatLevel(s.heat), police: chasing.length ? Math.min(...chasing) : null, cops: s.riders.filter((r) => s.pursuers.includes(r.id)).map((r) => r.z),
    foe: near ? { name: nameOf(near), stamina: near.stamina } : null,
    rivals: rivals.filter((r) => r.mode !== "wrecked").map((r) => r.z),
    count: s.phase === "countdown" ? t.count[Math.floor((s.tick / COUNTDOWN) * 3)] ?? t.count[2] : s.tick < COUNTDOWN + TICKS ? t.go : null,
    warn: danger ? t.lookOut : s.roadblock && s.roadblock.z > p.z ? (s.roadblock.gapX < 0 ? t.keepLeft : t.keepRight) : p.mode === "riding" && p.x < -halfOf(s.map) - 0.5 && lake < 20 && s.map.edge ? t.edge[s.map.edge] : p.mode === "crashed" && chasing.length && Math.min(...chasing) < 40 ? t.hurry : null,
    ahead: gapTo(1), behind: gapTo(-1),
    site: site ? { id: site.id, name: nameIn(l, site) } : null,
    next: next ? { name: nameIn(l, next), gap: Math.round(next.z - p.z) } : null,
    wind: Math.abs(blow) > 0.9 ? (Math.sign(blow) as -1 | 1) : 0,
    copsDown: s.riders.filter((r) => r.kind === "police" && r.mode === "wrecked").length,
    signal: signalLit(p) ? p.signal : 0,
    off: p.mode !== "riding" && p.mode !== "finished",
    onFoot: p.mode === "crashed" && p.fallen ? {
      down: p.modeTicks < TUMBLE, dist: Math.max(1, Math.round(Math.hypot(p.fallen.z - p.z, p.fallen.x - p.x))),
      turn: (Math.atan2(p.fallen.x - p.x, p.fallen.z - p.z) * 180) / Math.PI,
      starting: p.starting ? Math.min(1, p.starting / startTicks(p.frame)) : null,
    } : null,
  };
}
