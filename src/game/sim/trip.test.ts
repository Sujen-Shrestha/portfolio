import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { legRivals, legRules, placeOf } from "../data/legs";
import { step } from "./race";
import { roadAt } from "./track";
import { scripted } from "./testkit";
import { aheadMap, crossed, nextLeg, startTrip, tripMetres, type Trip } from "./trip";
import type { Input } from "./types";

const GAS: Input = { throttle: true, brake: false, steer: 0, attack: null };
/** A trip with its rider a little short of the gate and nobody else about. */
function near(metres: number, what: object = {}, seed = 5): Trip {
  const t = startTrip(seed, BIKES.commuter), s = t.race;
  s.phase = "racing"; s.vehicles = []; s.prowlers = []; s.riders = s.riders.filter((r) => r.kind !== "rival");
  Object.assign(s.riders[0], { z: s.map.length - metres, x: 0, speed: 30, ...what });
  return t;
}
const ride = (t: Trip, input = GAS, ticks = 600) => { for (let i = 0; i < ticks && t.race.phase !== "over"; i++) step(t.race, { player: input }); return t; };

test("a trip sets off from Mustang, gently", () => {
  const t = startTrip(9, BIKES.commuter);
  expect(t).toMatchObject({ seed: 9, leg: 1, before: 0, reached: 0 });
  expect(t.race.map.id).toBe("mustang");
  expect(t.race.phase).toBe("countdown");
  expect(t.race.rules).toEqual(legRules(1));
  expect(t.race.riders.filter((r) => r.kind === "rival").length).toBe(legRivals(1));
  expect(tripMetres(t)).toBe(0);
  expect(t.race.map.gate).toEqual({ ne: "पोखरा", en: "Pokhara" });
});

test("the gate leads to the next place, with everything the rider had", () => {
  const t = ride(near(20, { stamina: 44, weapon: "chain", frame: 50 }));
  t.race.heat = 40;
  expect(crossed(t)).toBe(true);
  const p = t.race.riders[0], at = { speed: p.speed, x: p.x, stamina: p.stamina }, n = nextLeg(t), q = n.race.riders[0];
  expect(n).toMatchObject({ seed: t.seed, leg: 2, reached: 1, before: tripMetres(t) });
  expect(tripMetres(n)).toBeCloseTo(tripMetres(t), 5);
  expect(n.race.map.id).toBe("pokhara");
  expect(n.race.rules).toEqual(legRules(2));
  expect(at.stamina).toBeLessThan(60);
  expect(q).toMatchObject({ speed: at.speed, stamina: at.stamina, weapon: "chain", frame: 70, mode: "riding", bike: p.bike });
  expect(q.x).toBeCloseTo(at.x, 5);
  expect(n.race.heat).toBe(40);
});
test("a new place mends one fall's worth, and never more than new", () => {
  expect(nextLeg(ride(near(20, { frame: 95 }))).race.riders[0].frame).toBe(100);
});
test("a wide road leading to a narrow one leaves the rider on it", () => {
  const t = near(5, { x: 0 });
  t.leg = 4; ride(t); t.race.riders[0].x = 9; // Chitwan's 7 to Kathmandu's 4.6
  const n = nextLeg(t), q = n.race.riders[0], road = roadAt(n.race.map, q.z, q.x);
  expect(n.race.map.id).toBe("kathmandu");
  expect(Math.abs(q.x - road.x)).toBeLessThan(road.half);
});

test("the rider arrives racing, protected, with the road ahead clear", () => {
  for (let leg = 1; leg <= 13; leg++) {
    const t = ride(near(20, {}, leg)); t.leg = leg;
    const s = nextLeg(t).race, p = s.riders[0];
    expect(s.phase).toBe("racing");
    expect(p.safeTicks).toBe(120);
    expect(s.mercyUntil - s.tick).toBe(120);
    const close = (z: number) => Math.abs(z - p.z) < 150;
    expect(s.vehicles.filter((v) => close(v.z)), `leg ${leg}`).toEqual([]);
    expect(s.prowlers.filter((v) => close(v.z))).toEqual([]);
    expect(s.riders.filter((r) => r.kind === "rival" && close(r.z))).toEqual([]);
    expect(s.riders.filter((r) => r.kind === "rival").length).toBe(legRivals(leg + 1));
  }
});
test("rivals are met on the way, not all left behind or gone from sight", () => {
  const t = nextLeg(ride(near(20))), p = t.race.riders[0];
  const ahead = t.race.riders.filter((r) => r.kind === "rival").map((r) => r.z - p.z);
  expect(ahead.every((d) => d >= 150 && d < 700)).toBe(true);
  expect(t.race.riders.filter((r) => r.kind === "rival").every((r) => r.speed > 20)).toBe(true);
});

test("officers on the rider's tail come along; without heat none do", () => {
  const t = near(20); t.race.heat = 90;
  const cops = t.race.riders.filter((r) => r.kind === "police"); t.race.pursuers = cops.map((c) => c.id);
  cops.forEach((c) => { c.z = t.race.map.length - 60; c.speed = 30; });
  ride(t, GAS, 100);
  expect(crossed(t)).toBe(true);
  t.race.heat = 90;
  const s = nextLeg(t).race, p = s.riders[0], after = s.riders.filter((r) => s.pursuers.includes(r.id));
  expect(after.length).toBe(1);
  for (const c of after) { expect(p.z - c.z).toBeGreaterThanOrEqual(30); expect(p.z - c.z).toBeLessThanOrEqual(60); expect(c.z).toBeGreaterThan(0); expect(c.speed).toBeCloseTo(p.speed, 5); }
  t.race.heat = 0; t.race.pursuers = [];
  expect(nextLeg(t).race.pursuers).toEqual([]);
});

test("however the rider crosses, they arrive upright", () => {
  for (const what of [{ y: 1.4, vy: 3 }, { vx: 6, slide: 5, slip: 3 }, { attack: { kind: "kick", side: 1, tick: 3, landed: false } }, { cheerTicks: 50, cheerFor: "rival-0" }]) {
    const t = ride(near(10, what)); expect(crossed(t)).toBe(true);
    const q = nextLeg(t).race.riders[0];
    expect(q).toMatchObject({ mode: "riding", y: 0, vy: 0, vx: 0, slip: 0, slide: 0, attack: null, fallen: null, cheerTicks: 0, finishTick: null });
  }
});

test("each ending ends the trip there, even on the last metre", () => {
  const over = (t: Trip) => { expect(t.race.phase).toBe("over"); expect(crossed(t)).toBe(false); };
  // Pokhara's lake, Sindhuli's cliff.
  for (const leg of [2, 6]) {
    const t = near(1); t.leg = leg - 1; ride(t); const n = nextLeg(t), s = n.race;
    expect(s.map.edge).toBe(leg === 2 ? "lake" : "cliff");
    s.vehicles = []; s.riders = [s.riders[0]]; s.map.segments.forEach((g) => { g.rail = undefined; g.props = []; });
    Object.assign(s.riders[0], { z: s.map.length - 0.2, x: -17.9, speed: 30 });
    over(ride(n, GAS, 5));
    expect(s.riders[0].mode).toBe("wrecked");
  }
  const dead = near(0.3, { mode: "crashed", modeTicks: 500, speed: 0, frame: 0 }); dead.race.riders[0].fallen = { z: dead.race.map.length - 0.3, x: 0, y: 0, speed: 0, vx: 0, vy: 0 };
  over(ride(dead, GAS, 900)); expect(dead.race.riders[0].mode).toBe("wrecked");
  const caught = near(0.5, { speed: 0 }), c = caught.race.riders.find((r) => r.kind === "police")!;
  caught.race.heat = 90; caught.race.pursuers = [c.id]; Object.assign(c, { z: caught.race.map.length - 2, x: 1 });
  over(ride(caught, { ...GAS, throttle: false, brake: true }, 120)); expect(caught.race.riders[0].mode).toBe("busted");
});

test("distance only grows, and the same riding gives the same trip", () => {
  const go = () => {
    let t = startTrip(4, BIKES.commuter), last = 0;
    const seen: number[] = [];
    while (t.leg < 3 && t.race.phase !== "over") {
      step(t.race, { player: scripted(t.race) });
      if (t.race.tick % 60 === 0) { t.race.riders[0].frame = 100; t.race.riders[0].stamina = 100; }
      if (crossed(t)) t = nextLeg(t);
      const m = tripMetres(t);
      expect(m).toBeGreaterThanOrEqual(last - 1e-9); last = m;
      if (t.race.tick % 300 === 0) seen.push(m, t.race.rng);
    }
    return { leg: t.leg, last, seen };
  };
  const a = go();
  expect(a.leg).toBe(3);
  expect(go()).toEqual(a);
}, 60_000);

test("a road built in advance is the one that would have been built", () => {
  const t = ride(near(20)), map = aheadMap(t);
  expect(map.id).toBe(placeOf(2));
  expect(nextLeg(t, map).race.map).toBe(map);
  expect(nextLeg(t).race.map).toEqual(map);
});
