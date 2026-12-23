import { RULES } from "../data/difficulty";
import { crash } from "./riding";
import { next } from "./rng";
import { DT, halfOf, type RaceState, type Rider, type Vehicle, type VehicleKind } from "./types";

const SIZE: Record<VehicleKind, { w: number; l: number }> = {
  microbus: { w: 2, l: 4.8 }, micro: { w: 1.9, l: 5.2 }, bus: { w: 2.5, l: 9.5 }, coach: { w: 2.5, l: 10.5 }, jeep: { w: 1.9, l: 4.2 }, truck: { w: 2.4, l: 7 }, tempo: { w: 1.5, l: 3 }, taxi: { w: 1.7, l: 3.8 },
  tractor: { w: 1.9, l: 4 }, cow: { w: 1.1, l: 2.2 }, pedestrian: { w: 0.6, l: 0.6 },
};
const MIX: VehicleKind[] = ["micro", "taxi", "truck", "bus", "tempo", "microbus", "coach", "taxi", "jeep", "micro", "tractor", "bus", "truck"];
const CLEAR = 85; // metres around the player where nothing may appear

/** Fill the whole route at the start; vehicles then circulate, so none pop into view. */
export function placeTraffic(state: RaceState) {
  const end = state.map.length + 300;
  let id = 1;
  const add = (kind: VehicleKind, z: number, x: number, speed: number) => state.vehicles.push({ id: id++, kind, z, x, speed, ...SIZE[kind] });
  const half = halfOf(state.map), { mix, gap, cows } = state.map.traffic ?? { mix: MIX, gap: 1, cows: 1 }, spread = RULES[state.level].spread * gap, herd = RULES[state.level].spread / cows;
  // Two lanes each way on a highway, one on a city street.
  const lane = () => (half >= 6 ? half * (next(state) < 0.5 ? 0.25 : 0.72) : half * 0.54);
  const pick = () => mix[Math.floor(next(state) * mix.length)];
  // Traffic keeps left, so the right-hand lane is oncoming.
  for (let z = 190; z < end; z += spread * (130 + next(state) * 120)) add(pick(), z, -lane(), 13);
  for (let z = 260; z < end; z += spread * (150 + next(state) * 140)) add(pick(), z, lane(), -13);
  for (let z = 700; z < end; z += herd * (500 + next(state) * 500)) add("cow", z, next(state) < 0.5 ? 0 : half - 0.4, 0);
  for (let z = 150; z < end; z += 90 + next(state) * 160) add("pedestrian", z, (next(state) < 0.5 ? -1 : 1) * (half + next(state)), 0);
}

export function stepTraffic(state: RaceState) {
  const end = state.map.length + 300;
  const pz = state.riders[0].z;
  for (const v of state.vehicles) {
    if (v.kind === "pedestrian") { dodge(state, v); continue; }
    if (inTheWay(state, v)) continue;
    v.z += v.speed * DT;
    if (v.speed > 0 && v.z > end && Math.abs(pz) > CLEAR) v.z = 0;
    else if (v.speed < 0 && v.z < 0 && Math.abs(end - pz) > CLEAR) v.z = end;
  }
}

/** Drivers stop for a fallen rider or bike just ahead, and hang back behind the player setting off. */
function inTheWay(state: RaceState, v: Vehicle) {
  if (!v.speed) return false;
  const dir = Math.sign(v.speed);
  const near = (o: { z: number; x: number }) => { const gap = (o.z - v.z) * dir - v.l / 2; return gap > 0.5 && gap < 7 && Math.abs(o.x - v.x) < v.w / 2 + 0.8; };
  const p = state.riders[0];
  if (dir > 0 && p.mode === "riding" && p.speed < v.speed && near(p)) return true;
  return state.riders.some((r) => r.mode === "crashed" && (near(r) || (r.fallen !== null && near(r.fallen))));
}

/** Pedestrians leap outward, away from any rider bearing down on them. */
function dodge(state: RaceState, v: Vehicle) {
  const out = v.x >= 0 ? 1 : -1;
  for (const r of state.riders) {
    const dz = v.z - r.z;
    if (dz < -2 || dz > 4 + r.speed * 0.9 || Math.abs(v.x - r.x) > 2.2) continue;
    v.x += out * 5 * DT;
    if (dz < 4 && Math.abs(v.x - r.x) < 1) v.x = r.x + out;
  }
}

const SHOVE = 0.11; // metres per tick a rider slides clear of a vehicle's side
const touching = (r: Rider, o: Vehicle) => o.kind !== "pedestrian" && Math.abs(o.x - r.x) < o.w / 2 + 0.35 && Math.abs(o.z - r.z) < o.l / 2 + 0.9;

const KNOCK = 14; // closing speed, m/s, at which a rival comes off
/** At speed, riders who run into something solid crash; slower, they scrape along it. The vehicle carries on. */
export function hitVehicles(state: RaceState) {
  for (const r of state.riders) {
    if (r.mode !== "riding" || r.safeTicks > 0 || r.y > 1.6) continue;
    if (r.kind === "player") { meetTraffic(state, r); continue; }
    const v = state.vehicles.find((o) => touching(r, o));
    if (!v) continue;
    if (Math.abs(r.speed - v.speed) >= KNOCK) { crash(state, r, `vehicle-${v.id}`); continue; }
    r.x += r.x >= v.x ? SHOVE : -SHOVE;
    if (v.speed >= 0) r.speed = Math.min(r.speed, v.speed + 3);
  }
}

/** The player falls to heavy vehicles hit hard enough, once each. Anything else costs speed and a scrape. */
function meetTraffic(state: RaceState, p: Rider) {
  const last = state.vehicles.find((v) => v.id === state.shoving);
  if (!last || Math.abs(last.z - p.z) > last.l / 2 + 2) state.shoving = null;
  if (state.tick < state.mercyUntil) return;
  const v = state.vehicles.find((o) => touching(p, o));
  if (!v) return;
  const impact = Math.abs(p.speed - v.speed), rules = RULES[state.level];
  if (v.id !== state.shoving && impact >= rules.knockAt && rules.knocks.includes(v.kind) && !state.knocked.includes(v.id)) {
    state.knocked.push(v.id);
    crash(state, p, `vehicle-${v.id}`);
    return;
  }
  p.x += p.x >= v.x ? SHOVE : -SHOVE;
  if (v.id === state.shoving) return;
  state.shoving = v.id;
  p.speed *= 1 - Math.min(0.4, impact * 0.025);
  state.events.push({ type: "bump", rider: p.id, other: `vehicle-${v.id}` });
}

/** Tells of a vehicle passed at speed with barely a hand's width to spare, once it is safely behind. */
export function nearMiss(state: RaceState) {
  const p = state.riders[0];
  if (p.mode !== "riding" || p.safeTicks > 0 || state.tick < state.mercyUntil) { state.brush = null; return; }
  const beside = (v: Vehicle) => Math.abs(v.z - p.z) < v.l / 2 + 0.9;
  const last = state.vehicles.find((v) => v.id === state.brush);
  if (last && last.id === state.shoving) state.brush = null; // touched after all
  else if (last) {
    if (beside(last)) return;
    state.brush = null;
    state.events.push({ type: "nearmiss", rider: p.id, other: `vehicle-${last.id}` });
  }
  const v = state.vehicles.find((o) => o.kind !== "pedestrian" && o.id !== state.shoving && p.y < 1 && beside(o) && Math.abs(o.x - p.x) < o.w / 2 + 1.1 && Math.abs(p.speed - o.speed) > 12);
  state.brush = v?.id ?? null;
}
