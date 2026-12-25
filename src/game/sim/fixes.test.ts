import { describe, expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { bridge, rail } from "../data/course";
import { createRace, IDLE, step } from "./race";
import { crash } from "./riding";
import { flatMap } from "./testkit";
import type { Input, MapDef, RaceState, SimEvent, VehicleKind } from "./types";

const gas: Input = { ...IDLE, throttle: true };
function scene(map: MapDef = flatMap()): RaceState {
  const s = createRace({ map, seed: 4, playerBike: BIKES.commuter, rivals: 1 });
  s.phase = "racing"; s.vehicles = [];
  Object.assign(s.riders[0], { z: 5000, x: 0, speed: 25 });
  Object.assign(s.riders[1], { z: 9000, x: 0, speed: 0, weapon: null });
  return s;
}
const cops = (s: RaceState) => s.riders.filter((r) => r.kind === "police");
const run = (s: RaceState, n: number, player: Input = IDLE, each?: () => void) => { const seen: SimEvent[] = []; for (let i = 0; i < n; i++) { step(s, { player, "rival-0": IDLE }); seen.push(...s.events); each?.(); } return seen; };

describe("a vehicle already passed", () => {
  const met = (gap: number, theirs: number, mine: number, kind: VehicleKind = "truck") => {
    const s = scene(), p = s.riders[0]; p.speed = mine;
    s.vehicles = [{ id: 1, kind, z: p.z + gap, x: 0.4, speed: theirs, w: 2.4, l: 7 }];
    run(s, 1);
    return p;
  };
  test("cannot knock the player off, whether oncoming or overtaken", () => {
    expect(met(-2, -13, 30).mode).toBe("riding");
    expect(met(-2, 13, 38).mode).toBe("riding");
  });
  test("costs no speed either", () => expect(met(-2, -13, 30).speed).toBeGreaterThan(29));
  test("one in front still does", () => expect(met(4, -13, 30).mode).toBe("crashed"));
});

describe("a bike lying in the road", () => {
  const over = (who: 0 | 1) => {
    const s = scene(), r = s.riders[who], o = s.riders[who ? 0 : 1];
    Object.assign(r, { z: 5000, x: 0, speed: 30 });
    Object.assign(o, { z: 5030, x: 4, speed: 0, mode: "crashed", modeTicks: 0, fallen: { z: 5012, x: 0.2, y: 0, vx: 0, vy: 0, speed: 0 } });
    let high = 0;
    const seen = run(s, 60, IDLE, () => { high = Math.max(high, r.y); });
    return { r, high, bumps: seen.filter((e) => e.type === "bump" && e.rider === r.id && e.other === "wreck").length };
  };
  test("bounces a rider once instead of throwing them", () => {
    for (const who of [0, 1] as const) {
      const { r, high, bumps } = over(who);
      expect(r.mode).toBe("riding");
      expect(bumps).toBe(1);
      expect(high).toBeGreaterThan(0.1);
      expect(r.speed).toBeGreaterThan(18);
    }
  });
});

describe("officers and rivals", () => {
  const passing = (gap: number, speed: number) => { const s = scene(), c = cops(s)[0]; s.riders[0].z = 500; Object.assign(c, { z: 5000 }); Object.assign(s.riders[1], { z: 5000 + gap, speed }); run(s, 1); return c.target; };
  test("an officer sets off after a rival well before they are level", () => expect(passing(-80, 35)).toBe("rival-0"));
  test("and after one who is not flat out", () => expect(passing(-20, 20)).toBe("rival-0"));
  test("is ready for the next one within three seconds", () => {
    const s = scene(), c = cops(s)[0], r = s.riders[1];
    Object.assign(c, { z: 7000, target: r.id, huntTicks: 1 });
    run(s, 180, IDLE, () => Object.assign(r, { z: c.z - 10, speed: 30, mode: "riding" }));
    expect(c.target).toBe(r.id);
  });
  test("they lay into rivals on every level, Easy too", () => {
    let hits = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const s = createRace({ map: flatMap(), seed, playerBike: BIKES.commuter, rivals: 1, level: "easy" }), c = cops(s)[0], r = s.riders[1];
      s.phase = "racing"; s.vehicles = [];
      Object.assign(c, { z: 5000, speed: 25, x: 1.5, target: r.id, huntTicks: 840 }); Object.assign(r, { z: 5000, x: 0, speed: 25 });
      run(s, 600, IDLE, () => { Object.assign(r, { stamina: 100, speed: 25, mode: "riding" }); hits += s.events.filter((e) => e.type === "hit" && e.rider === c.id && e.other === r.id).length; });
    }
    expect(hits).toBeGreaterThanOrEqual(16);
  });
  test("one busy with a rival leaves the player to an officer who is free", () => {
    const s = scene(), [a, b] = cops(s);
    Object.assign(a, { z: 4980, speed: 25, target: "rival-0", huntTicks: 600 }); Object.assign(b, { z: 4950 }); Object.assign(s.riders[1], { z: 5000, x: 3, speed: 25 });
    s.heat = 40; run(s, 1);
    expect(s.pursuers).toEqual([b.id]);
    expect(a.target).toBe("rival-0");
  });
});

describe("an officer who brings the player down", () => {
  const felled = (speed: number, heat: number, map = flatMap()) => {
    const s = scene(map), p = s.riders[0], c = cops(s)[0];
    cops(s).slice(1).forEach((o, i) => { o.z = 12000 + i * 500; });
    Object.assign(p, { speed, x: 0 }); Object.assign(c, { z: 5000, x: 1.2, speed, mode: "riding" });
    s.heat = heat;
    crash(s, p, c.id);
    run(s, 500, gas);
    return p.mode;
  };
  test("makes the arrest, at any speed", () => { for (const v of [15, 25, 36]) expect(felled(v, 40), `${v} m/s`).toBe("busted"); });
  test("even if they were not after the player", () => expect(felled(30, 0)).toBe("busted"));
  test("on snow too", () => { const m = flatMap(); m.segments.forEach((g) => { g.surface = "snow"; }); expect(felled(30, 40, m)).toBe("busted"); });
  test("a blow landed just before a fall counts", () => {
    const s = scene(), p = s.riders[0], c = cops(s)[0];
    Object.assign(c, { z: 5000, x: 1.2, speed: 25 }); Object.assign(p, { lastHitBy: c.id, lastHitTick: s.tick });
    crash(s, p, "vehicle-3"); run(s, 500, gas);
    expect(p.mode).toBe("busted");
  });
});

describe("a kick beside a drop", () => {
  const cliff = () => { const m: MapDef = { ...flatMap(), half: 5, edge: "cliff" }; m.segments.forEach((g) => { g.lake = 13; }); rail(m.segments, 0, 9000); return m; };
  const shore = () => { const m: MapDef = { ...flatMap(), half: 7, edge: "lake" }; m.segments.forEach((g) => { g.lake = 14; }); return m; };
  const span = () => { const m: MapDef = { ...flatMap(), half: 5 }; bridge(m.segments, 5, 4800, 5600); return m; };
  const hit = (map: MapDef, kind: "rival" | "police", side: -1 | 1, attack: "kick" | "punch" = "kick", x?: number, stamina = 100) => {
    const s = scene(map), p = s.riders[0], b = kind === "rival" ? s.riders[1] : cops(s)[0], at = x ?? (map.half! - 0.6) * side;
    cops(s).forEach((c, i) => { if (c !== b) c.z = 12000 + i * 500; });
    Object.assign(p, { x: at - side * 1.2, speed: 20 }); Object.assign(b, { z: 5000, x: at, speed: 20, stamina });
    const seen = run(s, 1, { ...IDLE, attack }), more = run(s, 90, IDLE);
    return { gone: b.mode === "wrecked" && [...seen, ...more].some((e) => e.type === "splash" && e.rider === b.id), player: p.mode };
  };
  test("sends rivals and officers over a barrier, into the water and off a bridge", () => {
    for (const kind of ["rival", "police"] as const) {
      expect(hit(cliff(), kind, -1), `${kind} cliff`).toEqual({ gone: true, player: "riding" });
      expect(hit(shore(), kind, -1).gone, `${kind} shore`).toBe(true);
      for (const side of [-1, 1] as const) expect(hit(span(), kind, side).gone, `${kind} bridge ${side}`).toBe(true);
    }
  });
  test("so does one that takes the last of their stamina", () => expect(hit(cliff(), "rival", -1, "kick", undefined, 5).gone).toBe(true));
  test("a punch does not, nor a kick in the middle of the road, nor away from the drop", () => {
    expect(hit(cliff(), "rival", -1, "punch").gone).toBe(false);
    expect(hit(cliff(), "rival", -1, "kick", 0).gone).toBe(false);
    expect(hit(cliff(), "rival", 1).gone).toBe(false);
  });
});
