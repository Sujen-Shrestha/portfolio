import { BIKES } from "../data/bikes";
import { REACH_X, REACH_Z } from "./combat";
import { chasedBy, peopleIn, trackOf } from "./people";
import { crash } from "./riding";
import { next } from "./rng";
import { drive } from "./rivals";
import { forkNear, roadAt } from "./track";
import { DT, TICKS, type Input, type RaceState, type Rider, type Track } from "./types";

export const POLICE_BIKE = { ...BIKES.classic, id: "police", name: "Traffic Police", topSpeed: 44, accel: 12, grip: 1.05 };
export const PATROLS = [600, 1900, 3050, 4650, 5850];
const SIGHT = 120;
const REACTION = 45;
const GAP = 1.4; // half-width of the hole in a roadblock
const BARRIER = 1.6; // width of one barrier
/** Barrier centres, laid outward from the gap so what looks open is open. */
export function barriers(gapX: number, half = 5) {
  const xs: number[] = [];
  for (const side of [-1, 1]) for (let d = GAP + BARRIER / 2; ; d += BARRIER) { xs.push(gapX + side * d); if ((gapX + side * d) * side + BARRIER / 2 >= half + 2) break; }
  return { xs, width: BARRIER };
}
/** How hard officers push: closing speed by heat level, and chance of a baton swing per tick in reach of the player, or of a rival. */
export const CHASE = { closing: [0, 6, 7, 8], baton: 0.004, rival: 0.025 };
const ALARM_REST = 18 * TICKS;
const HUNT = 14 * TICKS, REST = 2 * TICKS; // how long officers stay on one rival, and between rivals
const SPEEDING_CAP = 30; // racing past a patrol earns a chase, never a manhunt

export const heatLevel = (heat: number): 0 | 1 | 2 | 3 => (heat >= 85 ? 3 : heat >= 55 ? 2 : heat >= 25 ? 1 : 0);

/** Runs after riders have moved, so it can react to this tick's events. */
export function stepPolice(state: RaceState) {
  const officers = state.riders.filter((r) => r.kind === "police");
  const people = peopleIn(state).map((p) => { const t = trackOf(state, p); return { p, t, level: 0, rose: suspect(state, officers, p, t) }; });
  // The most wanted has first call on the officers.
  if (people.length > 1) people.sort((a, b) => b.t.heat - a.t.heat);
  for (const q of people) {
    q.level = heatLevel(q.t.heat);
    q.rose = q.level > q.rose ? 1 : 0;
    if (q.rose) state.events.push({ type: "heat", rider: q.p.id });
    assign(state, officers, q.p, q.t, q.level);
  }
  hunt(state, officers);
  for (const { p, t, rose } of people) alarm(state, officers, p, t, rose > 0);
  block(state, people, officers.some((c) => c.mode === "riding"));
  for (const { p, t } of people) arrest(state, officers, p, t);
  for (const c of officers) if (c.mode !== "crashed") c.frame = 100;
}

/** How badly someone is wanted, from what they did this tick and who saw it. Returns the level they were at before. */
function suspect(state: RaceState, officers: Rider[], p: Rider, t: Track): number {
  const near = (r: Rider, d: number) => officers.some((c) => c.mode === "riding" && Math.abs(c.z - r.z) <= d);
  const before = heatLevel(t.heat);

  if (p.mode === "riding" || p.mode === "crashed") {
    const was = t.heat;
    for (const e of [...state.events]) {
      if (e.type === "hit" && e.rider === p.id && (near(p, SIGHT) || e.other?.startsWith("police"))) t.heat += 12;
      if (e.type === "crash" && e.rider === p.id && e.other?.startsWith("vehicle")) t.heat += 8;
      if (e.type === "crash" && e.other === p.id && e.rider.startsWith("police")) t.heat += 30;
    }
    const waiting = officers.some((c) => !t.pursuers.includes(c.id) && c.mode === "riding" && c.speed < 3 && c.huntTicks === 0 && Math.abs(c.z - p.z) <= 60);
    if (waiting && p.speed > 25 && t.heat < SPEEDING_CAP) t.heat += 20 * DT;
    if (t.heat > was) t.lastOffence = state.tick;
  } else if (state.people) t.heat = 0; // they have paid for it
  t.unseenTicks = near(p, SIGHT) ? 0 : t.unseenTicks + 1;
  if (t.unseenTicks > 6 * TICKS) t.heat -= 5 * DT;
  else if (state.tick - t.lastOffence > 10 * TICKS) t.heat -= 2 * DT;
  t.heat = Math.max(0, Math.min(100, t.heat));
  seize(state, officers, p, t);
  return before;
}

/** An officer who brings the player down stays to make the arrest, whoever they were after. */
function seize(state: RaceState, officers: Rider[], p: Rider, t: Track) {
  if (p.mode !== "crashed") { t.arresting = null; return; }
  const c = officers.find((o) => o.id === t.arresting && o.mode === "riding");
  if (!c) return;
  t.heat = Math.max(t.heat, 30);
  c.target = null;
  const other = chasedBy(state, c.id);
  if (other && other !== p) { const o = trackOf(state, other); o.pursuers = o.pursuers.filter((id) => id !== c.id); }
  if (!t.pursuers.includes(c.id)) t.pursuers.push(c.id);
  if (c.z > p.z + 1) c.speed = Math.min(c.speed, Math.max(0, p.speed)); // stops with them, however slippery it is
}

/** Someone shouts a warning when officers come after the player. */
function alarm(state: RaceState, officers: Rider[], p: Rider, t: Track, wanted: boolean) {
  if (p.mode !== "riding" || state.tick - t.lastAlarm < ALARM_REST) return;
  const c = officers.find((o) => o.mode === "riding" && t.pursuers.includes(o.id) && o.speed > 8 && Math.abs(o.z - p.z) < 60);
  if (!c && !wanted) return;
  t.lastAlarm = state.tick;
  state.events.push({ type: "alarm", rider: c?.id ?? officers[0].id, ...(state.people && { other: p.id }) }); // together, only for whoever it warns
}

function assign(state: RaceState, officers: Rider[], p: Rider, t: Track, level: number) {
  t.pursuers = t.pursuers.filter((id) => officers.some((o) => o.id === id && o.mode === "riding"));
  const want = Math.min(state.map.pursuers ?? 9, state.rules.pursuers, level);
  if (level === 0) t.pursuers = [];
  // Nobody is called off another chase, or vanishes from under the nose of someone else.
  const others = peopleIn(state).filter((o) => o !== p), free = (o: Rider) => !chasedBy(state, o.id) && (Math.abs(o.z - p.z) <= SIGHT || !others.some((q) => Math.abs(q.z - o.z) < SIGHT));
  const far = (o: Rider) => Math.abs(o.z - p.z) + (o.target ? SIGHT : 0); // rather someone who is not busy with a rival
  while (t.pursuers.length < want) {
    const c = officers.filter((o) => o.mode === "riding" && free(o)).sort((a, b) => far(a) - far(b))[0];
    if (!c) return;
    // Too far to join from where they are: come up from behind, out of view.
    if (Math.abs(c.z - p.z) > SIGHT && p.z > 45) {
      Object.assign(c, { z: p.z - 35, x: roadAt(state.map, p.z - 35, p.x).x - 1.8, speed: p.speed, stamina: 100 });
    }
    c.target = null;
    t.pursuers.push(c.id);
  }
}

/** Officers not needed for the player go after whichever rival comes speeding by. */
function hunt(state: RaceState, officers: Rider[]) {
  for (const c of officers) {
    if (c.mode !== "riding" || chasedBy(state, c.id)) { c.target = null; continue; }
    const prey = state.riders.find((r) => r.id === c.target);
    if (prey && --c.huntTicks > 0 && prey.mode === "riding" && prey.z - c.z < 160) continue;
    if (prey) { c.target = null; c.huntTicks = -REST; continue; }
    if (c.huntTicks < 0) { c.huntTicks++; continue; }
    const taken = new Set(officers.map((o) => o.target));
    const next = state.riders.filter((r) => r.kind === "rival" && r.mode === "riding" && r.speed > 15 && !taken.has(r.id) && r.z - c.z > -SIGHT && r.z - c.z < 50).sort((a, b) => Math.abs(a.z - c.z) - 40 * (c.grudges[a.id] ?? 0) - Math.abs(b.z - c.z) + 40 * (c.grudges[b.id] ?? 0))[0]; // whoever hit them comes first
    if (next) { c.target = next.id; c.huntTicks = HUNT; }
  }
}

function block(state: RaceState, people: { p: Rider; t: Track; level: number }[], manned: boolean) {
  const b = state.roadblock;
  if (!b) {
    const { p, level } = people[0]; // the most wanted
    if (!manned || level < 3 || !state.rules.roadblocks || p.z + 350 > state.map.length || forkNear(state.map, p.z + 300) || (state.map.slides ?? []).some((z) => Math.abs(z - p.z - 300) < 80)) return;
    const gaps = [-3.2, -2.1, -1, 1, 2.1, 3.2];
    state.roadblock = { z: p.z + 300, gapX: (gaps[Math.floor(next(state) * gaps.length)] * roadAt(state.map, p.z + 300, 0).half) / 5 };
    state.events.push({ type: "roadblock", rider: p.id });
    return;
  }
  for (const r of state.riders) {
    if (r.kind === "police" || r.mode !== "riding" || r.y > 1.6) continue;
    const crossing = r.z >= b.z && r.z - r.speed * DT < b.z;
    if (crossing && Math.abs(r.x) < roadAt(state.map, b.z, 0).half + 2 && Math.abs(r.x - b.gapX) > GAP) crash(state, r, "roadblock");
  }
  const past = people.filter(({ p }) => p.z > b.z + 40);
  if (!past.length || people.some(({ p }) => p.z <= b.z + 40 && p.z > b.z - 400)) return; // someone is still coming up to it
  state.roadblock = null;
  for (const { t } of past) t.heat = Math.min(t.heat, 60);
}

/** Only people can be arrested; rivals just take a beating. */
function arrest(state: RaceState, officers: Rider[], r: Rider, t: Track) {
  if (r.mode !== "riding" && r.mode !== "crashed") return;
  const caught = (r.mode === "crashed" || r.speed < 3) &&
    officers.some((c) => c.mode === "riding" && t.pursuers.includes(c.id) && Math.hypot(c.z - r.z, c.x - r.x) <= 4);
  state.busts[r.id] = caught ? (state.busts[r.id] ?? 0) + 1 : 0;
  if (state.busts[r.id] < state.rules.bustTicks) return;
  r.mode = "busted";
  r.modeTicks = 0;
  r.speed = r.starting = 0;
  r.fallen ??= { z: r.z + 0.6, x: r.x - 1.1, y: 0, speed: 0, vx: 0, vy: 0 };
  state.events.push({ type: "busted", rider: r.id });
}

export function policeInput(state: RaceState, c: Rider): Input {
  const chased = chasedBy(state, c.id), chasing = !!chased, road = roadAt(state.map, c.z, c.x), out = c.x - road.x;
  const p = chased ?? state.riders.find((r) => r.id === c.target);
  if (!p || (p.mode !== "riding" && p.mode !== "crashed")) {
    // Pull over to the left verge first, then stop: never brake in someone's path.
    const verge = road.x - road.half - 0.6, off = c.x < verge + 1;
    if (!off && c.speed > 3) return { ...drive(state, c, 27, verge), steer: -0.8 };
    return { throttle: false, brake: true, steer: Math.max(-1, Math.min(1, (verge - c.x) * 0.5)), attack: null };
  }
  const level = chased ? heatLevel(trackOf(state, chased).heat) : 2;
  const gap = p.z - c.z;
  // Officers need a moment to react, so one riding alongside sails past a fall.
  if (p.mode === "crashed" && (chased ? trackOf(state, chased).arresting : null) !== c.id && p.modeTicks < REACTION && gap < 12) return { throttle: false, brake: false, steer: 0, attack: null };
  const side = c.id.endsWith("0") ? -1 : 1;
  const speed = p.mode === "crashed" ? Math.max(0, Math.min(38, p.speed + (gap - 1) * 1.8)) : Math.max(0, p.speed + Math.max(-6, Math.min(CHASE.closing[level], (gap + 0.5) * 0.5)));
  // Setting off: gather speed on the verge rather than pulling out in front of anyone.
  if (Math.abs(out) > road.half && p.mode === "riding" && c.speed < p.speed - 6) {
    return { throttle: true, brake: false, steer: Math.max(-1, Math.min(1, (Math.sign(out) * (road.half + 0.6) - out) * 0.9)), attack: null };
  }
  const input = drive(state, c, speed, p.x + side * 1.5);
  if (level >= 2 && !c.attack && p.mode === "riding" && p.safeTicks === 0 &&
    Math.abs(p.x - c.x) < REACH_X && Math.abs(gap) < REACH_Z && next(state) < (chasing ? CHASE.baton * state.rules.aggression : CHASE.rival * Math.max(1, state.rules.aggression))) {
    input.attack = "weapon";
    input.steer = Math.sign(p.x - c.x) * 0.05;
  }
  return input;
}
