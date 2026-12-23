import { sample } from "./track";
import { DT, ROAD_HALF, SEG, type Input, type RaceState, type Rider } from "./types";

const GRAVITY = 12;
export const STEER_SPEED = 7.5; // m/s sideways at full lean
export const BEND_PUSH = 0.62;
const BRAKE = 22;
const OFFROAD = 0.4;
export const CRASH_TICKS = 150;
const SAFE_TICKS = 90;

export function crash(state: RaceState, r: Rider, other?: string) {
  if (r.mode !== "riding" || r.safeTicks > 0) return;
  r.mode = "crashed";
  r.modeTicks = 0;
  r.attack = null;
  r.frame = Math.max(0, Math.round((r.frame - 20 / r.bike.toughness) * 100) / 100);
  state.events.push({ type: "crash", rider: r.id, other });
  if (r.frame === 0) r.mode = "wrecked";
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
  const riding = r.mode === "riding";
  const oldZ = r.z;

  if (riding) {
    const steer = Math.max(-1, Math.min(1, input.steer));
    r.lean += (steer - r.lean) * 0.16;
    if (r.y < 0.1) {
      const offroad = Math.abs(r.x) > ROAD_HALF;
      const here = sample(state.map, r.z);
      const gravel = here.surface === "gravel" ? 0.92 : 1;
      const top = r.bike.topSpeed * (offroad ? OFFROAD : slipstream(state, r) * gravel);
      if (input.brake) r.speed -= BRAKE * DT;
      else if (r.speed > top) r.speed = Math.max(top, r.speed - (offroad ? 20 : 4) * DT);
      else if (input.throttle) r.speed = Math.min(top, r.speed + r.bike.accel * (1 - (r.speed / top) ** 2) * DT);
      else r.speed -= 3 * DT;
      r.speed = Math.max(0, r.speed);
      const push = (-here.curve * r.speed * r.speed * BEND_PUSH) / r.bike.grip;
      r.x += (r.lean * STEER_SPEED * r.bike.grip * Math.min(1, r.speed / 12) + push) * DT;
    }
  } else if (r.mode === "finished") {
    r.speed = Math.max(0, r.speed - 7 * DT);
    r.x *= 0.995;
  } else {
    r.speed = Math.max(0, r.speed - 26 * DT);
  }

  r.x += r.vx * DT;
  r.vx *= 1 - 3 * DT;
  if (Math.abs(r.vx) < 0.01) r.vx = 0;
  r.x = Math.max(-18, Math.min(18, r.x));
  const before = sample(state.map, r.z);
  r.z += r.speed * DT;
  fly(state, r, before);
  if (riding) hitProps(state, r, oldZ);

  const lake = state.map.segments[Math.floor(r.z / SEG)]?.lake;
  if (lake !== undefined && r.x < -lake && (r.mode === "riding" || r.mode === "crashed")) {
    Object.assign(r, { mode: "wrecked", modeTicks: 0, frame: 0, attack: null, speed: 0, vx: 0 });
    state.events.push({ type: "splash", rider: r.id });
    return;
  }

  if (r.mode === "crashed" && r.modeTicks >= CRASH_TICKS) {
    r.mode = "riding";
    r.modeTicks = 0;
    r.safeTicks = SAFE_TICKS;
    r.stamina = Math.max(60, r.stamina);
    r.speed = 0;
    r.lean = r.vx = 0;
    r.x = Math.max(-4, Math.min(4, r.x));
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
  if (Math.abs(r.x) < ROAD_HALF || r.y > 1.5) return;
  const last = Math.floor(r.z / SEG);
  for (let i = Math.floor(oldZ / SEG) + 1; i <= last; i++) {
    if (state.map.segments[i]?.props.some((p) => Math.abs(p.x - r.x) < 1)) crash(state, r);
  }
}
