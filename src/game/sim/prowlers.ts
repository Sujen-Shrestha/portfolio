import { moveOf, REACH_X, REACH_Z } from "./combat";
import { nearestPerson, trackOf } from "./people";
import { crash } from "./riding";
import { roadAt } from "./track";
import { DT, type ProwlerKind, type Prowler, type RaceState, type Rider } from "./types";

type Nature = {
  /** Seconds before the rider arrives at which it comes out, and the nearest that can be, in metres. */ notice: number; least: number;
  /** Fastest along the road, and across it, m/s. */ run: number; dart: number;
  /** Ticks before it gives up, and ticks between one leap and the next. */ wind: number; rest: number;
  /** What a bite costs: stamina, share of speed, and how hard it shoves. */ damage: number; drag: number; shove: number;
  /** Half its width and length, for being run into. */ w: number; l: number };
const NATURE: Record<ProwlerKind, Nature> = {
  dog: { notice: 1.25, least: 16, run: 16, dart: 6, wind: 420, rest: 70, damage: 10, drag: 0.14, shove: 2.6, w: 0.6, l: 1 },
  tiger: { notice: 1.35, least: 22, run: 19, dart: 8.5, wind: 300, rest: 110, damage: 34, drag: 0.4, shove: 5, w: 0.75, l: 1.5 },
  rhino: { notice: 2.6, least: 45, run: -9, dart: 3.2, wind: 600, rest: 0, damage: 40, drag: 0.5, shove: 6, w: 1, l: 1.7 },
};
const LEAP = 26, AIR = 0.35; // ticks a leap lasts, and seconds in which it means to land
const PACK = 4; // metres between one of a pack and the next

/** Where each lies in wait: off the side of the road. Fewer of them on an easy race. */
export function placeProwlers(state: RaceState) {
  const few = state.rules.fewBeasts;
  let id = 1;
  (state.map.prowl ?? []).forEach((h, i) => {
    if (few && i % 2) return;
    for (let k = 0; k < (few ? 1 : h.pack ?? 1); k++) {
      const z = h.z + k * PACK, side = k % 2 ? (-h.side as -1 | 1) : h.side, r = roadAt(state.map, z, h.way ?? side);
      state.prowlers.push({ id: id++, kind: h.kind, z, x: r.x + side * (r.half + 1.3), y: 0, speed: 0, vx: 0, way: h.way ?? 0, side, mode: "wait", ticks: 0, rest: 0 });
    }
  });
}

export function stepProwlers(state: RaceState) {
  for (const b of state.prowlers) {
    const p = nearestPerson(state, b.z), n = NATURE[b.kind], gap = b.z - p.z;
    if (Math.abs(gap) > 260) continue;
    const road = roadAt(state.map, b.z, b.x), mine = roadAt(state.map, p.z, p.x), split = !!state.map.segments[Math.floor(b.z / 5)]?.ways;
    b.ticks++;
    if (b.rest > 0) b.rest--;
    const prey = p.mode === "riding" && state.tick >= trackOf(state, p).mercyUntil && p.safeTicks === 0 && (!split || Math.sign(mine.x) === Math.sign(road.x));
    if (b.mode === "wait") {
      if (!prey || gap < 6 || gap > Math.max(n.least, p.speed * n.notice) || p.speed < 3) continue;
      Object.assign(b, { mode: "run", ticks: 0 });
      state.events.push({ type: "growl", rider: p.id, other: `beast-${b.id}` });
      continue;
    }
    if (b.mode !== "gone" && (!prey || (b.mode === "run" && b.ticks > n.wind))) Object.assign(b, { mode: "gone", ticks: 0 });
    if (b.mode === "gone") slinkOff(b, road);
    else if (b.kind === "rhino") charge(b, n, p);
    else if (b.mode === "leap") {
      b.y = 0.95 * Math.sin((Math.PI * Math.min(b.ticks, LEAP)) / LEAP);
      if (b.ticks >= LEAP) Object.assign(b, { mode: "run", y: 0, ticks: b.ticks + 60, rest: n.rest });
    } else hunt(b, n, p, gap);

    const was = b.z;
    if (b.mode === "gone" || !blocked(state, b)) { b.z += b.speed * DT; b.x += b.vx * DT; }
    if (split && state.map.segments[Math.floor(b.z / 5)]?.ways) b.x += roadAt(state.map, b.z, road.x).x - roadAt(state.map, was, road.x).x;
    if (b.mode === "gone") continue;
    if (beaten(b, p)) {
      Object.assign(b, { mode: "gone", ticks: 0, y: 0 });
      state.events.push({ type: "yelp", rider: p.id, other: `beast-${b.id}` });
    } else if (prey && (b.kind === "rhino" || b.mode === "leap") && !b.rest && p.y < 1.1 && Math.abs(b.x - p.x) < n.w && Math.abs(b.z - p.z) < n.l) bite(state, b, n, p);
  }
}

/** Out to where the rider is going to be, then along beside them until near enough to spring. */
function hunt(b: Prowler, n: Nature, p: Rider, gap: number) {
  const dx = p.x - b.x, closing = p.speed - b.speed, soon = gap > 5 ? gap / Math.max(6, closing) : 0;
  const want = gap < -1.5 ? n.run : Math.min(n.run * (gap > 7 ? 0.35 : 1), Math.max(0, p.speed - (gap > 0.5 ? 5 : 0))); // always letting them catch up
  b.speed += Math.max(-30 * DT, Math.min(24 * DT, want - b.speed));
  // Hangs back a stride to one side; the leap covers the rest.
  const aim = dx - Math.sign(dx || 1) * 1.7;
  b.vx = Math.max(-n.dart, Math.min(n.dart, aim / Math.max(0.2, soon)));
  if (b.rest || Math.abs(dx) > 3.4) return;
  if (gap > -1.6 && gap < Math.max(1.6, closing * AIR + 0.8)) Object.assign(b, { mode: "leap", ticks: 0, vx: Math.max(-9, Math.min(9, dx / AIR)) }); // at where they are now: a swerve still saves them
}
/** Head down and straight at them, turning only slowly. */
function charge(b: Prowler, n: Nature, p: Rider) {
  b.speed = Math.max(n.run, b.speed - 14 * DT);
  const want = b.z > p.z + 7 ? Math.max(-n.dart, Math.min(n.dart, (p.x - b.x) * 2)) : 0; // committed by the end
  b.vx += (want - b.vx) * 0.12;
}
/** Back to the roadside it came from, losing interest. */
function slinkOff(b: Prowler, road: { x: number; half: number }) {
  const out = (b.x - road.x) * b.side < road.half + 3;
  b.y = Math.max(0, b.y - 3 * DT);
  b.vx = out ? b.side * 4.5 : 0;
  b.speed += ((out ? Math.sign(b.speed) * 4 : 0) - b.speed) * 0.05;
}
const blocked = (state: RaceState, b: Prowler) => state.vehicles.some((v) => v.kind !== "pedestrian" && Math.abs(v.z - b.z) < v.l / 2 + 0.8 && Math.abs(v.x - b.x) < v.w / 2 + 0.4);

/** A blow that lands on a dog or a tiger sends it off. Nothing turns a rhino. */
function beaten(b: Prowler, p: Rider): boolean {
  const m = moveOf(p);
  if (!m || !p.attack || b.kind === "rhino" || p.attack.tick < m.windup || p.attack.tick >= m.windup + m.active) return false;
  return inReach(b, p) && (b.x - p.x) * p.attack.side > -0.4;
}
const inReach = (b: Prowler, p: Rider) => Math.abs(b.x - p.x) <= REACH_X + 0.3 && Math.abs(b.z - p.z) <= REACH_Z;
/** Which side of the rider something is snapping at them from. */
export function snappingAt(state: RaceState, p: Rider): -1 | 1 | 0 {
  const b = p.kind === "player" && state.prowlers.find((o) => (o.mode === "run" || o.mode === "leap") && o.kind !== "rhino" && Math.abs(o.x - p.x) < 4 && Math.abs(o.z - p.z) < 9);
  return b ? (b.x >= p.x ? 1 : -1) : 0;
}

function bite(state: RaceState, b: Prowler, n: Nature, p: Rider) {
  const away = p.x >= b.x ? 1 : -1;
  p.stamina = Math.max(0, p.stamina - n.damage);
  p.speed *= 1 - n.drag;
  p.vx += away * n.shove;
  p.attack = null;
  p.lastHitTick = state.tick;
  p.lastHitBy = null;
  state.events.push({ type: "bite", rider: p.id, other: `beast-${b.id}` });
  Object.assign(b, { mode: "gone", ticks: 0 }); // one bite each; a miss they may try again
  if (p.stamina === 0 || (b.kind !== "dog" && state.rules.mauled)) crash(state, p, `beast-${b.id}`);
}
