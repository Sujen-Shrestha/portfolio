import { BIKES } from "../data/bikes";
import type { Difficulty } from "../data/difficulty";
import { mapById } from "../data/maps";
import { createRace } from "../sim/race";
import { trackOf } from "../sim/people";
import { DT, type AttackKind, type Prowler, type RaceState, type Rider, type RiderId, type SimEvent, type Vehicle, type VehicleKind, type Weapon } from "../sim/types";

/** All that is needed to build the same race on both sides. */
export type Setup = { seed: number; road: string; level: Difficulty; rivals: boolean; people: { look: string }[] };
type Value = number | string | null;
/** Who, which fields changed (one bit each), and their new values. */
type Row = Value[];
export type Packed = {
  t: number;
  /** Riders, their loose bikes, vehicles and animals; the last three by number, with those out of sight listed in `g`. */
  r?: Row[]; f?: Row[]; v?: Row[]; b?: Row[]; g?: { f?: number[]; v?: number[]; b?: number[] };
  /** Your own police record, and what holds for the whole race. */
  me?: [number, number[], number | null, number, boolean]; w?: [string, number | null, [number, number] | null, number, number, number];
  e?: [string, RiderId, RiderId | null, AttackKind | null][];
};
/** What one browser is known to have been told. Connections deliver in order, so only changes need sending. */
export type Memory = { t: number; n: number; r: Map<number, Value[]>; f: Map<number, Value[]>; v: Map<number, Value[]>; b: Map<number, Value[]>; at: Map<number, number>; me: string; w: string };
export const freshMemory = (): Memory => ({ t: 0, n: 0, r: new Map(), f: new Map(), v: new Map(), b: new Map(), at: new Map(), me: "", w: "" });

const AHEAD = 500, BEHIND = 150, SLOP = 0.6; // metres sent, and hundredths a value may be out before it is sent again
const FAR = 10; // riders out of sight are told of every so many packs: half a second
const MODES: Rider["mode"][] = ["riding", "crashed", "finished", "busted", "wrecked"], WEAPONS: (Weapon | null)[] = [null, "lathi", "chain", "umbrella"], BLOWS: (AttackKind | null)[] = [null, "punch", "kick", "weapon"];
const KINDS: VehicleKind[] = ["microbus", "micro", "bus", "coach", "jeep", "truck", "tempo", "taxi", "tractor", "cow", "pedestrian", "rock"], BEASTS: Prowler["kind"][] = ["dog", "tiger", "rhino"], MOODS: Prowler["mode"][] = ["wait", "run", "leap", "gone"];

/** One value of a thing, as sent and as put back. Counters travel as the tick they began or will end, which stays the same while they run. */
type Field<T> = [get: (o: T, tick: number) => Value, set: (o: T, v: never, tick: number) => void];
const cm = <T>(k: keyof T): Field<T> => [(o) => (o[k] as number) * 100, (o, v) => { (o[k] as number) = v / 100; }];
const whole = <T>(k: keyof T): Field<T> => [(o) => o[k] as number, (o, v) => { (o[k] as number) = v; }];
const since = <T>(k: keyof T): Field<T> => [(o, t) => t - (o[k] as number), (o, v, t) => { (o[k] as number) = t - v; }];
const begun = <T>(k: keyof T): Field<T> => [(o, t) => ((o[k] as number) > 0 ? t - (o[k] as number) : -1), (o, v, t) => { (o[k] as number) = v < 0 ? 0 : t - v; }];
const until = <T>(k: keyof T): Field<T> => [(o, t) => ((o[k] as number) > 0 ? t + (o[k] as number) : 0), (o, v, t) => { (o[k] as number) = Math.max(0, v - t); }];
const among = <T>(k: keyof T, list: unknown[]): Field<T> => [(o) => list.indexOf(o[k]), (o, v) => { (o[k] as unknown) = list[v]; }];

// The place along the road comes first and the speed second in each list: see `drift`.
const RIDER: Field<Rider>[] = [
  cm("z"), cm("speed"), cm("x"), cm("y"), cm("vx"), cm("vy"), cm("lean"), cm("slide"), cm("slip"), whole("signal"), since("signalAge"),
  [(r) => (r.braking > 0 ? 1 : 0), (r, v) => { r.braking = v * 8; }],
  among("mode", MODES), since("modeTicks"), until("safeTicks"), [(r) => Math.round(r.stamina), (r, v) => { r.stamina = v; }], cm("frame"), among("weapon", WEAPONS),
  [(r) => (r.attack ? BLOWS.indexOf(r.attack.kind) * r.attack.side : 0), (r, v: number) => { r.attack = v ? { kind: BLOWS[Math.abs(v)]!, side: Math.sign(v) as -1 | 1, tick: r.attack?.tick ?? 0, landed: false } : null; }],
  [(r, t) => (r.attack ? t - r.attack.tick : 0), (r, v, t) => { if (r.attack) r.attack.tick = t - v; }],
  whole("lastHitTick"), whole("lastBump"), begun("starting"), until("cheerTicks"), whole("finishTick"),
];
type Bike = NonNullable<Rider["fallen"]>;
const BIKE: Field<Bike>[] = [cm("z"), cm("speed"), cm("x"), cm("y"), cm("vx"), cm("vy")];
const VEHICLE: Field<Vehicle>[] = [
  cm("z"), cm("speed"), cm("x"), among("kind", KINDS), cm("w"), cm("l"),
  [(v) => (v.y === undefined ? null : v.y * 100), (o, v: number | null) => { o.y = v === null ? undefined : v / 100; }],
  [(v) => (v.aim === undefined ? null : v.aim * 100), (o, v: number | null) => { o.aim = v === null ? undefined : v / 100; }],
  [(v) => v.look ?? null, (o, v: string | null) => { o.look = v ?? undefined; }],
  [(v) => (v.stuck ? 1 : 0), (o, v) => { o.stuck = !!v; }],
];
const STUCK = VEHICLE.length - 1;
const BEAST: Field<Prowler>[] = [cm("z"), [(b) => (b.mode === "wait" ? 0 : b.speed * 100), (b, v) => { b.speed = v / 100; }], cm("x"), cm("y"), cm("vx"), among("kind", BEASTS), whole("side"), among("mode", MOODS)];

/** What has changed since they were last told, or null. Remembers it as told. */
function changes<T>(fields: Field<T>[], id: number, o: T, tick: number, told: Map<number, Value[]>): Row | null {
  let was = told.get(id), mask = 0; const row: Row = [id, 0], first = !was;
  if (!was) told.set(id, (was = []));
  fields.forEach(([get], i) => {
    const now = get(o, tick), old = was![i];
    if (!first && (typeof now === "number" && typeof old === "number" ? Math.abs(now - old) <= SLOP : now === old)) return;
    mask += 2 ** i;
    row.push((was![i] = typeof now === "number" ? Math.round(now) : now));
  });
  row[1] = mask;
  return mask ? row : null;
}
function apply<T>(fields: Field<T>[], row: Row, o: T, tick: number) {
  let at = 2; const mask = row[1] as number;
  fields.forEach(([, set], i) => { if (Math.floor(mask / 2 ** i) % 2) set(o, row[at++] as never, tick); });
}
/** Both sides suppose that everything keeps its speed until told otherwise. */
const drift = (told: Map<number, Value[]>, ticks: number, held?: number) => { for (const v of told.values()) if (!held || !v[held]) (v[0] as number) += (v[1] as number) * DT * ticks; };

/** Moves a browser's copy of the race on by some ticks: everything keeps its speed, and nothing new happens. */
export function glide(s: RaceState, ticks: number) {
  s.tick += ticks;
  const on = ticks * DT, less = (n: number) => Math.max(0, n - ticks);
  for (const r of s.riders) {
    r.z += r.speed * on; r.modeTicks += ticks; r.signalAge += ticks; r.safeTicks = less(r.safeTicks); r.cheerTicks = less(r.cheerTicks);
    if (r.starting) r.starting += ticks;
    if (r.attack) r.attack.tick += ticks;
    if (r.fallen) r.fallen.z += r.fallen.speed * on;
  }
  for (const v of s.vehicles) if (!v.stuck) v.z += v.speed * on;
  for (const b of s.prowlers) { b.z += b.speed * on; b.ticks += ticks; }
}

/** Your own first, then the others as they stand on the grid. Both sides count riders this way. */
const inOrder = (riders: Rider[], id: RiderId) => { const me = riders.find((r) => r.id === id)!; return [me, ...riders.filter((r) => r !== me)]; };
/** Things others need not hear of: who is ahead, and who the police have noticed. */
const OWN = new Set<SimEvent["type"]>(["lead", "lostlead", "heat", "alarm", "roadblock", "nearmiss"]);

/** Tells one person how the race stands: what is near them, and only what they cannot guess from last time. */
export function pack(state: RaceState, id: RiderId, told: Memory, events: SimEvent[]): Packed {
  const tick = state.tick, riders = inOrder(state.riders, id), me = riders[0], passed = tick - told.t, out: Packed = { t: tick };
  drift(told.r, passed); drift(told.f, passed); drift(told.v, passed, STUCK); drift(told.b, passed);
  told.t = tick;
  const near = (z: number) => z > me.z - BEHIND && z < me.z + AHEAD, far = told.n++ % FAR === 0;
  const seen = riders.map((r) => near(r.z)), rows: Row[] = [], loose: Row[] = [], gone: NonNullable<Packed["g"]> = {};
  riders.forEach((r, i) => {
    if (!seen[i] && !far) return;
    const row = changes(RIDER, i, r, tick, told.r);
    if (row) rows.push(row);
    if (r.fallen) { const f = changes(BIKE, i, r.fallen, tick, told.f); if (f) loose.push(f); }
    else if (told.f.delete(i)) (gone.f ??= []).push(i);
  });
  if (rows.length) out.r = rows;
  if (loose.length) out.f = loose;
  /** Those near, and which have gone out of sight since. */
  const list = <T extends { id: number; z: number }>(key: "v" | "b", fields: Field<T>[], all: T[]) => {
    const got: Row[] = [], here = new Set<number>();
    for (const o of all) { if (!near(o.z)) continue; here.add(o.id); const row = changes(fields, o.id, o, tick, told[key]); if (row) got.push(row); }
    for (const k of told[key].keys()) if (!here.has(k)) { told[key].delete(k); told.at.delete(k); (gone[key] ??= []).push(k); }
    if (got.length) out[key] = got;
  };
  list("v", VEHICLE, state.vehicles.filter((v) => near(v.z)).map((v) => { const still = v.speed !== 0 && told.at.get(v.id) === v.z; told.at.set(v.id, v.z); return { ...v, stuck: still }; }));
  list("b", BEAST, state.prowlers);
  if (gone.f || gone.v || gone.b) out.g = gone;

  const t = trackOf(state, me), at = (who: RiderId) => riders.findIndex((r) => r.id === who);
  const mine: Packed["me"] = [Math.round(t.heat), t.pursuers.map(at), t.arresting ? at(t.arresting) : null, t.mercyUntil, t.leading], world: Packed["w"] = [state.phase, state.endsAt, state.roadblock && [Math.round(state.roadblock.z * 100), Math.round(state.roadblock.gapX * 100)], Math.round(state.rain * 100), Math.round(state.wet * 100), state.slides.length];
  if (JSON.stringify(mine) !== told.me) { told.me = JSON.stringify(mine); out.me = mine; }
  if (JSON.stringify(world) !== told.w) { told.w = JSON.stringify(world); out.w = world; }

  const you = (who: RiderId) => (who === id ? "player" : who), z = (who?: RiderId) => riders.find((r) => r.id === who)?.z;
  const heard = events.filter((e) => (OWN.has(e.type) ? e.rider === id || e.other === id : e.rider === id || e.other === id || near(z(e.rider) ?? me.z)));
  if (heard.length) out.e = heard.map((e) => [e.type, you(e.rider), e.other === undefined ? null : you(e.other), e.kind ?? null]);
  return out;
}

/** The race as one browser keeps it: arranged as if they were alone, first and called player. */
export function createMirror(setup: Setup, look: string): RaceState {
  const s = createRace({ map: mapById(setup.road), seed: setup.seed, level: setup.level, playerBike: BIKES.commuter, people: setup.people, rivals: setup.rivals ? 7 : 0 });
  s.riders = inOrder(s.riders, `person-${look}`);
  s.riders[0].id = "player";
  return Object.assign(s, { people: null, vehicles: [], prowlers: [] });
}

/** Brings a browser's copy up to what the server just told it. */
export function unpack(p: Packed, s: RaceState): void {
  glide(s, p.t - s.tick);
  for (const row of p.r ?? []) apply(RIDER, row, s.riders[row[0] as number], p.t);
  for (const i of p.g?.f ?? []) s.riders[i].fallen = null;
  for (const row of p.f ?? []) apply(BIKE, row, (s.riders[row[0] as number].fallen ??= { z: 0, x: 0, y: 0, speed: 0, vx: 0, vy: 0 }), p.t);
  const list = <T extends { id: number }>(all: T[], gone: number[] | undefined, rows: Row[] | undefined, fields: Field<T>[], blank: () => object) => {
    const left = gone ? all.filter((o) => !gone.includes(o.id)) : all;
    for (const row of rows ?? []) { let o = left.find((q) => q.id === row[0]); if (!o) left.push((o = { id: row[0], ...blank() } as T)); apply(fields, row, o, p.t); }
    return left;
  };
  s.vehicles = list(s.vehicles, p.g?.v, p.v, VEHICLE, () => ({ from: undefined, turn: undefined }));
  s.prowlers = list(s.prowlers, p.g?.b, p.b, BEAST, () => ({ way: 0, ticks: 0, rest: 0 }));
  if (p.me) { const [heat, pursuers, arresting, mercyUntil, leading] = p.me; Object.assign(s, { heat, pursuers: pursuers.map((i) => s.riders[i].id), arresting: arresting === null ? null : s.riders[arresting].id, mercyUntil, leading }); }
  if (p.w) { const [phase, endsAt, block, rain, wet, slides] = p.w; Object.assign(s, { phase, endsAt, roadblock: block && { z: block[0] / 100, gapX: block[1] / 100 }, rain: rain / 100, wet: wet / 100, slides: slides ? s.slides.slice(-slides) : [] }); }
  s.events = (p.e ?? []).map(([type, rider, other, kind]) => ({ type: type as SimEvent["type"], rider, ...(other === null ? {} : { other }), ...(kind === null ? {} : { kind }) }));
}
