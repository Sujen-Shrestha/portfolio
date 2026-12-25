import { legRivals, legRules, placeName, placeOf } from "../data/legs";
import { wildMap } from "../data/wild";
import { heatLevel } from "./police";
import { createRace } from "./race";
import { roadAt } from "./track";
import { COUNTDOWN, type Bike, type MapDef, type RaceState } from "./types";

/** A ride through Nepal without end: one race after another, each on a new road through the next place. */
export type Trip = { seed: number; /** From 1. */ leg: number; /** Metres ridden on the legs behind. */ before: number; /** Places reached since setting off. */ reached: number; race: RaceState };

const START = 10; // where a race begins
const ARRIVE = 70; // how far in the rider comes out of a gate, with room behind for whoever is after them
const CLEAR = 150; // metres with nothing in the way
const GUARD = 120; // ticks of protection
const MEND = 20; // one fall's worth

const roadTo = (seed: number, leg: number): MapDef => ({ ...wildMap(placeOf(leg), leg, seed), gate: placeName(leg + 1) });
const raceOn = (map: MapDef, seed: number, leg: number, bike: Bike) => createRace({ map, seed: (seed + leg * 7919) | 0, playerBike: bike, rivals: legRivals(leg), rules: legRules(leg) });

export function startTrip(seed: number, bike: Bike): Trip {
  return { seed, leg: 1, before: 0, reached: 0, race: raceOn(roadTo(seed, 1), seed, 1, bike) };
}

/** The road beyond the gate, to be built in good time. */
export const aheadMap = (t: Trip): MapDef => roadTo(t.seed, t.leg + 1);
/** Whether the rider has reached the gate. */
export const crossed = (t: Trip): boolean => t.race.riders[0].mode === "finished";
/** Metres ridden so far. */
export const tripMetres = (t: Trip): number => t.before + Math.max(0, Math.min(t.race.riders[0].z, t.race.map.length) - (t.leg === 1 ? START : ARRIVE));

/** Through the gate and on, at the same speed and with the same troubles. */
export function nextLeg(t: Trip, map: MapDef = aheadMap(t)): Trip {
  const leg = t.leg + 1, old = t.race, was = old.riders[0], race = raceOn(map, t.seed, leg, was.bike), p = race.riders[0], { half } = roadAt(map, ARRIVE, 0);
  race.tick = COUNTDOWN;
  race.phase = "racing";
  race.mercyUntil = race.tick + GUARD;
  race.heat = old.heat;
  race.unseenTicks = old.unseenTicks;
  race.lastOffence = race.tick - (old.tick - old.lastOffence);
  const x = Math.max(0.6 - half, Math.min(half - 0.6, was.x));
  Object.assign(p, { z: ARRIVE, x, speed: was.speed, stamina: was.stamina, weapon: was.weapon, frame: Math.min(100, was.frame + MEND), safeTicks: GUARD });
  race.vehicles = race.vehicles.filter((v) => Math.abs(v.z - ARRIVE) >= CLEAR + v.l);
  race.prowlers = race.prowlers.filter((b) => Math.abs(b.z - ARRIVE) >= CLEAR);
  // The others are already on their way, strung out ahead.
  race.riders.filter((r) => r.kind === "rival").forEach((r, i) => Object.assign(r, { z: ARRIVE + CLEAR + 10 + i * 55, speed: 30 }));
  // Whoever was after the rider comes through as well.
  const after = heatLevel(old.heat) ? old.pursuers.filter((id) => old.riders.some((r) => r.id === id && r.mode === "riding")).length : 0;
  race.riders.filter((r) => r.kind === "police").slice(0, Math.min(after, race.rules.pursuers)).forEach((c, i) => {
    Object.assign(c, { z: ARRIVE - 32 - i * 6, x: (i % 2 ? 1 : -1) * Math.min(1.8, half - 1), speed: was.speed });
    race.pursuers.push(c.id);
  });
  return { seed: t.seed, leg, before: tripMetres(t), reached: t.reached + 1, race };
}
