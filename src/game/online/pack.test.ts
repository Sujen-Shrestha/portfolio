import { describe, expect, test } from "vitest";
import { MAPS, mapById } from "../data/maps";
import { drive } from "../sim/rivals";
import { trackOf } from "../sim/people";
import { createRace, step } from "../sim/race";
import { BIKES } from "../data/bikes";
import type { RaceState, SimEvent } from "../sim/types";
import { createMirror, freshMemory, pack, unpack, type Setup } from "./pack";

const people = ["player", "yeti", "momo", "dai", "hero", "baje", "thule", "chiya"].map((look) => ({ look }));
const setup = (over: Partial<Setup> = {}): Setup => ({ seed: 3, road: "pokhara", level: "normal", rivals: true, people, ...over });
const server = (s: Setup) => createRace({ map: mapById(s.road), seed: s.seed, level: s.level, playerBike: BIKES.commuter, people: s.people, rivals: s.rivals ? 7 : 0 });
/** Runs a race as the server would, sending through real text to one person's browser. */
function relay(s: Setup, me: string, ticks: number, look?: (real: RaceState, seen: RaceState, bytes: number) => void) {
  const real = server(s), seen = createMirror(s, me), memory = freshMemory(); let events: SimEvent[] = [];
  for (let i = 1; i <= ticks; i++) {
    step(real, Object.fromEntries(real.riders.filter((r) => r.kind === "player").map((r) => [r.id, r.mode === "riding" ? { ...drive(real, r, r.bike.topSpeed, null), attack: real.tick % 97 === 0 ? "punch" as const : null } : { throttle: true, brake: false, steer: 0, attack: null }])));
    events.push(...real.events);
    if (i % 3) continue;
    const text = JSON.stringify(pack(real, `person-${me}`, memory, events)); events = [];
    unpack(JSON.parse(text), seen); look?.(real, seen, text.length);
  }
  return { real, seen };
}

describe("a race as one browser is told of it", () => {
  test("you come first, called player, with everyone else after you", () => {
    const m = createMirror(setup(), "momo");
    expect(m.riders[0].id).toBe("player"); expect(m.riders[0].kind).toBe("player");
    expect(m.riders.slice(1, 8).map((r) => r.id)).toEqual(["person-player", "person-yeti", "person-dai", "person-hero", "person-baje", "person-thule", "person-chiya"]);
    expect(m.people).toBeNull();
  });
  test("everyone near is where the server has them, to 1 cm, and in the same state", () => {
    let near = 0;
    relay(setup({ people: people.slice(0, 3) }), "yeti", 5400, (real, seen) => {
      const me = real.riders.find((r) => r.id === "person-yeti")!;
      expect(seen.tick).toBe(real.tick); expect(seen.phase).toBe(real.phase);
      for (const r of real.riders) {
        if (r.z > me.z + 500 || r.z < me.z - 150) continue;
        const o = seen.riders.find((q) => q.id === (r === me ? "player" : r.id))!; near++;
        for (const k of ["z", "x", "y"] as const) if (Math.abs(o[k] - r[k]) > 0.01) throw new Error(`${r.id} ${k} ${o[k]} for ${r[k]} at ${real.tick}`);
        expect([o.mode, o.modeTicks, o.safeTicks, o.starting, o.cheerTicks, o.weapon, o.attack?.kind, o.attack?.side, o.attack?.tick, o.fallen === null, o.finishTick]).toEqual([r.mode, r.modeTicks, r.safeTicks, r.starting, r.cheerTicks, r.weapon, r.attack?.kind, r.attack?.side, r.attack?.tick, r.fallen === null, r.finishTick]);
        expect(Math.abs(o.speed - r.speed)).toBeLessThan(0.01); expect(Math.abs(o.stamina - r.stamina)).toBeLessThan(1);
        if (r.fallen) expect(Math.abs(o.fallen!.z - r.fallen.z)).toBeLessThan(0.01);
      }
    });
    expect(near).toBeGreaterThan(3000);
  });
  test("so is all that is on the road, and nothing is left lying about", () => {
    relay(setup({ road: "mustang", rivals: false }), "player", 6000, (real, seen) => {
      const me = real.riders[0], here = <T extends { z: number }>(l: T[]) => l.filter((v) => v.z < me.z + 490 && v.z > me.z - 140), id = (v: { id: number }) => v.id;
      expect(here(seen.vehicles).map(id).sort()).toEqual(here(real.vehicles).map(id).sort());
      for (const v of here(real.vehicles)) { const o = seen.vehicles.find((q) => q.id === v.id)!; if (Math.abs(o.z - v.z) > 0.01 || Math.abs(o.x - v.x) > 0.01) throw new Error(`${v.kind} ${v.id} at ${real.tick}`); expect([o.kind, o.w, o.l, o.look, Math.sign(o.speed)]).toEqual([v.kind, expect.closeTo(v.w, 1), expect.closeTo(v.l, 1), v.look, Math.sign(v.speed)]); }
      for (const b of here(real.prowlers)) { const o = seen.prowlers.find((q) => q.id === b.id)!; expect(o.mode).toBe(b.mode); expect(Math.abs(o.z - b.z)).toBeLessThan(0.01); }
      expect(seen.vehicles.every((v) => v.z < me.z + 520 && v.z > me.z - 170)).toBe(true);
    });
  });
  test("your own police record fills the places solo uses", () => {
    const s = setup({ people: people.slice(0, 2) }), real = server(s), seen = createMirror(s, "yeti"), memory = freshMemory();
    const [a, b] = real.riders, cop = real.riders.find((r) => r.kind === "police")!;
    Object.assign(trackOf(real, a), { heat: 90 }); Object.assign(trackOf(real, b), { heat: 42, pursuers: [cop.id], arresting: cop.id, mercyUntil: 77 });
    unpack(JSON.parse(JSON.stringify(pack(real, b.id, memory, []))), seen);
    expect(seen.heat).toBe(42); expect(seen.pursuers).toEqual([cop.id]); expect(seen.arresting).toBe(cop.id); expect(seen.mercyUntil).toBe(77);
  });
  test("what happens is told once, with you as player; other people's police stay their own business", () => {
    const s = setup({ people: people.slice(0, 2) }), real = server(s), seen = createMirror(s, "yeti"), memory = freshMemory();
    const send = (events: SimEvent[]) => { unpack(JSON.parse(JSON.stringify(pack(real, "person-yeti", memory, events))), seen); return seen.events; };
    expect(send([{ type: "hit", rider: "person-yeti", other: "person-player", kind: "kick" }])).toEqual([{ type: "hit", rider: "player", other: "person-player", kind: "kick" }]);
    expect(send([{ type: "bump", rider: "person-yeti", other: "rail" }])).toEqual([{ type: "bump", rider: "player", other: "rail" }]);
    expect(send([{ type: "alarm", rider: "rival-0", other: "person-player" }, { type: "heat", rider: "person-player" }, { type: "lead", rider: "person-player" }])).toEqual([]);
    expect(send([])).toEqual([]);
  });
  test("coming back after a break starts from a full account", () => {
    const s = setup(), real = server(s); for (let i = 0; i < 1500; i++) step(real, {});
    const seen = createMirror(s, "hero"); unpack(JSON.parse(JSON.stringify(pack(real, "person-hero", freshMemory(), []))), seen);
    for (const r of real.riders) expect(Math.abs(seen.riders.find((o) => o.id === (r.id === "person-hero" ? "player" : r.id))!.z - r.z)).toBeLessThan(0.01);
  });
  test.each(MAPS.map((m) => m.id))("%s takes at most 25 KB a second with eight people", (road) => {
    let sent = 0, n = 0, worst = 0; const second: number[] = [];
    relay(setup({ road, seed: 7 }), "thule", 60 * 120, (_, __, bytes) => { sent += bytes; second.push(bytes); if (second.length > 20) second.shift(); if (n++ > 20) worst = Math.max(worst, second.reduce((a, b) => a + b)); });
    expect(sent / n).toBeLessThan(1250); expect(worst).toBeLessThan(25_000);
  });
});
