import { RIVALS } from "../data/rivals";
import { REACH_X, REACH_Z } from "./combat";
import { BEND_PUSH, STEER_SPEED } from "./riding";
import { next } from "./rng";
import { sample } from "./track";
import { halfOf, SEG, type AttackKind, type Input, type RaceState, type Rider } from "./types";

/** Lines a rider may choose between, about a metre apart. */
const lanes = (half: number) => { const n = Math.round((half - 0.8) / 1.05); return Array.from({ length: 2 * n + 1 }, (_, i) => ((i - n) / n) * (half - 0.8)); };
/** Average rival cruising speed, m/s. The main difficulty dial. */
export const TUNING = { pace: 34.5 };
const LOOKAHEAD = 3; // seconds

/** Steer round obstacles and through bends at up to `speed`, drifting toward `wantX` when it is safe. */
export function drive(state: RaceState, r: Rider, speed: number, wantX: number | null): Input {
  const LANES = lanes(halfOf(state.map));
  // What is in the way, how soon, and how wide.
  const hazards: { t: number; x: number; half: number }[] = [];
  const add = (z: number, x: number, v: number, half: number, l: number) => {
    const gap = z - r.z;
    if (gap < -l) return;
    const t = Math.max(0, gap - l) / Math.max(1, r.speed - v);
    if (r.speed - v > 0.5 && t < LOOKAHEAD) hazards.push({ t, x, half });
  };
  for (const v of state.vehicles) if (v.z > r.z - 10 && v.z < r.z + 170 && v.kind !== "pedestrian") add(v.z, v.x, v.speed, v.w / 2 + 0.75, v.l / 2 + 1);
  for (const o of state.riders) if (o !== r && o.mode === "crashed") add(o.z, o.x, o.speed, 0.9, 1);
  for (const o of state.riders) if (o !== r && o.fallen) add(o.fallen.z, o.fallen.x, o.fallen.speed, 1, 1);
  // Someone much slower dead ahead.
  for (const o of state.riders) if (o !== r && o.mode === "riding" && r.speed - o.speed > 7) add(o.z, o.x, o.speed, 0.95, 1);
  if (state.roadblock) {
    const { z, gapX } = state.roadblock;
    for (const x of LANES) if (Math.abs(x - gapX) > 0.9) add(z, x, 0, 0.5, 1);
  }

  let best = r.x, bestCost = Infinity;
  for (const x of LANES) {
    let cost = Math.abs(x - r.x) * 0.5 + Math.abs(x) * 0.08 + (wantX === null ? 0 : Math.abs(x - wantX) * 1.2);
    for (const h of hazards) {
      if (Math.abs(x - h.x) < h.half) cost += 40 / (h.t + 0.3);
      // Do not cut across something we would reach first.
      else if ((x - h.x) * (r.x - h.x) < 0 && Math.abs(x - r.x) / 5 > h.t) cost += 25 / (h.t + 0.3);
    }
    if (cost < bestCost) { bestCost = cost; best = x; }
  }

  // Slow for the tightest bend coming up, and when there is no way round.
  const grip2 = r.bike.grip * r.bike.grip;
  let limit = speed;
  for (let d = 0; d <= 60; d += 12) {
    const c = Math.abs(state.map.segments[Math.floor((r.z + d) / SEG)]?.curve ?? 0);
    if (c > 0.0005) limit = Math.min(limit, Math.sqrt((0.72 * STEER_SPEED * grip2) / (c * BEND_PUSH)) + d * 0.12);
  }
  const blocked = hazards.some((h) => h.t < 0.8 && Math.abs(r.x - h.x) < h.half && Math.abs(best - r.x) > 0.8);
  const hold = (sample(state.map, r.z).curve * r.speed * r.speed * BEND_PUSH) / (STEER_SPEED * grip2);
  const steer = Math.max(-1, Math.min(1, (best - r.x) * 0.9 + hold));
  return { throttle: r.speed < limit, brake: r.speed > limit + 1.5 || (blocked && r.speed > 14), steer, attack: null };
}

export function rivalInput(state: RaceState, r: Rider): Input {
  const me = RIVALS[Number(r.id.split("-")[1])] ?? RIVALS[0];
  const lead = r.z - state.riders[0].z;
  const band = 1 - 0.06 * Math.max(-1, Math.min(1, lead / 150));
  const pace = TUNING.pace * (1 + 0.1 * (me.skill - 0.5)) * band;

  // Pick a fight: whoever we resent most, then whoever is closest.
  let foe: Rider | null = null, bestScore = 0;
  for (const o of state.riders) {
    if (o === r || o.kind === "police" || o.mode !== "riding" || o.safeTicks > 0) continue;
    const dz = Math.abs(o.z - r.z);
    if (dz > 14) continue;
    const score = (me.aggression * 0.5 + Math.min(4, r.grudges[o.id] ?? 0)) * (1 - dz / 14) + (o.kind === "player" ? 0.1 : 0);
    if (score > bestScore) { bestScore = score; foe = o; }
  }
  const angry = foe && bestScore > 0.3;
  const side = foe && foe.x < r.x ? -1 : 1;
  const input = drive(state, r, Math.min(r.bike.topSpeed, pace), angry ? foe!.x - side * 1.3 : null);

  if (foe && !r.attack && Math.abs(foe.x - r.x) < REACH_X && Math.abs(foe.z - r.z) < REACH_Z) {
    const grudge = Math.min(4, r.grudges[foe.id] ?? 0);
    if (next(state) < 0.012 * me.aggression * (1 + grudge * 0.6)) {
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
