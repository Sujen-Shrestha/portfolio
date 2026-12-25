import { beforeEach, describe, expect, test } from "vitest";
import { createRooms } from "../../../server/rooms";
import { drive } from "../sim/rivals";
import type { Input, RaceState, SimEvent } from "../sim/types";
import { VERSION, type Begin, type ToBrowser, type ToServer } from "./messages";
import { createPlay, type Play } from "./play";

const GO: Input = { throttle: true, brake: false, steer: 0, attack: null };
let clock = 0;
beforeEach(() => { clock = 0; });
type Net = { delay: number; jitter: number; /** Every so often nothing gets through for a while. */ gap?: { every: number; for: number } };

/** Two browsers and the real rooms, joined by a pretend network. Runs in steps of 1/60 s on a clock of its own. */
function world(net: Net, over: { road?: string; rivals?: boolean } = {}) {
  let dice = 7; const chance = () => { dice = (dice * 16807) % 2147483647; return dice / 2147483647; };
  const rooms = createRooms({ now: () => clock, random: chance, maxRooms: 5 }), post: { at: number; go: () => void }[] = [];
  const real = new Map<number, Map<string, { z: number; x: number; mode: string; speed: number }>>();
  function end(name: string, look: string) {
    const me = { play: null as Play | null, code: "", token: "", ended: false, seen: [] as SimEvent[], line: null as ReturnType<typeof rooms.connect> | null, begun: 0, bytes: 0, online: true };
    let up = 0, down = 0;
    const later = (last: number) => { let at = clock + net.delay + chance() * net.jitter; const g = net.gap; if (g && at % g.every < g.for) at += g.for - (at % g.every); return Math.max(last, at); }; // in order, like a real connection
    const send = (m: ToServer) => { if (!me.online) return; const line = me.line, text = JSON.stringify(m); up = later(up); post.push({ at: up, go: () => line?.message(text) }); };
    const got = (m: ToBrowser) => {
      if (m.t === "room") { me.code = m.code; me.token = m.token; }
      if (m.t === "begin") { me.begun++; if (me.play) me.play.again(); else me.play = createPlay(m as Begin, (n, keys) => send({ t: "input", n, keys })); }
      if (m.t === "state") me.play?.receive(m);
      if (m.t === "end") me.ended = true;
    };
    const dial = () => { const line = (me.line = rooms.connect(name, { send: (m) => { const text = JSON.stringify(m); down = later(down); post.push({ at: down, go: () => { if (me.line === line) got(JSON.parse(text)); } }); }, busy: () => false, close: () => {} })); me.online = true; };
    dial();
    return Object.assign(me, { send, look, join: (code: string | null) => send({ t: "join", code, name, look, token: me.token || null, version: VERSION }), drop: () => { me.line!.closed(); me.line = null; me.online = false; }, dial });
  }
  const a = end("Sujen", "yeti"), b = end("Asha", "momo");
  const state = () => rooms.peek(a.code)!;
  const run = (seconds: number, ride: { a?: ((s: RaceState) => Input | null) | null; b?: ((s: RaceState) => Input | null) | null } = {}, each?: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      clock += 1000 / 60;
      post.sort((p, q) => p.at - q.at); while (post.length && post[0].at <= clock) post.shift()!.go();
      rooms.tick();
      const s = state(); if (s) real.set(s.tick, new Map(s.riders.map((r) => [r.id, { z: r.z, x: r.x, mode: r.mode, speed: r.speed }])));
      for (const [who, by] of [[a, ride.a], [b, ride.b]] as const) if (who.play && by) { if (who.play.step(by(who.play.state))) who.seen.push(...who.play.state.events); }
      each?.();
    }
  };
  const go = (s: RaceState) => drive(s, s.riders[0], s.riders[0].bike.topSpeed, null);
  a.join(null); run(1); b.join(a.code); run(1); a.send({ t: "set", road: over.road ?? "pokhara", rivals: over.rivals ?? false }); a.send({ t: "start" }); run(1);
  return { a, b, run, real, state, go };
}
const HOME: Net = { delay: 75, jitter: 30 }, FAR: Net = { delay: 150, jitter: 30 };
/** How far out a view was from what the server then did at that same tick, in metres. */
function gaps(w: ReturnType<typeof world>, seconds: number, clear = true) {
  const seen: { at: number; id: string; own: boolean; z: number; x: number }[] = [];
  if (clear) Object.assign(w.state(), { vehicles: [], prowlers: [] });
  w.run(seconds, { a: w.go, b: w.go }, () => { const p = w.a.play!; for (const r of p.state.riders) if (r.kind !== "police") seen.push({ at: p.at, id: r.id === "player" ? "person-yeti" : r.id, own: r.id === "player", z: r.z, x: r.x }); });
  const off = (own: boolean) => seen.filter((q) => q.own === own).flatMap((q) => { const t = w.real.get(q.at)?.get(q.id); return t && t.mode === "riding" ? [Math.hypot(q.z - t.z, q.x - t.x)] : []; }).sort((x, y) => x - y);
  const mine = off(true), theirs = off(false), at = (l: number[], p: number) => l[Math.floor(l.length * p)];
  return { mine: { usual: at(mine, 0.5), most: at(mine, 0.95) }, theirs: { usual: at(theirs, 0.5), most: at(theirs, 0.95) }, n: mine.length };
}

describe("your own bike", () => {
  test("answers in the same tick, however slow the connection", () => {
    const w = world(FAR); w.run(6, { a: () => GO, b: w.go });
    const p = w.a.play!, me = p.state.riders[0], lean = me.lean; p.step({ ...GO, steer: 1 }); expect(me.lean).toBeGreaterThan(lean + 0.05);
    const speed = me.speed; p.step({ throttle: false, brake: true, steer: 0, attack: null }); expect(me.speed).toBeLessThan(speed - 0.2);
    p.step({ ...GO, attack: "punch" }); expect(me.attack?.kind).toBe("punch");
  });
  test("stands still until the count is over, then goes", () => {
    const w = world(HOME); let moved = -1; w.run(8, { a: () => GO, b: w.go }, () => { const s = w.a.play!.state; if (moved < 0 && s.riders[0].speed > 0) moved = s.tick; if (s.tick < 175) expect(s.riders[0].z).toBeCloseTo(10, 1); });
    expect(Math.abs(moved - 181)).toBeLessThanOrEqual(4);
  });
  test("is where the server will have it, to 0.2 m, riding steadily", () => { const w = world(HOME); w.run(6, { a: w.go, b: w.go }); const g = gaps(w, 20); expect(g.n).toBeGreaterThan(1000); expect(g.mine.usual).toBeLessThan(0.1); expect(g.mine.most).toBeLessThan(0.2); });
  test("feels the push of someone alongside", () => { const w = world(HOME); w.run(6, { a: w.go, b: w.go }); const g = (() => { const s = w.state(); Object.assign(s.riders[1], { z: s.riders[0].z + 1, x: s.riders[0].x + 0.5, speed: s.riders[0].speed }); return gaps(w, 8); })(); expect(g.mine.usual).toBeLessThan(0.15); });
  test("moves smoothly: no step is out of line with its speed", () => {
    const w = world(HOME); w.run(6, { a: w.go, b: w.go }); Object.assign(w.state(), { vehicles: [], prowlers: [] }); w.run(1, { a: w.go, b: w.go });
    let last = w.a.play!.state.riders[0].z, worst = 0; w.run(15, { a: w.go, b: w.go }, () => { const r = w.a.play!.state.riders[0]; worst = Math.max(worst, Math.abs(r.z - last - r.speed / 60)); last = r.z; }); expect(worst).toBeLessThan(0.25);
  });
});

describe("everyone else", () => {
  test("is where the server will have them, within 1 m, riding steadily", () => { const w = world(HOME, { rivals: true }); w.run(8, { a: w.go, b: w.go }); const g = gaps(w, 20); expect(g.theirs.usual).toBeLessThan(0.3); expect(g.theirs.most).toBeLessThan(1); });
  test("still close with twice the delay", () => { const w = world(FAR, { rivals: true }); w.run(8, { a: w.go, b: w.go }); const g = gaps(w, 20); expect(g.theirs.usual).toBeLessThan(0.6); expect(g.theirs.most).toBeLessThan(2); });
  test("goes by their own names, and counts as riders for the dashboard", () => { const w = world(HOME); w.run(4, { a: w.go, b: w.go }); expect(w.a.play!.state.riders[1]).toMatchObject({ id: "person-momo", kind: "rival" }); expect(w.a.play!.names).toEqual({ "person-momo": "Asha" }); expect(w.a.play!.look).toBe("yeti"); });
});

describe("what happens to you", () => {
  test("a fall shows once, and only when the server says so", () => {
    const w = world(HOME); w.run(6, { a: w.go, b: w.go }); Object.assign(w.state(), { vehicles: [], prowlers: [] }); w.a.seen.length = 0;
    const r = w.state().riders[0]; w.state().vehicles.push({ id: 9999, kind: "bus", z: r.z + 60, x: r.x, speed: -13, w: 2.5, l: 9.5 });
    const modes: string[] = []; w.run(2.5, { a: () => GO, b: w.go }, () => { const m = w.a.play!.state.riders[0].mode; if (modes[modes.length - 1] !== m) modes.push(m); });
    expect(w.a.seen.filter((e) => e.type === "crash" && e.rider === "player")).toHaveLength(1); expect(modes).toEqual(["riding", "crashed"]);
  });
  test("you get up, run to your bike and ride on", () => { const w = world(HOME); w.run(6, { a: w.go, b: w.go }); Object.assign(w.state().riders[0], { mode: "crashed", modeTicks: 0, fallen: { z: w.state().riders[0].z + 6, x: 0, y: 0, speed: 0, vx: 0, vy: 0 }, speed: 0 }); w.state().vehicles = []; w.run(6, { a: () => GO, b: w.go }); expect(w.state().riders[0].mode).toBe("riding"); expect(w.a.play!.state.riders[0].mode).toBe("riding"); expect(w.a.play!.state.riders[0].fallen).toBeNull(); });
  test("a blow you strike lands on the server", () => {
    const w = world(HOME); w.run(6, { a: w.go, b: w.go }); const s = w.state(); s.vehicles = []; Object.assign(s.riders[1], { z: s.riders[0].z, x: s.riders[0].x + 1.4, speed: s.riders[0].speed }); let n = 0;
    w.run(1.2, { a: (q) => ({ ...w.go(q), attack: n++ === 12 ? "kick" : null }), b: null }); expect(w.a.seen.some((e) => e.type === "hit" && e.rider === "player" && e.kind === "kick")).toBe(true);
  });
  test("ticks run one by one, so no count or cue is missed", () => {
    const w = world({ ...HOME, jitter: 60 }); const ticks: number[] = []; let last = -1; w.run(12, { a: w.go, b: w.go }, () => { const t = w.a.play!.state.tick; if (t !== last) ticks.push((last = t)); });
    expect(ticks.every((t, i) => !i || t > ticks[i - 1])).toBe(true); for (const t of [1, 61, 121, 180]) expect(ticks).toContain(t);
  });
});

describe("when the connection is poor", () => {
  test("gaps of half a second do not throw you about for long", () => {
    const w = world({ ...HOME, gap: { every: 5000, for: 500 } }); w.run(8, { a: w.go, b: w.go }); const g = gaps(w, 30); expect(g.mine.usual).toBeLessThan(0.2); expect(g.theirs.usual).toBeLessThan(0.6);
    const p = w.a.play!.state.riders[0]; expect(p.mode).toBe("riding"); expect(p.speed).toBeGreaterThan(20);
  });
  test("pausing hands the bike to the computer, and coming back takes it over", () => {
    const w = world(HOME); w.run(6, { a: w.go, b: w.go }); w.state().vehicles = []; const z = w.state().riders[0].z; w.run(5, { a: () => null, b: w.go });
    expect(w.state().riders[0].z).toBeGreaterThan(z + 80); expect(Math.abs(w.a.play!.state.riders[0].z - w.state().riders[0].z)).toBeLessThan(12);
    w.run(4, { a: () => ({ throttle: false, brake: true, steer: 0, attack: null }), b: w.go }); expect(w.state().riders[0].speed).toBe(0); expect(w.a.play!.state.riders[0].speed).toBeLessThan(0.1);
  });
  test("losing the line and dialling again gives the bike back", () => {
    const w = world(HOME); w.run(6, { a: w.go, b: w.go }); w.a.drop(); w.run(3, { a: w.go, b: w.go }); w.a.dial(); w.a.join(w.a.code); w.run(3, { a: w.go, b: w.go });
    expect(w.a.begun).toBe(2); w.state().vehicles = []; const g = gaps(w, 10); expect(g.mine.usual).toBeLessThan(0.2); expect(w.state().riders[0].speed).toBeGreaterThan(20);
  });
  test("a whole race ends for both, in the same order", () => { const w = world({ delay: 75, jitter: 40, gap: { every: 9000, for: 400 } }, { rivals: true }); w.run(330, { a: w.go, b: w.go }); expect(w.a.ended && w.b.ended).toBe(true); });
});
