import { RIVALS } from "../data/rivals";
import { REACH_X, REACH_Z } from "./combat";
import { nearestPerson } from "./people";
import { BEND_PUSH, STEER_SPEED, WET_PUSH } from "./riding";
import { next } from "./rng";
import { forkNear, roadAt, sample } from "./track";
import { SEG, type AttackKind, type Input, type RaceState, type Rider } from "./types";

/** Lines a rider may choose between, about a metre apart. */
const lanes = (half: number) => { const n = Math.round((half - 0.8) / 1.05); return Array.from({ length: 2 * n + 1 }, (_, i) => ((i - n) / n) * (half - 0.8)); };
/** Average rival cruising speed, m/s. The main difficulty dial. */
export const TUNING = { pace: 33.4 };
/** How often a rider in reach swings, per tick, and how far off hostile riders spot the player. */
export const FIGHT = { rate: 0.011, hostile: 0.016, sight: 60, turn: 360 };
/** Hostile riders take turns coming for the player, with quiet spells between. */
const theirTurn = (tick: number, index: number) => Math.floor(tick / FIGHT.turn) % RIVALS.length === index - 1;
const LOOKAHEAD = 3; // seconds

/** Steer round obstacles and through bends at up to `speed`, drifting toward `wantX` when it is safe. */
export function drive(state: RaceState, r: Rider, speed: number, wantX: number | null, ram?: Rider, way?: -1 | 1): Input {
  // Everything sideways is measured from the middle of the road each thing is on.
  const fork = forkNear(state.map, r.z, 260), road = roadAt(state.map, r.z, r.x), soon = roadAt(state.map, r.z + 25, r.x), me = r.x - road.x, icy = road.surface === "snow";
  const bad = state.map.segments[Math.floor((r.z + 40) / SEG)]?.bad ?? 0;
  const LANES = lanes(Math.min(road.half, soon.half));
  if (wantX !== null) wantX -= road.x;
  // What is in the way, how soon, and how wide.
  const hazards: { t: number; x: number; half: number }[] = [];
  const add = (z: number, x: number, v: number, half: number, l: number) => {
    const gap = z - r.z;
    if (gap < -l) return;
    if (fork) { const there = roadAt(state.map, z, x); if (state.map.segments[Math.floor(z / SEG)]?.ways && x < 0 !== r.x < 0) return; x -= there.x; }
    const t = Math.max(0, gap - l) / Math.max(1, r.speed - v);
    if (r.speed - v > 0.5 && t < LOOKAHEAD) hazards.push({ t, x, half });
  };
  for (const v of state.vehicles) if (v.z > r.z - 10 && v.z < r.z + 170 && v.kind !== "pedestrian") {
    add(v.z, v.x, v.speed, v.w / 2 + 0.75, v.l / 2 + 1);
    if (v.aim !== undefined) add(v.z, v.aim, v.speed, v.w / 2 + 0.75, v.l / 2 + 1); // they read the indicator
  }
  for (const o of state.riders) if (o !== r && o !== ram && o.mode === "crashed") add(o.z, o.x, o.speed, 0.9, 1);
  for (const o of state.riders) if (o !== r && o.fallen && !(o === ram && o.fallen.z - o.z > 6)) add(o.fallen.z, o.fallen.x, o.fallen.speed, 1, 1);
  for (const b of state.prowlers) if ((b.mode === "run" || b.mode === "leap") && b.z < r.z + 100) add(b.z, b.x, b.speed, b.kind === "dog" ? 1 : 1.7, 1.5);
  // Someone much slower dead ahead.
  for (const o of state.riders) if (o !== r && o.mode === "riding" && r.speed - o.speed > 7) add(o.z, o.x, o.speed, 0.95, 1);
  if (state.roadblock) {
    const { z, gapX } = state.roadblock;
    for (const x of LANES) if (Math.abs(x - gapX) > 0.9) add(z, x + road.x, 0, 0.5, 1);
  }

  let best = me, bestCost = Infinity;
  for (const x of LANES) {
    let cost = Math.abs(x - me) * 0.5 + Math.abs(x) * 0.08 + (wantX === null ? 0 : Math.abs(x - wantX) * 1.2);
    if (x * bad > 0) cost += 1.6; // the good side is quicker
    if (way && fork && r.z < fork.from && (x + road.x) * way < 1.2) cost += 30; // get onto the side of the way we want
    for (const h of hazards) {
      if (Math.abs(x - h.x) < h.half) cost += 40 / (h.t + 0.3);
      // Do not cut across something we would reach first.
      else if ((x - h.x) * (me - h.x) < 0 && Math.abs(x - me) / 5 > h.t) cost += 25 / (h.t + 0.3);
    }
    if (cost < bestCost) { bestCost = cost; best = x; }
  }

  // Slow for the tightest bend coming up, and when there is no way round.
  const grip2 = (r.bike.grip * r.bike.grip) / (1 + WET_PUSH * (icy ? 0 : state.wet));
  let limit = speed;
  for (let d = 0; d <= 60; d += 12) {
    const c = Math.abs(state.map.segments[Math.floor((r.z + d) / SEG)]?.curve ?? 0);
    if (c > 0.0005) limit = Math.min(limit, Math.sqrt((0.72 * STEER_SPEED * grip2) / (c * BEND_PUSH)) + d * 0.12);
  }
  const blocked = hazards.some((h) => h.t < 0.8 && Math.abs(me - h.x) < h.half && Math.abs(best - me) > 0.8);
  const hold = (sample(state.map, r.z).curve * r.speed * r.speed * BEND_PUSH) / (STEER_SPEED * grip2) + road.tilt * 0.21;
  const steer = Math.max(-1, Math.min(1, (best - me - r.slide * (icy ? 0.55 : 0.24 * state.wet)) * 0.9 + hold));
  return { throttle: r.speed < limit, brake: r.speed > limit + 1.5 || (blocked && r.speed > 14), steer, attack: null };
}

export function rivalInput(state: RaceState, r: Rider): Input {
  const index = Number(r.id.split("-")[1]), me = RIVALS[index] ?? RIVALS[0];
  const p = nearestPerson(state, r.z), lead = r.z - p.z; // the person they measure themselves against
  const band = 1 - 0.06 * Math.max(-1, Math.min(1, lead / 150));
  const rules = state.rules;
  const pace = (TUNING.pace + (state.map.pace ?? 0) + rules.pace) * (1 + 0.1 * (me.skill - 0.5)) * band;

  // Pick a fight: whoever we resent most, then whoever is closest.
  let foe: Rider | null = null, bestScore = 0;
  for (const o of state.riders) {
    if (o === r || o.mode !== "riding" || o.safeTicks > 0) continue;
    const dz = Math.abs(o.z - r.z);
    if (dz > 14) continue;
    const grudge = Math.min(4, r.grudges[o.id] ?? 0);
    if (o.kind === "police") {
      // Whoever an officer is after hits back; the hostile ones go for any officer riding past.
      const after = o.target === r.id;
      if (!after && !grudge && !(me.hostile && o.speed > 12)) continue;
      const score = ((after ? 1 : 0) + grudge + (me.hostile ? me.aggression * 0.5 : 0)) * (1 - dz / 14);
      if (score > bestScore) { bestScore = score; foe = o; }
      continue;
    }
    if (!me.hostile && !grudge) continue; // peaceful until someone starts it
    const score = ((me.hostile ? me.aggression * 0.5 : 0) + grudge) * (1 - dz / 14) + (o.kind === "player" && me.hostile ? 0.35 : 0);
    if (score > bestScore) { bestScore = score; foe = o; }
  }
  const angry = foe && bestScore > 0.3;
  const side = foe && foe.x < r.x ? -1 : 1;
  // Hostile riders drop back or push on to reach the player.
  const gap = p.z - r.z;
  const prowling = rules.hunts && me.hostile && p.mode === "riding" && p.safeTicks === 0 && p.speed > 20 && Math.abs(gap) < FIGHT.sight && theirTurn(state.tick, index);
  if (prowling && Math.abs(gap) < 14) foe = p;
  // Anyone you have wronged, and whoever is hunting you, will ride you down on foot.
  if (rules.hunts && p.mode === "crashed" && gap > 0 && gap < 60 && ((r.grudges[p.id] ?? 0) >= 1 || (me.hostile && theirTurn(state.tick, index)))) return drive(state, r, pace, p.x, p);
  const cruise = prowling ? Math.max(pace - 9, Math.min(pace + 3, p.speed + Math.max(-7, Math.min(5, gap * 0.6)))) : pace;
  const input = drive(state, r, Math.min(r.bike.topSpeed, cruise), angry || (prowling && foe) ? foe!.x - side * 1.3 : null, undefined, index % 3 === 1 ? -1 : 1);

  if (foe && !r.attack && Math.abs(foe.x - r.x) < REACH_X && Math.abs(foe.z - r.z) < REACH_Z) {
    const grudge = Math.min(4, r.grudges[foe.id] ?? 0);
    if (next(state) < (me.hostile ? FIGHT.hostile : FIGHT.rate) * rules.aggression * me.aggression * (1 + grudge * 0.6) * (foe.kind === "police" ? 2.5 : 1)) {
      input.attack = pickMove(state, r);
      input.steer = side * 0.05;
    }
  }
  return input;
}

export function pickMove(state: RaceState, r: Rider): AttackKind {
  const roll = next(state);
  if (r.weapon && roll < 0.6) return "weapon";
  return roll < 0.75 ? "punch" : "kick";
}
