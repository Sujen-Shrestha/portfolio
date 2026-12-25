import { peopleIn, trackOf } from "./people";
import { crash } from "./riding";
import { next } from "./rng";
import { forkNear, OPENS, roadAt } from "./track";
import { DT, halfOf, type Fork, type MapDef, type RaceState, type Rider, type Vehicle, type VehicleKind } from "./types";

const SIZE: Record<VehicleKind, { w: number; l: number }> = {
  microbus: { w: 2, l: 4.8 }, micro: { w: 1.9, l: 5.2 }, bus: { w: 2.5, l: 9.5 }, coach: { w: 2.5, l: 10.5 }, jeep: { w: 1.9, l: 4.2 }, truck: { w: 2.4, l: 7 }, tempo: { w: 1.5, l: 3 }, taxi: { w: 1.7, l: 3.8 },
  tractor: { w: 1.9, l: 4 }, cow: { w: 1.1, l: 2.2 }, pedestrian: { w: 0.6, l: 0.6 }, rock: { w: 1.9, l: 1.9 },
};
const MIX: VehicleKind[] = ["micro", "taxi", "truck", "bus", "tempo", "microbus", "coach", "taxi", "jeep", "micro", "tractor", "bus", "truck"];
const LANES = [0.25, 0.72], SINGLE = 0.54; // lane centres, as fractions of half the road
const CRUISE = 13, OVERTAKE = 4; // m/s, and the extra while out in the middle
const WARN = 50, SWERVE = 120; // ticks of indicating, then of moving across
const CLEAR = 85; // metres around the player where nothing may appear

/** Fill the whole route at the start; vehicles then circulate, so none pop into view. */
export function placeTraffic(state: RaceState) {
  const end = state.map.length + 300;
  let id = 1;
  const add = (kind: VehicleKind, z: number, x: number, speed: number) => { const v: Vehicle = { id: id++, kind, z, x, speed, ...SIZE[kind], from: undefined, aim: undefined, turn: undefined, wait: undefined, way: undefined, lane: undefined, y: undefined, look: undefined }; state.vehicles.push(v); return v; };
  const half = halfOf(state.map), { mix, gap, cows } = state.map.traffic ?? { mix: MIX, gap: 1, cows: 1 }, spread = state.rules.spread * gap, herd = state.rules.spread / cows;
  const dug = (z: number) => !!state.map.segments[Math.floor(z / 5)]?.trench; // no place to be on foot
  // Two lanes each way on a highway, one on a city street.
  const share = () => (half >= 6 ? LANES[next(state) < 0.5 ? 0 : 1] : SINGLE);
  const drive = (z: number, dir: number) => {
    const kind = pick(), at = dir * share(), v = add(kind, z, 0, -13 * dir), f = forkNear(state.map, z);
    if (f) { v.lane = at; v.way = wayOf(f, v); }
    v.x = f ? along(state.map, f, z, at, v.way!) : roadAt(state.map, z, at).half * at;
  };
  const pick = () => mix[Math.floor(next(state) * mix.length)];
  // Traffic keeps left, so the right-hand lane is oncoming.
  for (let z = 190; z < end; z += spread * (130 + next(state) * 120)) drive(z, -1);
  for (let z = 260; z < end; z += spread * (150 + next(state) * 140)) drive(z, 1);
  for (let z = 700; z < end; z += herd * (500 + next(state) * 500)) { const mid = next(state) < 0.5, road = roadAt(state.map, z, 1); if (!dug(z)) add("cow", z, road.x + (mid ? 0 : road.half - 0.4), 0); }
  for (let z = 150; z < end; z += 90 + next(state) * 160) { const side = next(state) < 0.5 ? -1 : 1, road = roadAt(state.map, z, side); if (!dug(z)) add("pedestrian", z, road.x + side * (road.half + next(state) * (state.map.segments[Math.floor(z / 5)]?.deck ? 0.3 : 1)), 0); }
  // Dogs asleep in the street take less room than a cow.
  for (const v of state.vehicles) if (v.kind === "cow" && state.map.animals?.[v.id % state.map.animals.length].startsWith("dog")) Object.assign(v, { w: 0.6, l: 1, home: v.x });
  herds(state, add);
  // The wild ones keep to the forest way.
  for (const f of state.map.forks ?? []) for (const side of [-1, 1]) {
    const { beasts } = side < 0 ? f.left : f.right;
    if (beasts) for (let z = f.from + 190, k = 0; z < f.to - 120; z += herd * cows * (130 + next(state) * 110), k++) { const road = roadAt(state.map, z, side), v = add("cow", z, road.x + (next(state) * 2 - 1) * (road.half - 1), 0); v.look = beasts[k % beasts.length]; if (v.look === "elephant") Object.assign(v, { w: 1.8, l: 3 }); }
  }
}

/** Goats, a few at a time, spread over one side of the road so that the other stays open. */
function herds(state: RaceState, add: (kind: VehicleKind, z: number, x: number, speed: number) => Vehicle) {
  const g = state.map.goats, map = state.map, dice = { rng: state.rng ^ 0x60a7 };
  if (!g) return;
  const poor = (z: number) => { const s = map.segments[Math.floor(z / 5)]; return !s || s.deck || s.trench || s.mirrors || forkNear(map, z) || map.slides?.some((q) => Math.abs(q - z) < 120) || g.skip?.some(([a, b]) => z > a && z < b); };
  for (let z = 450 + next(dice) * 250; z < map.length - 150; z += g.every * (0.7 + next(dice) * 0.6)) {
    if ([-15, 0, 15].some((d) => poor(z + d))) continue;
    const side = next(dice) < 0.5 ? -1 : 1, n = 3 + Math.floor(next(dice) * 3), { x, half } = roadAt(map, z, 0);
    for (let k = 0; k < n; k++) {
      const v = add("cow", z + (k - n / 2) * 2.1 + next(dice), x + side * half * (0.22 + ((k * 0.37 + next(dice) * 0.2) % 0.85)), 0);
      Object.assign(v, { look: `goat${Math.floor(next(dice) * 3)}${next(dice) < 0.35 ? "-graze" : ""}`, w: 0.6, l: 1.1, home: v.x });
    }
  }
}

/** Goats and dogs step out of the way of traffic, never of bikes, and amble back. */
function stepAside(v: Vehicle, moving: Vehicle[]) {
  for (const o of moving) {
    if (Math.abs(o.x - v.x) > o.w / 2 + 0.7) continue;
    const gap = (v.z - o.z) * Math.sign(o.speed);
    if (gap < -o.l / 2 - 1 || gap > 16) continue;
    v.x += (v.x >= o.x ? 1 : -1) * 3 * DT;
    return;
  }
  const d = v.home! - v.x;
  if (Math.abs(d) > 0.05 && !moving.some((o) => Math.abs(o.z - v.z) < 22 && Math.abs(o.x - v.home!) < o.w / 2 + 1)) v.x += Math.sign(d) * 0.8 * DT;
}

export function stepTraffic(state: RaceState) {
  const end = state.map.length + 300;
  const people = peopleIn(state), clear = (z: number) => people.every((p) => Math.abs(z - p.z) > CLEAR), fallen = state.vehicles.some((v) => v.kind === "rock");
  comeDown(state);
  const moving = state.vehicles.filter((v) => v.speed);
  for (const v of state.vehicles) {
    if (v.kind === "pedestrian") { dodge(state, v); continue; }
    if (v.kind === "rock") { roll(v); continue; }
    if (v.home !== undefined) { stepAside(v, moving); continue; }
    if (inTheWay(state, v, fallen)) continue;
    const was = v.z;
    if (v.speed && v.lane === undefined) changeLane(state, v);
    v.z += v.speed * DT;
    if (v.speed) follow(state.map, v, was);
    if (v.speed > 0 && fallen) squeeze(state, v);
    if (v.speed > 0 && v.z > end && clear(0)) v.z = 0;
    else if (v.speed < 0 && v.z < 0 && clear(end)) v.z = end;
  }
}

/** Big vehicles take the wider way; now and then a small one tries the other. */
const wayOf = (f: Fork, v: Vehicle): -1 | 1 => { const wide = f.left.half > f.right.half ? -1 : 1; return v.w < 2.2 && v.id % 3 === 0 ? (-wide as -1 | 1) : wide; };
/** Where a driver holding this place across the road belongs, before, on and after a fork. */
function along(map: MapDef, f: Fork, z: number, lane: number, way: -1 | 1) {
  const { half } = way < 0 ? f.left : f.right, mine = half >= 6 ? lane : Math.sign(lane) * SINGLE;
  if (z >= f.from && z < f.to) { const r = roadAt(map, z, way); return r.x + mine * r.half; }
  const t = Math.min(1, (z < f.from ? f.from - z : z - f.to) / OPENS), k = t * t * (3 - 2 * t);
  return (way + mine) * half * (1 - k) + lane * halfOf(map) * k;
}
/** Keep to the lane as the road widens, narrows and divides. */
function follow(map: MapDef, v: Vehicle, was: number) {
  const f = map.forks && forkNear(map, v.z);
  if (f) {
    if (v.lane === undefined) { v.lane = v.x / halfOf(map); v.way = wayOf(f, v); v.aim = v.from = v.turn = undefined; }
    v.x = along(map, f, v.z, v.lane, v.way!);
    return;
  }
  if (v.lane !== undefined) v.lane = v.way = undefined;
  const a = map.segments[Math.max(0, Math.floor(was / 5))]?.half, b = map.segments[Math.max(0, Math.floor(v.z / 5))]?.half;
  if (a === undefined && b === undefined) return;
  const k = roadAt(map, v.z, v.x).half / roadAt(map, was, v.x).half;
  v.x *= k;
  if (v.aim !== undefined) { v.aim *= k; v.from! *= k; }
}

const NEAR = 230, ROLL = 75; // metres ahead of the player at which a slide starts, and ticks each rock takes to come down
/** The hillside gives way ahead of the player, and buries all but the left of the road. */
function comeDown(state: RaceState) {
  const z = state.slides[0];
  if (z === undefined) return;
  const p = peopleIn(state).reduce((a, b) => (b.z > a.z ? b : a)); // whoever is furthest on
  if (p.z < z - NEAR) return;
  state.slides = state.slides.slice(1);
  if (p.z > z - 90) return; // too close to be fair
  const { half } = roadAt(state.map, z, 0), last = Math.max(...state.vehicles.map((v) => v.id), 0);
  for (let i = 0; i < 9; i++) {
    const w = 1.5 + next(state) * 0.8, aim = -half + 3.4 + w / 2 + (i / 8) * (half * 2 - 3.6);
    state.vehicles.push({ id: last + 1 + i, kind: "rock", z: z + (next(state) - 0.5) * 30, x: half + 16, speed: 0, w, l: w, from: half + 12 + next(state) * 6, aim, turn: -Math.floor(next(state) * 70), wait: undefined, way: undefined, lane: undefined, y: 15, look: undefined });
  }
  state.events.push({ type: "slide", rider: p.id });
}
function roll(v: Vehicle) {
  if (v.aim === undefined) return;
  const t = Math.max(0, ++v.turn!) / ROLL;
  v.x = v.from! + (v.aim - v.from!) * t;
  v.y = 15 * (1 - t) * Math.abs(Math.cos(t * 7)); // bounding down the slope
  if (t >= 1) { v.x = v.aim; v.y = 0; v.aim = v.from = v.turn = undefined; }
}
/** Drivers on our side edge past fallen rock along the left. */
function squeeze(state: RaceState, v: Vehicle) {
  if (!state.vehicles.some((r) => r.kind === "rock" && r.z > v.z - 10 && r.z < v.z + 80)) return;
  v.aim = v.from = v.turn = undefined;
  v.wait = 200;
  const x = -roadAt(state.map, v.z, v.x).half + 0.35 + v.w / 2;
  v.x += Math.max(-1.6 * DT, Math.min(1.6 * DT, x - v.x));
}

/** Drivers wander between the lanes on their own side; where there is only one, they pull out to the middle for a while. */
function changeLane(state: RaceState, v: Vehicle) {
  if (v.aim === undefined && v.wait !== undefined && --v.wait > 0) return;
  const { half } = roadAt(state.map, v.z, v.x), side = v.speed > 0 ? -1 : 1, wide = halfOf(state.map) >= 6;
  const lanes = wide ? LANES.map((f) => side * half * f) : [side * half * SINGLE, 0];
  if (v.aim === undefined) {
    if (v.wait === undefined) { v.wait = 120 + Math.floor(next(state) * 480); return; }
    const aim = Math.abs(v.x - lanes[0]) < Math.abs(v.x - lanes[1]) ? lanes[1] : lanes[0];
    if (roomFor(state, v, aim)) Object.assign(v, { from: v.x, aim, turn: -WARN });
    else v.wait = 30;
    return;
  }
  const aim = v.aim, from = v.from!, out = aim === lanes[1];
  const stop = (wait: number) => { v.wait = wait; v.aim = v.from = v.turn = undefined; };
  if (v.turn! < 0) {
    if (++v.turn! === 0 && !roomFor(state, v, aim)) stop(60);
    return;
  }
  // Someone slipped alongside: hold still until they are past.
  if (state.riders.some((r) => r.mode !== "finished" && Math.abs(r.z - v.z) < v.l / 2 + 1.5 && inPath(v, aim, r.x, 0.6))) return;
  const t = ++v.turn! / SWERVE, k = t * t * (3 - 2 * t);
  v.x = from + (aim - from) * k;
  if (!wide) v.speed = -side * (CRUISE + OVERTAKE * (out ? k : 1 - k));
  if (t >= 1) { v.x = aim; stop(!wide && out ? 90 + Math.floor(next(state) * 90) : 240 + Math.floor(next(state) * 480)); }
}

/** Whether something at x, reaching this far to each side, lies where the vehicle is about to go. */
function inPath(v: Vehicle, aim: number, x: number, reach: number) {
  const d = Math.sign(aim - v.x), edge = Math.abs(aim - v.x) + v.w / 2 + reach, off = (x - v.x) * d;
  return off > 0 && off < edge;
}
/** Room to change lanes: nobody will be alongside, or be met there, before the move is over. */
function roomFor(state: RaceState, v: Vehicle, aim: number) {
  const meets = (z: number, speed: number, reach: number, seconds: number) => {
    const gap = z - v.z, later = gap + (speed - v.speed) * seconds;
    return Math.min(gap, later) < reach && Math.max(gap, later) > -reach;
  };
  return !state.riders.some((r) => r.mode !== "finished" && inPath(v, aim, r.x, 0.6) && meets(r.z, r.speed, v.l / 2 + 4, 3))
    && !state.vehicles.some((o) => o !== v && o.kind !== "pedestrian" && (inPath(v, aim, o.x, o.w / 2 + 0.2) || (o.aim !== undefined && inPath(v, aim, o.aim, o.w / 2 + 0.2))) && meets(o.z, o.speed, (v.l + o.l) / 2 + 4, 7));
}

/** Drivers stop for a fallen rider or bike just ahead, and hang back behind the player setting off. */
function inTheWay(state: RaceState, v: Vehicle, fallen: boolean) {
  if (!v.speed) return false;
  const dir = Math.sign(v.speed);
  const near = (o: { z: number; x: number }) => { const gap = (o.z - v.z) * dir - v.l / 2; return gap > 0.5 && gap < 7 && Math.abs(o.x - v.x) < v.w / 2 + 0.8; };
  // Rock across the lane, or a queue already waiting behind it.
  if (fallen && state.vehicles.some((o) => { if (o === v || (o.kind !== "rock" && !(o.stuck && o.speed * dir > 0))) return false; const gap = (o.z - v.z) * dir - (v.l + o.l) / 2; return gap > -1 && gap < (o.kind === "rock" ? 9 : 3) && Math.abs((o.aim ?? o.x) - v.x) < (v.w + o.w) / 2 - 0.1; })) return (v.stuck = true);
  v.stuck = false;
  if (dir > 0 && peopleIn(state).some((p) => p.mode === "riding" && p.speed < v.speed && near(p))) return true;
  return state.riders.some((r) => r.mode === "crashed" && (near(r) || (r.fallen !== null && near(r.fallen))));
}

const WARNING = 3; // seconds before they would meet
/** Whether an oncoming driver is flashing their lights: the player is where they are, or where they are about to be. */
export function flashing(state: RaceState, v: Vehicle): boolean {
  const p = state.riders[0], gap = v.z - p.z - v.l / 2;
  if (v.speed >= 0 || p.mode !== "riding" || gap < 0 || gap > (p.speed - v.speed) * WARNING) return false;
  const near = (x: number) => Math.abs(x - p.x) < v.w / 2 + 0.85;
  return near(v.x) || (v.aim !== undefined && near(v.aim));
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
const touching = (r: Rider, o: Vehicle) => o.kind !== "pedestrian" && (o.y ?? 0) < 1.6 && Math.abs(o.x - r.x) < o.w / 2 + 0.35 && Math.abs(o.z - r.z) < o.l / 2 + 0.9;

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

/** The player falls to heavy vehicles hit hard enough, once each. Anything else costs speed and a scrape. One already passed only nudges them aside. */
function meetTraffic(state: RaceState, p: Rider) {
  const t = trackOf(state, p), last = state.vehicles.find((v) => v.id === t.shoving);
  if (!last || Math.abs(last.z - p.z) > last.l / 2 + 2) t.shoving = null;
  if (state.tick < t.mercyUntil) return;
  const v = state.vehicles.find((o) => o.z >= p.z && touching(p, o));
  if (!v) {
    const behind = state.vehicles.find((o) => touching(p, o));
    if (behind) p.x += p.x >= behind.x ? SHOVE : -SHOVE;
    return;
  }
  const impact = Math.abs(p.speed - v.speed), rules = state.rules;
  if (v.id !== t.shoving && impact >= rules.knockAt && (v.kind === "rock" || rules.knocks.includes(v.kind)) && !t.knocked.includes(v.id)) {
    t.knocked.push(v.id);
    crash(state, p, `vehicle-${v.id}`);
    return;
  }
  p.x += p.x >= v.x ? SHOVE : -SHOVE;
  if (v.id === t.shoving) return;
  t.shoving = v.id;
  p.speed *= 1 - Math.min(0.4, impact * 0.025);
  state.events.push({ type: "bump", rider: p.id, other: `vehicle-${v.id}` });
}

/** Tells of a vehicle passed at speed with barely a hand's width to spare, once it is safely behind. */
export function nearMiss(state: RaceState) {
  for (const p of peopleIn(state)) squeezePast(state, p);
}
function squeezePast(state: RaceState, p: Rider) {
  const t = trackOf(state, p);
  if (p.mode !== "riding" || p.safeTicks > 0 || state.tick < t.mercyUntil) { t.brush = null; return; }
  const beside = (v: Vehicle) => Math.abs(v.z - p.z) < v.l / 2 + 0.9;
  const last = state.vehicles.find((v) => v.id === t.brush);
  if (last && last.id === t.shoving) t.brush = null; // touched after all
  else if (last) {
    if (beside(last)) return;
    t.brush = null;
    state.events.push({ type: "nearmiss", rider: p.id, other: `vehicle-${last.id}` });
  }
  const v = state.vehicles.find((o) => o.kind !== "pedestrian" && o.kind !== "rock" && o.id !== t.shoving && p.y < 1 && beside(o) && Math.abs(o.x - p.x) < o.w / 2 + 1.1 && Math.abs(p.speed - o.speed) > 12);
  t.brush = v?.id ?? null;
}
