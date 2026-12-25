import { describe, expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { MAPS } from "../data/maps";
import { chasedBy, peopleIn, trackOf } from "./people";
import { createRace, IDLE, step } from "./race";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import type { Input, MapDef, RaceState, Rider } from "./types";

const GO: Input = { ...IDLE, throttle: true };
/** A race already under way, with nothing else on the road unless asked for. */
function together(looks = ["player", "yeti"], over: { map?: MapDef; rivals?: number; traffic?: boolean; seed?: number } = {}): RaceState {
  const s = createRace({ map: over.map ?? flatMap(), seed: over.seed ?? 1, playerBike: BIKES.commuter, people: looks.map((look) => ({ look })), rivals: over.rivals ?? 0 });
  s.phase = "racing";
  if (!over.traffic) s.vehicles = [];
  return s;
}
const cops = (s: RaceState) => s.riders.filter((r) => r.kind === "police");
const all = (s: RaceState, input: Input) => Object.fromEntries(peopleIn(s).map((p) => [p.id, input]));
const run = (s: RaceState, ticks: number, input: Input = IDLE, each?: () => void) => { const seen: RaceState["events"] = []; for (let i = 0; i < ticks; i++) { each?.(); step(s, all(s, input)); seen.push(...s.events); } return seen; };
const put = (r: Rider, over: Partial<Rider>) => Object.assign(r, over);

describe("the field", () => {
  test("people come first under their own names, and the computer takes the riders left over", () => {
    const s = together(["player", "yeti", "momo"], { rivals: 7 });
    expect(s.riders.slice(0, 3).map((r) => [r.id, r.kind])).toEqual([["person-player", "player"], ["person-yeti", "player"], ["person-momo", "player"]]);
    expect(s.riders.filter((r) => r.kind === "rival").map((r) => r.id)).toEqual(["rival-0", "rival-1", "rival-2", "rival-5", "rival-6"]);
    expect(new Set(s.riders.filter((r) => r.kind !== "police").map((r) => `${r.z} ${r.x}`)).size).toBe(8);
  });
  test("alone, the race itself is the one record, as it always was", () => {
    const s = createRace({ map: flatMap(), seed: 1, playerBike: BIKES.commuter });
    expect(s.people).toBeNull(); expect(trackOf(s, s.riders[0])).toBe(s); expect(peopleIn(s)).toEqual([s.riders[0]]);
  });
  test("a person who says nothing is ridden by the computer; one who lets go is not", () => {
    const s = together(["player", "yeti"]), [a, b] = s.riders;
    for (let i = 0; i < 600; i++) step(s, { [a.id]: IDLE });
    expect(b.z).toBeGreaterThan(150); expect(a.speed).toBe(0);
  });
});

describe("police", () => {
  test("each person is wanted for what they did", () => {
    const s = together(), [a, b] = s.riders, c = cops(s)[0];
    put(a, { z: c.z - 20 }); put(b, { z: c.z - 21, x: 2 });
    crash(s, c, a.id); const e = s.events; step(s, all(s, IDLE)); expect(e.length).toBe(1);
    trackOf(s, a).heat = 60; run(s, 5);
    expect(trackOf(s, a).heat).toBeGreaterThan(50); expect(trackOf(s, b).heat).toBe(0); expect(trackOf(s, b).pursuers).toEqual([]);
  });
  test("an officer is never after two people, and the most wanted comes first", () => {
    const s = together(["player", "yeti", "momo"]), [a, b, d] = s.riders;
    let most = 0;
    run(s, 900, GO, () => {
      [[a, 30], [b, 95], [d, 60]].forEach(([r, heat]) => { const t = trackOf(s, r as Rider); t.heat = heat as number; t.lastOffence = s.tick; Object.assign(r as Rider, { stamina: 100, frame: 100 }); });
      const after = peopleIn(s).flatMap((p) => trackOf(s, p).pursuers);
      expect(new Set(after).size).toBe(after.length); most = Math.max(most, after.length);
    });
    expect(most).toBeGreaterThan(0);
    for (const c of cops(s)) if (chasedBy(s, c.id)) expect(trackOf(s, chasedBy(s, c.id)!).pursuers).toContain(c.id);
    const one = together(["player", "yeti"]), [low, high] = one.riders; one.riders = one.riders.filter((r) => r.kind !== "police" || r.id === "police-0");
    trackOf(one, low).heat = 30; trackOf(one, high).heat = 95; run(one, 1);
    expect([trackOf(one, low).pursuers, trackOf(one, high).pursuers]).toEqual([[], ["police-0"]]);
  });
  test("only the one who is caught is arrested, and the race goes on", () => {
    const s = together(), [a, b] = s.riders, c = cops(s)[0];
    put(a, { z: 500, x: 0 }); put(b, { z: 800 }); trackOf(s, a).pursuers = [c.id];
    const seen = run(s, 200, IDLE, () => { put(c, { z: 500, x: 1.5, speed: 0, mode: "riding" }); trackOf(s, a).heat = 40; });
    expect(seen.filter((e) => e.type === "busted").map((e) => e.rider)).toEqual([a.id]);
    expect([a.mode, b.mode, s.phase]).toEqual(["busted", "riding", "racing"]);
  });
  test("whoever is felled by an officer is arrested by that officer", () => {
    const s = together(), [a, b] = s.riders, c = cops(s)[0];
    put(a, { z: 500, speed: 20 }); put(b, { z: 505 }); put(c, { z: 498, speed: 20, x: a.x });
    crash(s, a, c.id);
    expect([trackOf(s, a).arresting, trackOf(s, b).arresting]).toEqual([c.id, null]);
  });
});

describe("the road", () => {
  test("no vehicle appears near anyone, whoever is there", () => {
    const back = (z1: number, z2: number) => {
      const s = together(["player", "yeti"], { traffic: true }); let n = 0;
      for (let i = 0; i < 6000; i++) { put(s.riders[0], { z: z1, mode: "riding", speed: 0 }); put(s.riders[1], { z: z2, mode: "riding", speed: 0 }); const was = new Map(s.vehicles.map((v) => [v.id, v.z])); step(s, all(s, IDLE)); n += s.vehicles.filter((v) => v.z < 50 && was.get(v.id)! > 1000).length; }
      return n;
    };
    expect(back(3000, 3100)).toBeGreaterThan(0); expect(back(20, 3000)).toBe(0); expect(back(3000, 20)).toBe(0);
  });
  test("a hillside comes down ahead of the first to arrive, but never on top of anyone", () => {
    const slid = (z1: number, z2: number) => { const s = together(); s.slides = [1000]; put(s.riders[0], { z: z1 }); put(s.riders[1], { z: z2 }); run(s, 1); return s.vehicles.filter((v) => v.kind === "rock").length; };
    expect(slid(100, 200)).toBe(0); expect(slid(100, 800)).toBe(9); expect(slid(800, 100)).toBe(9); expect(slid(800, 950)).toBe(0);
  });
  test("a vehicle fells each person who hits it, once", () => {
    const s = together(), [a, b] = s.riders;
    s.vehicles = [{ id: 7, kind: "bus", z: 520, x: 0, speed: 0, w: 2.5, l: 9.5 }];
    put(a, { z: 505, x: 0, speed: 35 }); put(b, { z: 495, x: 0.6, speed: 35 });
    const seen = run(s, 60, GO).filter((e) => e.type === "crash" && e.other === "vehicle-7").map((e) => e.rider);
    expect(seen.sort()).toEqual([a.id, b.id].sort());
    expect([trackOf(s, a).knocked, trackOf(s, b).knocked]).toEqual([[7], [7]]);
  });
  test("animals go for whoever is nearest", () => {
    const s = together(), [a, b] = s.riders;
    s.prowlers = [{ id: 1, kind: "dog", z: 520, x: 6, y: 0, speed: 0, vx: 0, way: 0, side: 1, mode: "wait", ticks: 0, rest: 0 }];
    put(a, { z: 100, speed: 0 }); put(b, { z: 495, x: 0, speed: 25 });
    expect(run(s, 30, GO).find((e) => e.type === "growl")?.rider).toBe(b.id);
  });
});

describe("each other", () => {
  test("a kick sends a friend over the edge", () => {
    const map = { ...flatMap(), edge: "river" as const, drop: 6 }; map.segments = map.segments.map((g) => ({ ...g, lake: 9 }));
    const s = together(["player", "yeti"], { map }), [a, b] = s.riders;
    put(b, { z: 500, x: -4.4, speed: 15 }); put(a, { z: 500, x: -3, speed: 15 });
    step(s, { [a.id]: { ...GO, attack: "kick" }, [b.id]: GO });
    const seen = run(s, 200, GO);
    expect(seen).toContainEqual(expect.objectContaining({ type: "splash", rider: b.id }));
  });
  test("someone on foot can be run down by a friend", () => {
    const s = together(), [a, b] = s.riders;
    put(b, { z: 500, x: 0, speed: 10 }); crash(s, b); run(s, 80, IDLE, () => put(a, { z: 100 }));
    put(a, { z: b.z - 8, x: b.x, speed: 30 });
    expect(run(s, 30, GO, () => put(a, { x: b.x }))).toContainEqual(expect.objectContaining({ type: "trample", rider: a.id, other: b.id }));
  });
  test("both hear when the lead changes hands", () => {
    const s = together(), [a, b] = s.riders;
    put(a, { z: 500 }); put(b, { z: 400 }); run(s, 1); put(b, { z: 600 });
    expect(run(s, 1).filter((e) => /lead/.test(e.type)).map((e) => [e.type, e.rider])).toEqual([["lostlead", a.id], ["lead", b.id]]);
  });
});

describe("nobody is out early", () => {
  const back = (s: RaceState, r: Rider) => { const half = s.map.half ?? 5; expect(r).toMatchObject({ mode: "riding", frame: 100, stamina: 100, fallen: null, starting: 0 }); expect(r.safeTicks).toBeGreaterThan(120); expect(Math.abs(r.x)).toBeLessThan(half); };
  for (const mode of ["wrecked", "busted"] as const) test(`${mode}, a person is back on the road after 8 seconds`, () => {
    const s = together(), a = s.riders[0];
    put(a, { mode, modeTicks: 0, z: 700, x: -14, frame: 0, speed: 0, fallen: { z: 700, x: -3, y: 0, speed: 0, vx: 0, vy: 0 } }); trackOf(s, a).heat = 80;
    run(s, 478); expect(a.mode).toBe(mode);
    run(s, 4); back(s, a); expect(a.z).toBeCloseTo(700, 0); expect(trackOf(s, a).heat).toBe(0); expect(trackOf(s, a).pursuers).toEqual([]);
    expect(s.phase).toBe("racing");
  });
  test("alone, it is still the end", () => {
    const s = createRace({ map: flatMap(), seed: 1, playerBike: BIKES.commuter }); s.phase = "racing"; s.riders[0].mode = "wrecked"; step(s, { player: IDLE });
    expect(s.phase).toBe("over");
  });
});

describe("the end", () => {
  test("the race is over when everyone has finished, whatever the computer is doing", () => {
    const s = together(["player", "yeti"], { rivals: 7 }), [a, b] = s.riders;
    put(a, { z: s.map.length - 1, speed: 30 }); run(s, 10, GO); expect([a.mode, s.phase]).toEqual(["finished", "racing"]);
    put(b, { z: s.map.length - 1, speed: 30 }); run(s, 10, GO); expect(s.phase).toBe("over");
  });
  test("or 90 seconds after the first of them", () => {
    const s = together(), a = s.riders[0];
    put(a, { z: s.map.length - 1, speed: 30 }); while (a.mode !== "finished") run(s, 1);
    const at = s.tick;
    while (s.phase !== "over") run(s, 1);
    expect(s.tick - at).toBe(5400);
  });
});

test("eight people, ridden by the computer, get to the end of every road", () => {
  for (const map of MAPS) {
    const s = createRace({ map, seed: 3, playerBike: BIKES.commuter, people: ["player", "chiya", "thule", "baje", "momo", "yeti", "hero", "dai"].map((look) => ({ look })), level: "hard" });
    while (s.phase !== "over" && s.tick < 30_000) step(s, {});
    expect(s.phase, map.id).toBe("over");
    for (const r of s.riders) expect([r.z, r.x, r.y, r.speed].every(Number.isFinite), `${map.id} ${r.id}`).toBe(true);
    expect(peopleIn(s).filter((r) => r.finishTick !== null).length, map.id).toBeGreaterThanOrEqual(5);
  }
}, 120_000);
