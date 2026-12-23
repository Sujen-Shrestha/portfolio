import { expect, test } from "vitest";
import { createRace, IDLE, step } from "./race";
import { BIKES } from "../data/bikes";
import type { AttackKind, Input, MapDef, RaceState, SimEvent } from "./types";

const map: MapDef = {
  id: "t", course: "t", name: "t", nepali: "t", theme: "pokhara", rough: 1, about: { ne: "t", en: "t" }, length: 20000,
  segments: Array.from({ length: 4200 }, () => ({ curve: 0, y: 0, surface: "tar" as const, props: [] })),
};
const gas: Input = { ...IDLE, throttle: true };
const hit = (attack: AttackKind, steer = 0): Input => ({ ...gas, attack, steer });

/** Player at x = 0 with rival-0 beside them, both at 20 m/s. */
function duel(dx = 1.2, dz = 0): RaceState {
  const s = createRace({ map, seed: 3, playerBike: BIKES.commuter, rivals: 2 });
  s.phase = "racing";
  s.vehicles = [];
  const [p, r, far] = s.riders;
  Object.assign(p, { z: 500, x: 0, speed: 20, weapon: null });
  Object.assign(r, { z: 500 + dz, x: dx, speed: 20, weapon: null });
  Object.assign(far, { z: 1500, x: 0, speed: 0, weapon: null });
  return s;
}
const tick = (s: RaceState, player: Input = gas, rival: Input = gas) => {
  s.vehicles = s.vehicles.filter((v) => v.id >= 900);
  step(s, { player, "rival-0": rival, "rival-1": IDLE });
};
function events(s: RaceState, n: number, type: SimEvent["type"]) {
  const out: { at: number; e: SimEvent }[] = [];
  for (let i = 1; i <= n; i++) { tick(s); s.events.filter((e) => e.type === type).forEach((e) => out.push({ at: i, e })); }
  return out;
}

test("a punch lands once, 6 ticks after it starts", () => {
  const s = duel();
  tick(s, hit("punch"));
  const hits = events(s, 40, "hit");
  expect(hits).toHaveLength(1);
  expect(hits[0].at).toBe(6);
  expect(hits[0].e).toMatchObject({ rider: "player", other: "rival-0", kind: "punch" });
  expect(s.riders[1].stamina).toBe(88);
});

test("holding the button does not restart an attack early", () => {
  const s = duel();
  let starts = 0;
  for (let i = 0; i < 22; i++) { tick(s, hit("punch")); if (s.riders[0].attack?.tick === 0) starts++; }
  expect(starts).toBe(1);
});

test("an unsteered attack goes toward the nearest rider", () => {
  const s = duel(-1.2);
  tick(s, hit("punch"));
  expect(s.riders[0].attack?.side).toBe(-1);
});

test("a blow goes toward the only enemy in reach, even while steering away", () => {
  for (const at of [1.2, -1.2]) for (const kind of ["punch", "kick"] as const) {
    const s = duel(at);
    tick(s, hit(kind, -Math.sign(at)));
    expect(s.riders[0].attack?.side).toBe(Math.sign(at));
    expect(events(s, 30, "hit").filter((h) => h.e.rider === "player")).toHaveLength(1);
  }
});
test("with an enemy on each side, steering picks which one", () => {
  for (const side of [1, -1]) {
    const s = duel(1.2);
    Object.assign(s.riders[2], { z: 500, x: -1, speed: 20 });
    tick(s, hit("punch", side));
    expect(s.riders[0].attack?.side).toBe(side);
    expect(events(s, 12, "hit")[0].e.other).toBe(side > 0 ? "rival-0" : "rival-1");
  }
});
test("an enemy who crosses over during the wind-up is still hit, on the side they are now", () => {
  const s = duel(1.2);
  tick(s, hit("kick"));
  for (let i = 0; i < 5; i++) tick(s);
  s.riders[1].x = s.riders[0].x - 1.2;
  tick(s);
  expect(s.riders[0].attack?.side).toBe(-1); // the drawing turns with it
  expect(events(s, 20, "hit")).toHaveLength(1);
  expect(s.riders[1].vx).toBeLessThan(0);
});
test("with nobody near, a swing goes the way you steer", () => {
  const s = duel(9);
  tick(s, hit("punch", -1));
  expect(s.riders[0].attack?.side).toBe(-1);
});

test("a rider out of reach is not hit", () => {
  const s = duel(1.2, 4);
  tick(s, hit("kick"));
  expect(events(s, 40, "hit")).toHaveLength(0);
});

test("a kick shoves a rider into a truck, which crashes them", () => {
  const s = duel(1.2);
  s.vehicles.push({ id: 900, kind: "truck", z: 516, x: 3.6, speed: 0, w: 2.2, l: 7 });
  tick(s, hit("kick"));
  const crashes = events(s, 60, "crash");
  expect(crashes.map((c) => c.e.rider)).toEqual(["rival-0"]);
});

test("punching during a weapon wind-up steals the weapon", () => {
  const s = duel();
  s.riders[1].weapon = "lathi";
  tick(s, hit("punch"), hit("weapon"));
  const steals = events(s, 10, "steal");
  expect(steals[0].e).toMatchObject({ rider: "player", other: "rival-0" });
  expect(s.riders[0].weapon).toBe("lathi");
  expect(s.riders[1].weapon).toBeNull();
  expect(s.riders[1].attack).toBeNull();
});

test("swinging without a weapon does nothing", () => {
  const s = duel();
  tick(s, hit("weapon"));
  expect(s.riders[0].attack).toBeNull();
});

test("crashed riders cannot attack or be hit", () => {
  const s = duel();
  Object.assign(s.riders[1], { mode: "crashed", modeTicks: 0 });
  tick(s, hit("punch"), hit("punch"));
  expect(s.riders[1].attack).toBeNull();
  expect(events(s, 20, "hit")).toHaveLength(0);
});

test("stamina recovers at 6 per second after 4 quiet seconds", () => {
  const s = duel();
  Object.assign(s.riders[1], { stamina: 50, lastHitTick: s.tick });
  for (let i = 0; i < 239; i++) tick(s);
  expect(s.riders[1].stamina).toBe(50);
  for (let i = 0; i < 61; i++) tick(s);
  expect(s.riders[1].stamina).toBeCloseTo(56, 0);
});

test("running out of stamina knocks a rider down and restores 60", () => {
  const s = duel();
  s.riders[1].stamina = 10;
  tick(s, hit("punch"));
  expect(events(s, 10, "crash")[0].e).toMatchObject({ rider: "rival-0", other: "player" });
  for (let i = 0; i < 400 && s.riders[1].mode !== "riding"; i++) tick(s, IDLE);
  expect(s.riders[1].mode).toBe("riding");
  expect(s.riders[1].stamina).toBe(60);
});

test("each hit adds to the victim's grudge", () => {
  const s = duel();
  tick(s, hit("punch"));
  events(s, 25, "hit");
  expect(s.riders[1].grudges).toEqual({ player: 1 });
});

test("knocking down an armed rider hands you the weapon", () => {
  const s = duel();
  Object.assign(s.riders[1], { stamina: 10, weapon: "chain" });
  tick(s, hit("punch"));
  expect(events(s, 10, "steal")).toHaveLength(1);
  expect(s.riders[0].weapon).toBe("chain");
  expect(s.riders[1].weapon).toBeNull();
});
