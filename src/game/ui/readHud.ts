import { signalLit, startTicks, TUMBLE } from "../sim/riding";
import { heatLevel } from "../sim/police";
import { position } from "../sim/race";
import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { COUNTDOWN, halfOf, SEG, TICKS, type MapDef, type RaceState, type Rider, type Site } from "../sim/types";

export const metres = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

export type HudData = {
  map: MapDef; place: number; of: number; kmh: number; gone: number; total: number; stamina: number; frame: number; weapon: string | null; lean: number;
  heat: number; police: number | null; cops: number[]; foe: { name: string; stamina: number } | null; rivals: number[]; count: string | null; warn: string | null;
  /** Not on the bike, so no dashboard. */
  off: boolean;
  /** Nearest rivals still racing, in metres. */
  ahead: { name: string; gap: number } | null; behind: { name: string; gap: number } | null;
  site: Site | null;
  copsDown: number;
  /** The side whose indicator is lit this instant. */
  signal: -1 | 0 | 1;
  onFoot: { down: boolean; dist: number; turn: number; starting: number | null } | null;
};
const WEAPONS = { lathi: "Lathi · लाठी", chain: "Chain · साङ्लो", umbrella: "Umbrella · छाता" };
const COUNT = ["३", "२", "१"];

export function readHud(s: RaceState): HudData {
  const p = s.riders[0];
  const rivals = s.riders.filter((r) => r.kind === "rival");
  const near = rivals.filter((r) => Math.abs(r.z - p.z) < 14 && r.mode === "riding").sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
  const chasing = s.riders.filter((r) => s.pursuers.includes(r.id) && r.mode === "riding").map((r) => Math.round(Math.abs(p.z - r.z)));
  const nameOf = (r: Rider) => RIVALS.find((x) => x.look === lookOf(r.id))!.name;
  const gapTo = (dir: 1 | -1) => {
    const r = rivals.filter((o) => o.mode !== "wrecked" && (o.z - p.z) * dir > 0).sort((a, b) => (a.z - b.z) * dir)[0];
    return r ? { name: nameOf(r), gap: Math.round(Math.abs(r.z - p.z)) } : null;
  };
  // Someone is about to ride over you.
  const danger = p.mode === "crashed" && rivals.some((r) => r.mode === "riding" && r.speed > 10 && p.z - r.z > 0 && p.z - r.z < 45 && Math.abs(r.x - p.x) < 1.6);
  const lake = s.map.segments[Math.floor(p.z / SEG)]?.lake ?? 99;
  return {
    map: s.map, place: position(s, "player"), of: rivals.length + 1, kmh: Math.round(p.speed * 3.6), lean: p.lean,
    gone: Math.min(p.z, s.map.length), total: s.map.length,
    stamina: p.stamina, frame: p.frame, weapon: p.weapon && WEAPONS[p.weapon], 
    heat: heatLevel(s.heat), police: chasing.length ? Math.min(...chasing) : null, cops: s.riders.filter((r) => s.pursuers.includes(r.id)).map((r) => r.z),
    foe: near ? { name: nameOf(near), stamina: near.stamina } : null,
    rivals: rivals.filter((r) => r.mode !== "wrecked").map((r) => r.z),
    count: s.phase === "countdown" ? COUNT[Math.floor((s.tick / COUNTDOWN) * 3)] ?? "१" : s.tick < COUNTDOWN + TICKS ? "जाऊँ!" : null,
    warn: danger ? "हट! Look out behind!" : s.roadblock && s.roadblock.z > p.z ? (s.roadblock.gapX < 0 ? "Roadblock! Keep left" : "Roadblock! Keep right") : p.mode === "riding" && p.x < -halfOf(s.map) - 0.5 && lake < 20 ? "ताल! The lake!" : p.mode === "crashed" && chasing.length && Math.min(...chasing) < 40 ? "प्रहरी! Hurry!" : null,
    ahead: gapTo(1), behind: gapTo(-1),
    site: s.map.sites?.find((q) => p.z > q.z - 75 && p.z < q.z + 70) ?? null,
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
