import { BIKES } from "../data/bikes";
import { RULES, type Difficulty, type Rules } from "../data/difficulty";
import { RIVALS } from "../data/rivals";
import { rivalInput } from "./rivals";
import { stepCombat } from "./combat";
import { PATROLS, POLICE_BIKE, policeInput, stepPolice } from "./police";
import { freshTrack, peopleIn, trackOf } from "./people";
import { crash, STEER_SPEED, stepRider, TUMBLE } from "./riding";
import { hitVehicles, nearMiss, placeTraffic, stepTraffic } from "./traffic";
import { placeProwlers, stepProwlers } from "./prowlers";
import { roadAt } from "./track";
import { showersFor, stepWeather } from "./weather";
import { next } from "./rng";
import { COUNTDOWN, TICKS, type Bike, type Input, type MapDef, type RaceState, type Rider, type RiderId } from "./types";

export const IDLE: Input = { throttle: false, brake: false, steer: 0, attack: null };

export function makeRider(id: RiderId, kind: Rider["kind"], bike: Bike, z: number, x: number): Rider {
  return {
    id, kind, bike, z, x, y: 0, speed: 0, vx: 0, vy: 0, lean: 0, slide: 0, slip: 0, signal: 0, signalAge: 0, signalHold: 0, braking: 0, mode: "riding", modeTicks: 0, safeTicks: 0,
    stamina: 100, frame: 100, weapon: null, attack: null, lastHitTick: -9999, lastHitBy: null, lastBump: -9999, fallen: null, starting: 0, cheerTicks: 0, cheerFor: null, target: null, huntTicks: 0, grudges: {}, finishTick: null,
  };
}

export function createRace(opts: { map: MapDef; seed: number; playerBike: Bike; rivals?: number; level?: Difficulty; rules?: Rules; /** Several riding together, each as one of the characters. */ people?: { look: string }[] }): RaceState {
  const level = opts.level ?? "normal", rules = opts.rules ?? RULES[level];
  const spot = (i: number): [number, number] => (i ? [14 + Math.floor((i - 1) / 2) * 5, i % 2 ? 1.8 : -1.8] : [10, -1.5]), { people } = opts;
  const riders = people ? people.map((p, i) => makeRider(`person-${p.look}`, "player", opts.playerBike, ...spot(i))) : [makeRider("player", "player", opts.playerBike, ...spot(0))];
  // The computer rides whoever nobody has picked.
  const free = RIVALS.map((_, i) => i).filter((i) => !people?.some((p) => p.look === RIVALS[i].look));
  for (const i of free.slice(0, Math.min(opts.rivals ?? 7, 8 - riders.length))) {
    const r = makeRider(`rival-${i}`, "rival", { ...BIKES[RIVALS[i].bike], topSpeed: 40, accel: 9 }, ...spot(riders.length));
    r.weapon = RIVALS[i].weapon;
    riders.push(r);
  }
  // A lone officer waits a little way in.
  const patrols = opts.map.patrols ?? PATROLS;
  (rules.officers === 1 ? [patrols[1]] : patrols.slice(0, rules.officers)).forEach((z, i) => {
    const c = makeRider(`police-${i}`, "police", POLICE_BIKE, z, -(roadAt(opts.map, z, -1).half + 0.6));
    c.weapon = "lathi";
    riders.push(c);
  });
  const state: RaceState = {
    tick: 0, rng: opts.seed | 0, map: opts.map, level, rules, riders, vehicles: [], prowlers: [],
    ...freshTrack(), people: people ? Object.fromEntries(riders.filter((r) => r.kind === "player").map((r) => [r.id, freshTrack()])) : null, endsAt: null, busts: {}, roadblock: null, slides: [], rain: 0, wet: 0, showers: opts.map.rain ? showersFor(opts.seed) : [], phase: "countdown", events: [],
  };
  placeTraffic(state);
  placeProwlers(state);
  // One slope gives way for certain; any others might.
  const spots = opts.map.slides ?? [];
  if (spots.length) { const sure = Math.floor(next(state) * spots.length); state.slides = spots.filter((_, i) => i === sure || next(state) < 0.4); }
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
    if (all[r.id] || (r.kind === "player" && !state.people)) continue; // together, the computer rides for whoever has gone quiet
    all[r.id] = r.mode !== "riding" ? IDLE : r.kind === "police" ? policeInput(state, r) : rivalInput(state, r);
  }
  stepWeather(state);
  stepTraffic(state);
  stepCombat(state, all);
  for (const r of state.riders) stepRider(state, r, all[r.id] ?? IDLE);
  bump(state);
  hitVehicles(state);
  nearMiss(state);
  stepProwlers(state);
  trample(state);
  stepPolice(state);
  const people = peopleIn(state), contest = !state.map.gate && (people.length > 1 || state.riders.some((r) => r.kind === "rival"));
  for (const p of people) {
    const t = trackOf(state, p), first = position(state, p.id) === 1;
    if (first !== t.leading && contest) state.events.push({ type: first ? "lead" : "lostlead", rider: p.id });
    t.leading = first;
    if (state.people && (p.mode === "wrecked" || p.mode === "busted") && p.modeTicks >= OUT) comeBack(state, p);
  }
  if (ended(state, people)) state.phase = "over";
}

const OUT = 8 * TICKS, LAST_CALL = 90 * TICKS; // how long a mishap costs when riding together, and how long the rest have once someone is home
/** Alone, any end is the end. Together, it is when all are home, or time is up for the rest. */
function ended(state: RaceState, people: Rider[]): boolean {
  if (!state.people) return people[0].mode === "finished" || people[0].mode === "busted" || people[0].mode === "wrecked";
  if (state.endsAt === null && people.some((p) => p.mode === "finished")) state.endsAt = state.tick + LAST_CALL;
  return people.every((p) => p.mode === "finished") || (state.endsAt !== null && state.tick >= state.endsAt);
}
/** Back on the tarmac where they left it, with a bike that works and the police off their backs. */
function comeBack(state: RaceState, p: Rider) {
  const road = roadAt(state.map, p.z, p.x);
  Object.assign(p, { mode: "riding", modeTicks: 0, starting: 0, fallen: null, attack: null, x: road.x - road.half * 0.4, y: 0, speed: 0, vx: 0, vy: 0, lean: 0, slide: 0, slip: 0, frame: 100, stamina: 100, safeTicks: 3 * TICKS });
  Object.assign(trackOf(state, p), { heat: 0, pursuers: [], arresting: null, mercyUntil: state.tick + Math.max(3 * TICKS, state.rules.mercy) });
  state.busts[p.id] = 0;
  state.events.push({ type: "start", rider: p.id });
}

const SLAM = 12; // sideways closing speed, m/s, that throws a rider off outright
/** Riders jostle, swerve into each other, and pile into anyone much slower. */
function bump(state: RaceState) {
  const rs = state.riders;
  const lateral = (r: Rider) => r.lean * STEER_SPEED * Math.min(1, r.speed / 12) + r.vx;
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      const dx = b.x - a.x, side = dx >= 0 ? 1 : -1;
      if (a.mode !== "riding" || b.mode !== "riding" || Math.abs(b.z - a.z) > 1.7 || Math.abs(dx) > 0.8 || Math.abs(a.y - b.y) > 1.2) continue;
      const push = (0.8 - Math.abs(dx)) * 0.1 * side;
      a.x -= push;
      b.x += push;
      if (a.safeTicks > 0 || b.safeTicks > 0) continue;

      const rear = a.z < b.z ? a : b, front = rear === a ? b : a, closing = rear.speed - front.speed;
      if (closing > 9 && Math.abs(dx) < 0.7) {
        front.stamina = Math.max(5, front.stamina - 20);
        Object.assign(front, { lastHitTick: state.tick, lastHitBy: rear.id });
        // An officer who misjudges it has only themselves to blame.
        crash(state, rear, rear.kind === "police" ? undefined : front.id);
        if (closing > 18) crash(state, front, rear.id);
        continue;
      }
      if (closing > 5 && Math.abs(dx) < 0.7 && state.tick - Math.max(a.lastBump, b.lastBump) >= 40) { // not hard enough to fall
        a.lastBump = b.lastBump = state.tick;
        rear.speed -= closing * 0.5;
        front.speed += closing * 0.35;
        state.events.push({ type: "bump", rider: rear.id, other: front.id });
        continue;
      }
      const la = lateral(a) * side, lb = lateral(b) * side; // both measured toward b
      if (la - lb < 5 || state.tick - Math.max(a.lastBump, b.lastBump) < 40) continue;
      const from = Math.abs(la) > Math.abs(lb) ? a : b, hit = from === a ? b : a;
      a.lastBump = b.lastBump = state.tick;
      const force = la - lb;
      hit.stamina = Math.max(0, hit.stamina - Math.round(force * 1.6));
      hit.vx += (hit === b ? side : -side) * 3.2;
      Object.assign(hit, { lastHitTick: state.tick, lastHitBy: from.id });
      hit.grudges[from.id] = (hit.grudges[from.id] ?? 0) + 0.5;
      state.events.push({ type: "bump", rider: from.id, other: hit.id });
      if (hit.stamina === 0 || force >= SLAM) crash(state, hit, from.id);
    }
  }
  // Bikes lying in the road jolt whoever rides over them, like a pothole. Officers are trained to miss them.
  for (const r of rs) {
    if (r.mode !== "riding" || r.kind === "police" || r.safeTicks > 0 || r.y > 0.3 || r.speed < 8 || state.tick - r.lastBump < 40) continue;
    if (!rs.some((o) => o !== r && o.fallen && o.fallen.y < 1 && Math.abs(o.fallen.z - r.z) < 1.1 && Math.abs(o.fallen.x - r.x) < 0.75)) continue;
    r.speed *= 0.86;
    r.y = 0.02; r.vy = 2.6;
    r.lastBump = state.tick;
    state.events.push({ type: "bump", rider: r.id, other: "wreck" });
  }
}

const TRAMPLE = 35; // stamina lost under someone's wheels: two or three times is the end of the race
/** Off the bike, a person can be run down by anyone but the police who does not swerve in time, and any rival by a person. */
function trample(state: RaceState) {
  for (const o of state.riders) if (o.kind === "player") runDown(state, o, (r) => r !== o && r.kind !== "police"); else if (o.kind === "rival") runDown(state, o, (r) => r.kind === "player");
}
function runDown(state: RaceState, p: Rider, by: (r: Rider) => boolean) {
  if (p.mode !== "crashed" || p.modeTicks < TUMBLE) return; // no kicking someone already down
  const r = state.riders.find((o) => by(o) && o.mode === "riding" && o.speed > 10 && o.y < 1 && Math.abs(o.z - p.z) < 1.2 && Math.abs(o.x - p.x) < 0.75);
  if (!r) return;
  p.stamina = Math.max(0, p.stamina - TRAMPLE);
  Object.assign(p, { modeTicks: 0, starting: 0, y: 0.31, vy: 3.5, speed: r.speed * 0.45, vx: (p.x >= r.x ? 1 : -1) * 3, lastHitTick: state.tick, lastHitBy: r.id });
  if (p.kind === "rival") p.grudges[r.id] = (p.grudges[r.id] ?? 0) + 1;
  r.speed *= 0.8;
  state.events.push({ type: "trample", rider: r.id, other: p.id });
  if (p.stamina === 0) p.mode = "wrecked";
}

/** 1 for the leader. Police do not count. */
export function position(state: RaceState, id: RiderId): number {
  const me = state.riders.find((r) => r.id === id)!;
  const ahead = (o: Rider) =>
    me.finishTick !== null ? o.finishTick !== null && o.finishTick < me.finishTick : o.finishTick !== null || o.z > me.z;
  return 1 + state.riders.filter((o) => o !== me && o.kind !== "police" && ahead(o)).length;
}
