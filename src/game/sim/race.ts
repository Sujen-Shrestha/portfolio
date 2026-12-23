import { BIKES } from "../data/bikes";
import { RIVALS } from "../data/rivals";
import { rivalInput } from "./rivals";
import { stepCombat } from "./combat";
import { PATROLS, POLICE_BIKE, policeInput, stepPolice } from "./police";
import { stepRider } from "./riding";
import { hitVehicles, placeTraffic, stepTraffic } from "./traffic";
import { COUNTDOWN, type Bike, type Input, type MapDef, type RaceState, type Rider, type RiderId } from "./types";

export const IDLE: Input = { throttle: false, brake: false, steer: 0, attack: null };

export function makeRider(id: RiderId, kind: Rider["kind"], bike: Bike, z: number, x: number): Rider {
  return {
    id, kind, bike, z, x, y: 0, speed: 0, vx: 0, vy: 0, lean: 0, mode: "riding", modeTicks: 0, safeTicks: 0,
    stamina: 100, frame: 100, weapon: null, attack: null, lastHitTick: -9999, grudges: {}, finishTick: null,
  };
}

export function createRace(opts: { map: MapDef; seed: number; playerBike: Bike; rivals?: number }): RaceState {
  const riders = [makeRider("player", "player", opts.playerBike, 10, -1.5)];
  for (let i = 0; i < (opts.rivals ?? 7); i++) {
    const r = makeRider(`rival-${i}`, "rival", { ...BIKES[RIVALS[i].bike], topSpeed: 40, accel: 9 }, 14 + Math.floor(i / 2) * 5, i % 2 ? -1.8 : 1.8);
    r.weapon = RIVALS[i].weapon;
    riders.push(r);
  }
  PATROLS.forEach((z, i) => {
    const c = makeRider(`police-${i}`, "police", POLICE_BIKE, z, -5.6);
    c.weapon = "lathi";
    riders.push(c);
  });
  const state: RaceState = {
    tick: 0, rng: opts.seed | 0, map: opts.map, riders, vehicles: [],
    heat: 0, unseenTicks: 0, lastOffence: 0, pursuers: [], busts: {}, roadblock: null, phase: "countdown", events: [],
  };
  placeTraffic(state);
  return state;
}

/** Advance the race by one tick (1/60 s). */
export function step(state: RaceState, inputs: Record<RiderId, Input>): void {
  state.events = [];
  state.tick++;
  if (state.phase === "countdown") {
    if (state.tick >= COUNTDOWN) state.phase = "racing";
    return;
  }
  const all: Record<RiderId, Input> = { ...inputs };
  for (const r of state.riders) {
    if (r.kind === "player" || all[r.id]) continue;
    all[r.id] = r.mode !== "riding" ? IDLE : r.kind === "police" ? policeInput(state, r) : rivalInput(state, r);
  }
  stepTraffic(state);
  stepCombat(state, all);
  for (const r of state.riders) stepRider(state, r, all[r.id] ?? IDLE);
  bump(state);
  hitVehicles(state);
  stepPolice(state);
  const p = state.riders[0];
  if (p.mode === "finished" || p.mode === "busted" || p.mode === "wrecked") state.phase = "over";
}

/** Riders jostle rather than overlap. */
function bump(state: RaceState) {
  const rs = state.riders;
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      const dx = b.x - a.x;
      if (a.mode !== "riding" || b.mode !== "riding" || Math.abs(b.z - a.z) > 1.7 || Math.abs(dx) > 0.8) continue;
      const push = (0.8 - Math.abs(dx)) * 0.1 * (dx >= 0 ? 1 : -1);
      a.x -= push;
      b.x += push;
    }
  }
}

/** 1 for the leader. Police do not count. */
export function position(state: RaceState, id: RiderId): number {
  const me = state.riders.find((r) => r.id === id)!;
  const ahead = (o: Rider) =>
    me.finishTick !== null ? o.finishTick !== null && o.finishTick < me.finishTick : o.finishTick !== null || o.z > me.z;
  return 1 + state.riders.filter((o) => o !== me && o.kind !== "police" && ahead(o)).length;
}
