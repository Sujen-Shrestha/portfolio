import { overEdge, roadAt, sample, verges, type Road } from "./track";
import { trackOf } from "./people";
import { next } from "./rng";
import { DT, SEG, type Input, type MapDef, type RaceState, type Rider } from "./types";

const GRAVITY = 12;
export const STEER_SPEED = 7.5; // m/s sideways at full lean
export const BEND_PUSH = 0.62;
const BRAKE = 22;
const OFFROAD = 0.4;
const LOOSE = { tar: 1, gravel: 0.92, snow: 0.84 }; // share of top speed each surface allows
const ICE = { grip: 0.024, brake: 0.32, drive: 0.7 }; // share of the way to where it is steered each tick, and of the usual braking and pull
/** The same in a downpour, with how much harder bends push. */
const WET = { grip: 0.08, locked: 0.5, brake: 0.55, drive: 0.85, top: 0.96 };
export const WET_PUSH = 0.3;
const TILT_PUSH = 1.6; // m/s sideways on the steepest camber
const RAIL = 1; // metres of verge before the barrier
const VAULT = 26, OUTWARD = 2.2; // m/s along and across at which a barrier no longer holds
export const TUMBLE = 75; // ticks on the ground before getting up
export const DEAD_START = 100; // ticks spent kicking a bike that will never start
/** Ticks of kicking before the engine catches; a battered bike is stubborn. */
export const startTicks = (frame: number) => (frame === 0 ? DEAD_START : 26 + (100 - frame) * 0.6);
/** Sideways push of the wind, m/s: long gusts from either side, with lulls. */
export const gust = (map: MapDef, tick: number) => (map.wind ? map.wind * Math.sin(tick * 0.011) * (0.55 + 0.45 * Math.sin(tick * 0.0037 + 1)) : 0);
const CHEER = 80, CHEER_AT = 55;
const SAFE_TICKS = 90;

/** Whether the indicator bulb is on right now. */
export const signalLit = (r: Rider) => r.signal !== 0 && r.signalAge % 34 < 18;
/** Whether the brake light is on right now. */
export const brakeLit = (r: Rider) => r.mode === "riding" && r.braking > 0;
function indicate(r: Rider, steer: number) {
  const side = Math.abs(steer) > (r.kind === "player" ? 0.2 : 0.6) ? (Math.sign(steer) as -1 | 1) : 0;
  if (side && side !== r.signal) Object.assign(r, { signal: side, signalAge: 0 });
  else r.signalAge++;
  if (side) r.signalHold = 40;
  else if (r.signalHold > 0 && --r.signalHold === 0) r.signal = 0;
}

export function crash(state: RaceState, r: Rider, other?: string) {
  if (r.mode !== "riding" || r.safeTicks > 0) return;
  r.mode = "crashed";
  r.modeTicks = r.starting = r.cheerTicks = 0;
  r.attack = null;
  r.stamina = Math.max(60, r.stamina); // back on your feet with something left
  r.signal = 0;
  r.signalHold = 0;
  r.frame = Math.max(0, Math.round((r.frame - 20 / r.bike.toughness) * 100) / 100);
  // The bike goes one way, the rider another.
  r.fallen = { z: r.z, x: r.x, y: 0.3, speed: r.speed * 0.88, vx: r.vx + (next(state) - 0.5) * 9, vy: 2.4 + r.speed * 0.09 };
  if (r.speed > 6) { r.y = 0.31; r.vy = 2 + r.speed * 0.05; }
  state.events.push({ type: "crash", rider: r.id, other });

  const by = state.riders.find((o) => o.id === other) ?? (state.tick - r.lastHitTick < 120 ? state.riders.find((o) => o.id === r.lastHitBy) : undefined);
  if (by && by !== r && by.mode === "riding") Object.assign(by, { cheerTicks: CHEER, cheerFor: r.id });
  if (r.kind === "player") trackOf(state, r).arresting = by?.kind === "police" && by.mode === "riding" ? by.id : null;
}

/** The loose bike bounces and scrapes to a stop, always somewhere it can be reached. */
function stepFallen(state: RaceState, r: Rider) {
  const b = r.fallen;
  if (!b) return;
  b.speed = Math.max(0, b.speed - (b.y > 0 ? 12 : 19) * DT);
  b.z += b.speed * DT;
  const here = state.map.segments[Math.floor(b.z / SEG)], [lo, hi] = verges(state.map, b.z, b.x, here?.deck || here?.rail || here?.trench ? 0.8 : 1.5), lake = here?.lake ?? 99;
  b.x = Math.max(Math.max(lo, 1.2 - lake), Math.min(hi, b.x + b.vx * DT));
  b.vx *= 1 - (b.y > 0 ? 0.5 : 4) * DT;
  b.vy -= GRAVITY * DT;
  b.y += b.vy * DT;
  if (b.y <= 0) { b.y = 0; b.vy = b.vy < -1.5 ? -b.vy * 0.42 : 0; }
}

/** Tumble, get up, run to the bike, kick it into life. */
function recover(state: RaceState, r: Rider, input: Input) {
  stepFallen(state, r);
  if (r.modeTicks < TUMBLE) { r.speed = Math.max(0, r.speed - 26 * DT); return; }
  if (r.kind === "police") { Object.assign(r, { mode: "wrecked", modeTicks: TUMBLE, speed: 0 }); return; } // a beaten officer stays beaten
  const b = r.fallen ?? r;
  if (!r.starting) {
    const dz = b.z - r.z, dx = b.x - r.x, d = Math.hypot(dz, dx);
    if (d > 0.9) {
      const pace = r.kind !== "player" ? 6.5 : input.throttle ? 7.8 : 5;
      r.speed = (dz / d) * pace;
      // Left and right dodge on the way; close to the bike, go straight for it.
      const [lo, hi] = verges(state.map, r.z, r.x, 1.5);
      r.x = input.steer && Math.abs(dz) > 3 ? Math.max(lo, Math.min(hi, r.x + input.steer * 6 * DT)) : r.x + (dx / d) * pace * DT;
      return;
    }
  }
  r.speed = 0;
  r.x += (b.x - r.x) * 0.2;
  r.starting++;
  if (r.frame === 0) {
    if (r.starting < startTicks(0)) return;
    Object.assign(r, { mode: "wrecked", modeTicks: 0 });
    state.events.push({ type: "stall", rider: r.id });
  } else if (r.starting > startTicks(r.frame)) {
    Object.assign(r, { mode: "riding", modeTicks: 0, safeTicks: SAFE_TICKS, starting: 0, fallen: null, stamina: Math.max(60, r.stamina), lean: 0, slide: 0, slip: 0, vx: 0, z: b.z, x: b.x });
    if (r.kind === "player") trackOf(state, r).mercyUntil = state.tick + state.rules.mercy;
    state.events.push({ type: "start", rider: r.id });
  }
}

/** Extra top speed from tucking in behind someone. */
function slipstream(state: RaceState, r: Rider): number {
  const near = (o: { z: number; x: number; speed: number }) =>
    o.z - r.z > 1.5 && o.z - r.z < 12 && Math.abs(o.x - r.x) < 1.2 && o.speed > 10;
  return state.riders.some((o) => o !== r && near(o)) || state.vehicles.some(near) ? 1.08 : 1;
}

export function stepRider(state: RaceState, r: Rider, input: Input) {
  r.modeTicks++;
  if (r.safeTicks > 0) r.safeTicks--;
  if (r.cheerTicks > 0 && --r.cheerTicks === CHEER_AT && r.mode === "riding") state.events.push({ type: "cheer", rider: r.id, other: r.cheerFor ?? undefined });
  const riding = r.mode === "riding";
  const oldZ = r.z, oldX = r.x, road = roadAt(state.map, r.z, r.x);

  if (riding) {
    const steer = Math.max(-1, Math.min(1, input.steer));
    r.lean += (steer - r.lean) * (road.surface === "snow" ? 0.09 : 0.2 - 0.07 * state.wet);
    indicate(r, steer);
    r.braking = input.brake ? 8 : Math.max(0, r.braking - 1); // held briefly, so a tap still shows
    if (r.y < 0.1) {
      const offroad = Math.abs(r.x - road.x) > road.half && r.kind !== "police"; // officers know the verge
      const here = sample(state.map, r.z), icy = road.surface === "snow", wet = icy ? 0 : state.wet;
      const top = r.bike.topSpeed * (offroad ? OFFROAD : slipstream(state, r) * LOOSE[road.surface] * (1 - 0.12 * road.rough) * (1 - (1 - WET.top) * wet));
      if (input.brake) r.speed -= BRAKE * (icy ? ICE.brake : 1 - (1 - WET.brake) * wet) * DT;
      else if (r.speed > top) r.speed = Math.max(top, r.speed - (offroad ? 20 : 4) * DT);
      else if (input.throttle) r.speed = Math.min(top, r.speed + r.bike.accel * (icy ? ICE.drive : 1 - (1 - WET.drive) * wet) * (1 - (r.speed / top) ** 2) * DT);
      else r.speed -= 3 * DT;
      r.speed = Math.max(0, r.speed);
      const push = (-here.curve * r.speed * r.speed * BEND_PUSH * (1 + WET_PUSH * wet)) / r.bike.grip;
      const want = r.lean * STEER_SPEED * r.bike.grip * Math.min(1, r.speed / 12) + push + (gust(state.map, state.tick) - road.tilt * TILT_PUSH) * Math.min(1, r.speed / 12);
      // On ice or a wet road the wheels only slowly bring the bike round to where it is pointed; locked by the brake, slower still.
      const hold = icy ? ICE.grip : WET.grip ** wet * (input.brake ? 1 - (1 - WET.locked) * wet : 1);
      r.slide += (want - r.slide) * hold;
      r.slip = r.slide - want;
      r.x += r.slide * DT;
    }
  } else if (r.mode === "finished") {
    r.speed = Math.max(0, r.speed - 7 * DT);
    r.x *= 0.995;
  } else if (r.mode === "crashed") {
    recover(state, r, input);
  } else {
    r.speed = Math.max(0, r.speed - 26 * DT);
  }

  r.x += r.vx * DT;
  r.vx *= 1 - 3 * DT;
  if (Math.abs(r.vx) < 0.01) r.vx = 0;
  const [lo, hi] = verges(state.map, r.z, r.x, 11);
  r.x = Math.max(lo, Math.min(hi, r.x));
  const before = sample(state.map, r.z);
  r.z += (r.speed * DT) / road.stretch;
  // The arms of a fork swing out, and carry whoever is on them: by the arm they set out on, though they may have crossed over since.
  if (state.map.segments[Math.floor(oldZ / SEG)]?.ways && state.map.segments[Math.floor(r.z / SEG)]?.ways) r.x += roadAt(state.map, r.z, road.x).x - road.x;
  fly(state, r, before);
  if (riding) { hitProps(state, r, oldZ); hitHoles(state, r, oldZ, road); }
  if (riding || r.mode === "crashed") hitRail(state, r, road, (r.x - oldX) / DT);

  if (overEdge(state.map, r.z, r.x) && (r.mode === "riding" || r.mode === "crashed")) {
    Object.assign(r, { mode: "wrecked", modeTicks: 0, frame: 0, attack: null, speed: 0, vx: 0 });
    state.events.push({ type: "splash", rider: r.id });
    return;
  }

  if (r.mode === "riding" && r.z >= state.map.length) {
    r.mode = "finished";
    r.modeTicks = 0;
    r.finishTick = state.tick;
    state.events.push({ type: "finish", rider: r.id });
  }
}

function fly(state: RaceState, r: Rider, before: { y: number; slope: number }) {
  const ground = sample(state.map, r.z).y;
  if (r.y === 0) r.vy = before.slope * r.speed;
  const was = r.y;
  r.vy -= GRAVITY * DT;
  const h = before.y + r.y + r.vy * DT - ground;
  r.y = Math.max(0, h);
  if (was < 0.3 && r.y >= 0.3) state.events.push({ type: "jump", rider: r.id });
}

function hitProps(state: RaceState, r: Rider, oldZ: number) {
  const road = roadAt(state.map, r.z, r.x);
  if (Math.abs(r.x - road.x) < road.half || r.y > 1.5) return;
  const last = Math.floor(r.z / SEG);
  for (let i = Math.floor(oldZ / SEG) + 1; i <= last; i++) {
    if (!state.map.segments[i]?.props.some((p) => Math.abs(p.x - r.x) < 1)) continue;
    if (r.speed >= 8) { crash(state, r); return; }
    r.speed *= 0.4; // a slow bump only stops you short
    state.events.push({ type: "bump", rider: r.id });
  }
}

/** A pothole jolts whoever rides through it. */
function hitHoles(state: RaceState, r: Rider, oldZ: number, road: Road) {
  if (r.y > 0.2 || r.speed < 8) return;
  for (let i = Math.floor(oldZ / SEG) + 1; i <= Math.floor(r.z / SEG); i++) {
    if (!state.map.segments[i]?.holes?.some((h) => Math.abs(road.x + h - r.x) < 0.6)) continue;
    r.speed *= 0.86;
    r.y = 0.02; r.vy = 1.7;
    state.events.push({ type: "bump", rider: r.id, other: "hole" });
  }
}

/** A barrier turns back a rider who leans on it. One who hits it fast and square goes over. */
function hitRail(state: RaceState, r: Rider, road: Road, across: number) {
  const s = state.map.segments[Math.floor(r.z / SEG)], side = r.x < road.x ? -1 : 1;
  const walled = (s?.trench ?? 0) > 1;
  if (!s || !(s.deck || walled || (side < 0 ? s.rail : s.mirrors))) return;
  if (s.ways && !s.deck && !walled && road.x * side < 0) return; // the island has no barrier
  const limit = road.half + RAIL;
  if ((r.x - road.x) * side <= limit || (r.mode === "crashed" && Math.abs(r.vx) > 10)) return;
  if (!(s.mirrors && side > 0) && !walled && r.mode === "riding" && r.kind !== "police" && r.safeTicks === 0 && r.speed >= VAULT && across * side >= OUTWARD) {
    crash(state, r, "rail");
    Object.assign(r, { vx: side * 26, y: 0.6, vy: 5 });
    return;
  }
  r.x = road.x + side * limit;
  if (r.vx * side > 0) r.vx = 0;
  if (r.mode !== "riding") return;
  r.speed = Math.max(4, r.speed - 26 * DT);
  if (state.tick - r.lastBump < 40) return;
  r.lastBump = state.tick;
  state.events.push({ type: "bump", rider: r.id, other: "rail" });
}
