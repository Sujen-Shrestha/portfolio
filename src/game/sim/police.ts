import { BIKES } from "../data/bikes";
import { REACH_X, REACH_Z } from "./combat";
import { crash } from "./riding";
import { next } from "./rng";
import { drive } from "./rivals";
import { DT, halfOf, TICKS, type Input, type RaceState, type Rider } from "./types";

export const POLICE_BIKE = { ...BIKES.classic, id: "police", name: "Traffic Police", topSpeed: 44, accel: 12, grip: 1.05 };
export const PATROLS = [600, 1700, 2900, 4000];
const SIGHT = 120;
const BUST_TICKS = 45;
const REACTION = 45;
const GAP = 1.4; // half-width of the hole in a roadblock
const BARRIER = 1.6; // width of one barrier
/** Barrier centres, laid outward from the gap so what looks open is open. */
export function barriers(gapX: number, half = 5) {
  const xs: number[] = [];
  for (const side of [-1, 1]) for (let d = GAP + BARRIER / 2; ; d += BARRIER) { xs.push(gapX + side * d); if ((gapX + side * d) * side + BARRIER / 2 >= half + 2) break; }
  return { xs, width: BARRIER };
}
/** How hard officers push: closing speed by heat level, and chance of a baton swing per tick in reach. */
export const CHASE = { closing: [0, 6, 7, 8], baton: 0.005 };
const SPEEDING_CAP = 30; // racing past a patrol earns a chase, never a manhunt

export const heatLevel = (heat: number): 0 | 1 | 2 | 3 => (heat >= 85 ? 3 : heat >= 55 ? 2 : heat >= 25 ? 1 : 0);

/** Runs after riders have moved, so it can react to this tick's events. */
export function stepPolice(state: RaceState) {
  const p = state.riders[0];
  const officers = state.riders.filter((r) => r.kind === "police");
  const near = (r: Rider, d: number) => officers.some((c) => c.mode === "riding" && Math.abs(c.z - r.z) <= d);
  const before = heatLevel(state.heat);

  if (p.mode === "riding" || p.mode === "crashed") {
    const was = state.heat;
    for (const e of [...state.events]) {
      if (e.type === "hit" && e.rider === p.id && (near(p, SIGHT) || e.other?.startsWith("police"))) state.heat += 12;
      if (e.type === "crash" && e.rider === p.id && e.other?.startsWith("vehicle")) state.heat += 8;
      if (e.type === "crash" && e.other === p.id && e.rider.startsWith("police")) state.heat += 30;
    }
    const waiting = officers.some((c) => !state.pursuers.includes(c.id) && c.mode === "riding" && c.speed < 3 && Math.abs(c.z - p.z) <= 60);
    if (waiting && p.speed > 25 && state.heat < SPEEDING_CAP) state.heat += 20 * DT;
    if (state.heat > was) state.lastOffence = state.tick;
  }
  state.unseenTicks = near(p, SIGHT) ? 0 : state.unseenTicks + 1;
  if (state.unseenTicks > 6 * TICKS) state.heat -= 5 * DT;
  else if (state.tick - state.lastOffence > 10 * TICKS) state.heat -= 2 * DT;
  state.heat = Math.max(0, Math.min(100, state.heat));

  const level = heatLevel(state.heat);
  if (level > before) state.events.push({ type: "heat", rider: p.id });
  assign(state, officers, p, level);
  block(state, p, level);
  arrest(state, officers);
  for (const c of officers) if (c.mode !== "crashed") c.frame = 100;
}

function assign(state: RaceState, officers: Rider[], p: Rider, level: number) {
  const want = Math.min(2, level);
  if (level === 0) state.pursuers = [];
  while (state.pursuers.length < want) {
    const c = officers.filter((o) => !state.pursuers.includes(o.id)).sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
    if (!c) return;
    // Too far to join from where they are: come up from behind, out of view.
    if (Math.abs(c.z - p.z) > SIGHT && p.z > 45) {
      Object.assign(c, { z: p.z - 35, x: -2, speed: p.speed, mode: "riding", modeTicks: 0, stamina: 100 });
    }
    state.pursuers.push(c.id);
  }
}

function block(state: RaceState, p: Rider, level: number) {
  const b = state.roadblock;
  if (!b) {
    if (level < 3 || p.z + 350 > state.map.length) return;
    const gaps = [-3.2, -2.1, -1, 1, 2.1, 3.2];
    state.roadblock = { z: p.z + 300, gapX: (gaps[Math.floor(next(state) * gaps.length)] * halfOf(state.map)) / 5 };
    state.events.push({ type: "roadblock", rider: p.id });
    return;
  }
  for (const r of state.riders) {
    if (r.kind === "police" || r.mode !== "riding" || r.y > 1.6) continue;
    const crossing = r.z >= b.z && r.z - r.speed * DT < b.z;
    if (crossing && Math.abs(r.x) < halfOf(state.map) + 2 && Math.abs(r.x - b.gapX) > GAP) crash(state, r, "roadblock");
  }
  if (p.z > b.z + 40) {
    state.roadblock = null;
    state.heat = Math.min(state.heat, 60);
  }
}

function arrest(state: RaceState, officers: Rider[]) {
  for (const r of state.riders) {
    if (r.kind === "police" || (r.mode !== "riding" && r.mode !== "crashed")) continue;
    const caught = (r.mode === "crashed" || r.speed < 3) &&
      officers.some((c) => c.mode === "riding" && (r.kind !== "player" || state.pursuers.includes(c.id)) && Math.hypot(c.z - r.z, c.x - r.x) <= 4);
    state.busts[r.id] = caught ? (state.busts[r.id] ?? 0) + 1 : 0;
    if (state.busts[r.id] < BUST_TICKS) continue;
    r.mode = "busted";
    r.modeTicks = 0;
    r.speed = r.starting = 0;
    r.fallen ??= { z: r.z + 0.6, x: r.x - 1.1, y: 0, speed: 0, vx: 0, vy: 0 };
    state.events.push({ type: "busted", rider: r.id });
  }
}

export function policeInput(state: RaceState, c: Rider): Input {
  const p = state.riders[0];
  if (!state.pursuers.includes(c.id) || (p.mode !== "riding" && p.mode !== "crashed")) {
    return { throttle: false, brake: true, steer: Math.max(-1, Math.min(1, (-(halfOf(state.map) + 0.6) - c.x) * 0.5)), attack: null };
  }
  const level = heatLevel(state.heat);
  const gap = p.z - c.z;
  // Officers need a moment to react, so one riding alongside sails past a fall.
  if (p.mode === "crashed" && p.modeTicks < REACTION && gap < 12) return { throttle: false, brake: false, steer: 0, attack: null };
  const side = c.id.endsWith("0") ? -1 : 1;
  const speed = p.mode === "crashed" ? Math.max(0, Math.min(38, p.speed + (gap - 1) * 1.8)) : Math.max(0, p.speed + Math.max(-12, Math.min(CHASE.closing[level], (gap + 0.5) * 0.5)));
  const input = drive(state, c, speed, p.x + side * 1.5);
  if (level >= 2 && !c.attack && p.mode === "riding" && p.safeTicks === 0 &&
    Math.abs(p.x - c.x) < REACH_X && Math.abs(gap) < REACH_Z && next(state) < CHASE.baton) {
    input.attack = "weapon";
    input.steer = Math.sign(p.x - c.x) * 0.05;
  }
  return input;
}
