import { moveOf } from "../sim/combat";
import { stepRider } from "../sim/riding";
import { COUNTDOWN, DT, type Input, type RaceState, type Rider, type SimEvent } from "../sim/types";
import { inputOf, keysOf, type Begin, type Told } from "./messages";
import { createMirror, unpack } from "./pack";

const BUNDLE = 2; // ticks of controls sent together
const HELD = 120; // ticks of controls remembered while the server is silent
const EASE = 0.86; // share of an old error still shown a tick later
const LEAP = 9, SHIFT = 5; // metres along and across at which there is no use in easing
const ACROSS = 15; // ticks for which a sideways drift is believed to go on
const ADRIFT = 4; // ticks the clock on screen may be out before it is put right

const copy = (r: Rider): Rider => ({ ...r, fallen: r.fallen && { ...r.fallen }, attack: r.attack && { ...r.attack } });
type Slip = { z: number; x: number };

/** A race as one browser rides it: your bike answers at once, everyone else is moved on to where they should be by now, and the server has the last word. */
export function createPlay(begin: Begin, send: (n: number, keys: number[]) => void) {
  let mirror = createMirror(begin.setup, begin.you); // as last told
  const state = createMirror(begin.setup, begin.you); // as shown
  const names = Object.fromEntries(Object.entries(begin.names).filter(([look]) => look !== begin.you).map(([look, name]) => [`person-${look}`, name]));
  for (const s of [mirror, state]) crowd(s);
  let mine = copy(state.riders[0]), pending: { n: number; k: number }[] = [], out: number[] = [], first = 0, n = 0, since = 0, news: SimEvent[] = [], heard = false, riding = true;
  const slips = new WeakMap<object, Slip>();
  const slip = (o: object) => { let s = slips.get(o); if (!s) slips.set(o, (s = { z: 0, x: 0 })); return s; };

  /** Ticks from the last word to the moment on screen: as many as the server has yet to hear of from us. */
  const lead = () => (mirror.tick === 0 ? 0 : riding ? pending.length : since);

  /** One tick of your own bike by the usual rules. Whether it falls, drowns or gets home is not ours to say. */
  function ride(r: Rider, input: Input, tick: number) {
    if (tick <= COUNTDOWN) return;
    const was = copy(r), s: RaceState = { ...state, tick, phase: "racing", riders: [r, ...state.riders.slice(1)], events: [] };
    if (r.mode !== "riding") r.attack = null;
    else if (r.attack) { r.attack.tick++; const m = moveOf(r); if (!m || r.attack.tick >= m.windup + m.active + m.recovery) r.attack = null; }
    else if (input.attack && (input.attack !== "weapon" || r.weapon)) r.attack = { kind: input.attack, side: sideOf(r, input.steer), tick: 0, landed: false };
    stepRider(s, r, input);
    if (r.mode === "finished" && was.mode === "riding") Object.assign(r, { mode: "riding", modeTicks: was.modeTicks + 1, finishTick: null });
    else if (r.mode !== was.mode && r.mode !== "riding") Object.assign(r, was, { speed: was.speed * 0.8 }); // hold on for the server's word
    // Riders side by side lean on each other.
    if (r.mode === "riding") for (const o of state.riders) {
      const dx = o.x - r.x;
      if (o.id !== "player" && o.mode === "riding" && Math.abs(o.z - r.z) <= 1.7 && Math.abs(dx) <= 0.8 && Math.abs(o.y - r.y) <= 1.2) r.x -= (0.8 - Math.abs(dx)) * 0.1 * (dx >= 0 ? 1 : -1);
    }
  }
  /** Toward whoever is in reach, as the server will choose. */
  function sideOf(r: Rider, steer: number): -1 | 1 {
    const near = state.riders.filter((o) => o.id !== "player" && o.mode === "riding" && Math.abs(o.x - r.x) < 2.2 && Math.abs(o.z - r.z) < 2.5).sort((a, b) => Math.abs(a.x - r.x) - Math.abs(b.x - r.x))[0];
    return near ? (near.x >= r.x ? 1 : -1) : steer < 0 ? -1 : 1;
  }
  /** Your bike from the last word on, with everything done since. */
  function replay() {
    mine = copy(mirror.riders[0]);
    if (riding) pending.forEach((p, i) => ride(mine, inputOf(p.k), mirror.tick + i + 1));
    else { mine.z += mine.speed * DT * since; mine.x += (mine.slide + mine.vx) * DT * Math.min(since, ACROSS); }
  }

  /** Puts everything on screen where it should be by now, plus what is left of the last surprise. */
  function show() {
    const d = lead(), on = d * DT, across = Math.min(d, ACROSS) * DT, moving = mirror.tick + d > COUNTDOWN;
    const put = (o: { z: number; x: number }, z: number, x: number) => { const s = slip(o); o.z = z + s.z; o.x = x + s.x; };
    mirror.riders.forEach((m, i) => {
      const r = state.riders[i];
      if (!i) { Object.assign(r, copy(mine)); put(r, mine.z, mine.x); if (!riding) age(r, since); return; }
      Object.assign(r, copy(m)); age(r, since);
      const go = moving && m.mode === "riding" ? across : 0;
      put(r, m.z + m.speed * on, m.x + (m.slide + m.vx) * go);
      if (r.fallen) r.fallen.z = m.fallen!.z + m.fallen!.speed * since * DT;
    });
    state.vehicles = follow(state.vehicles, mirror.vehicles, (o, m) => put(o, m.stuck || !moving ? m.z : m.z + m.speed * on, m.x));
    state.prowlers = follow(state.prowlers, mirror.prowlers, (o, m) => put(o, m.z + m.speed * on, m.x + m.vx * across));
  }
  /** Counters run on between messages. */
  function age(r: Rider, ticks: number) {
    r.modeTicks += ticks; r.signalAge += ticks; r.safeTicks = Math.max(0, r.safeTicks - ticks); r.cheerTicks = Math.max(0, r.cheerTicks - ticks);
    if (r.starting) r.starting += ticks;
    if (r.attack) r.attack.tick += ticks;
  }
  function follow<T extends { id: number; z: number; x: number }>(shown: T[], told: T[], move: (o: T, m: T) => void): T[] {
    const old = new Map(shown.map((o) => [o.id, o]));
    return told.map((m) => { const o = Object.assign(old.get(m.id) ?? ({} as T), m); move(o, m); return o; });
  }

  return {
    /** What is on screen. You are the first rider. */
    state,
    /** Names of the other people, by rider. */
    names, look: begin.you, setup: begin.setup,
    /** The server's tick that the picture stands for. */
    get at() { return mirror.tick + lead(); },
    /** Whether the race has been heard from at all. */
    get heard() { return heard; },
    get waiting() { return mirror.tick === 0; },
    /** Moves on by a tick. Without controls the bike is left to the computer. False when the clock stood still, and nothing new is to be told. */
    step(input: Input | null): boolean {
      since++;
      if (input) {
        if (!riding) { riding = true; pending = []; }
        const k = keysOf(input);
        if (!out.length) first = n;
        out.push(k); pending.push({ n: n++, k });
        if (pending.length > HELD) pending.shift();
        if (out.length >= BUNDLE) { send(first, out); out = []; }
        if (mirror.tick > 0) ride(mine, inputOf(k), mirror.tick + pending.length);
      } else if (riding) { riding = false; pending = []; out = []; since = 0; replay(); }
      else replay();
      for (const o of [...state.riders, ...state.vehicles, ...state.prowlers]) { const s = slips.get(o); if (s) { s.z *= EASE; s.x *= EASE; } }
      show();
      const want = mirror.tick + lead(), gap = want - state.tick;
      if (mirror.tick === 0 || (gap < -ADRIFT && gap > -600)) { state.events = []; return false; } // too far on: let the race come level
      // Behind: skip a tick now and then, but never one that a count or a cue waits for.
      state.tick += gap > ADRIFT * 15 ? gap : gap > 1 && (state.tick + 1) % 6 > 1 ? 2 : 1;
      if (state.phase !== "over") state.phase = state.tick >= COUNTDOWN ? "racing" : "countdown";
      state.events = news; news = [];
      return true;
    },
    /** The server's word. */
    receive({ s, n: used }: Told) {
      const before = [...state.riders, ...state.vehicles, ...state.prowlers].map((o) => ({ o, z: o.z, x: o.x })), mode = mine.mode;
      unpack(s, mirror); crowd(mirror);
      heard = true; since = 0;
      if (used !== null) pending = pending.filter((p) => p.n > used);
      news.push(...mirror.events);
      const { heat, pursuers, arresting, mercyUntil, leading, endsAt, roadblock, rain, wet, slides } = mirror;
      Object.assign(state, { heat, pursuers, arresting, mercyUntil, leading, endsAt, roadblock, rain, wet, slides });
      if (mirror.phase === "over") state.phase = "over";
      replay();
      for (const { o } of before) Object.assign(slip(o), { z: 0, x: 0 });
      show();
      // Whatever jumped is shown where it was, and eased over.
      for (const { o, z, x } of before) { const e = { z: z - o.z, x: x - o.x }; if (Math.abs(e.z) < LEAP && Math.abs(e.x) < SHIFT && mirror.tick > 0) { Object.assign(slip(o), e); o.z = z; o.x = x; } }
      if (mode === "riding" && mine.mode === "crashed") slip(state.riders[0]).x *= 0.5;
    },
    /** The line was lost and is back: forget what was told, keep what is shown until the first word. */
    again() { mirror = createMirror(begin.setup, begin.you); crowd(mirror); pending = []; out = []; since = 0; },
  };
}
export type Play = ReturnType<typeof createPlay>;

/** For the dashboard, sound and drawing the others are rivals, as in solo. */
const crowd = (s: RaceState) => { for (const r of s.riders) if (r.kind === "player" && r.id !== "player") r.kind = "rival"; };
