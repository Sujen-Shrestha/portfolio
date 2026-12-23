import type { Difficulty } from "../data/difficulty";
import type { Words } from "../text";

/** Units: metres, seconds, m/s. x = 0 is the road centre, positive is right. */
export type RiderId = string; // "player", "rival-0".."rival-6", "police-0"...
export type AttackKind = "punch" | "kick" | "weapon";
export type Weapon = "lathi" | "chain" | "umbrella";
export type Input = { throttle: boolean; brake: boolean; steer: number; attack: AttackKind | null };
export type Bike = { id: string; name: string; topSpeed: number; accel: number; grip: number; toughness: number };

/** A bike thrown clear of its rider. */
export type Fallen = { z: number; x: number; y: number; speed: number; vx: number; vy: number };

export type Rider = {
  id: RiderId;
  kind: "player" | "rival" | "police";
  bike: Bike;
  z: number;
  x: number;
  /** Height above the road. */
  y: number;
  speed: number;
  /** Sideways speed from shoves; fades quickly. */
  vx: number;
  /** Absolute vertical speed while airborne. */
  vy: number;
  /** Smoothed steering, -1..1. */
  lean: number;
  /** Indicator: which side, for how long it has blinked, and ticks until it cancels. */
  signal: -1 | 0 | 1;
  signalAge: number;
  signalHold: number;
  /** Ticks the brake light stays on; topped up while braking. */
  braking: number;
  mode: "riding" | "crashed" | "finished" | "busted" | "wrecked";
  modeTicks: number;
  /** Ticks of protection left after remounting. */
  safeTicks: number;
  stamina: number;
  frame: number;
  weapon: Weapon | null;
  attack: { kind: AttackKind; side: -1 | 1; tick: number; landed: boolean } | null;
  lastHitTick: number;
  lastHitBy: RiderId | null;
  lastBump: number;
  /** Where the bike is after a crash; null while riding. */
  fallen: Fallen | null;
  /** Ticks spent trying to start the bike; 0 when not trying. */
  starting: number;
  /** Ticks of celebration left. */
  cheerTicks: number;
  /** Whose fall is being celebrated. */
  cheerFor: RiderId | null;
  /** The rival an officer is after, and how long the hunt has left; negative while catching breath. */
  target: RiderId | null;
  huntTicks: number;
  grudges: Record<RiderId, number>;
  finishTick: number | null;
};

export type VehicleKind = "microbus" | "micro" | "bus" | "coach" | "jeep" | "truck" | "tempo" | "taxi" | "tractor" | "cow" | "pedestrian";
export type Vehicle = { id: number; kind: VehicleKind; z: number; x: number; speed: number; w: number; l: number;
  /** Changing lanes: from where, to where, and ticks into the move; below zero it is still only indicating. */
  from?: number; aim?: number; turn?: number;
  /** Ticks until the driver next thinks of changing lanes. */
  wait?: number };

export type SimEvent = {
  type: "hit" | "steal" | "crash" | "jump" | "heat" | "busted" | "roadblock" | "finish" | "splash" | "bump" | "cheer" | "start" | "stall" | "lead" | "lostlead" | "alarm" | "trample" | "nearmiss";
  rider: RiderId;
  other?: RiderId;
  kind?: AttackKind;
};

export type Segment = { curve: number; y: number; surface: "tar" | "gravel"; props: { kind: string; x: number }[]; /** Distance from the road centre to deep water on the left. */ lake?: number; /** 1 on open hillside, near 0 where a landmark needs level ground. */ rise?: number; /** The same for ground beyond a landmark, and a low hill to stand it on. */ knoll?: { x: number; h: number; /** Half-width of its level top. */ w: number; near: number } };
export type Site = { id: string; name: string; nepali: string; z: number };
export type MapDef = { id: string; /** Key for best times; change it when the route changes. */ course: string; name: string; nepali: string; segments: Segment[]; length: number; /** Half the width of the tarmac: about 4.5 in a city, 7 on a highway. */ half?: number; /** Famous places along the way. */ sites?: Site[]; /** Neighbourhoods up to each distance, for the names over shops and cafés. */ areas?: { to: number; names: Words[] }[]; /** Where the buses go. */ routes?: Words[];
  /** Which light and land to draw: see render/themes.ts. */ theme: ThemeId;
  /** Difficulty out of five, and what to expect. */ rough: number; about: Words;
  /** What swallows riders who leave the road on the left; none if it is safe. And how far below the road it lies. */ edge?: Edge; drop?: number;
  /** Height of the hillsides; 1 is Pokhara. */ hills?: number;
  /** Strength of the crosswind, m/s sideways. */ wind?: number;
  /** Where officers wait, if not at the usual spots. */ patrols?: number[];
  /** Extra rival speed, m/s, for roads where it is easy to go flat out. */ pace?: number;
  /** Sprites for the animals that wander onto it. */ animals?: string[];
  /** What drives here, how far apart (1 is Pokhara), and how many animals. */ traffic?: { mix: VehicleKind[]; gap: number; cows: number } };
export type ThemeId = "pokhara" | "kathmandu" | "prithvi" | "mustang" | "chitwan" | "sindhuli";
export type Edge = "lake" | "river" | "cliff";

export type RaceState = {
  tick: number;
  rng: number;
  map: MapDef;
  level: Difficulty;
  riders: Rider[];
  vehicles: Vehicle[];
  heat: number;
  unseenTicks: number;
  /** Tick of the player's latest offence. */
  lastOffence: number;
  /** Officers currently chasing the player. */
  pursuers: RiderId[];
  /** Ticks each rider has been within an officer's grasp. */
  busts: Record<RiderId, number>;
  /** Tick someone last shouted that the police are coming. */
  lastAlarm: number;
  /** The vehicle the player is squeezing past right now. */
  brush: number | null;
  /** Vehicles that have already knocked the player down; each may do so only once. */
  knocked: number[];
  /** The vehicle shoving the player right now. */
  shoving: number | null;
  /** Until this tick vehicles leave the player alone, to get going again. */
  mercyUntil: number;
  /** Whether the player was in front last tick. */
  leading: boolean;
  roadblock: { z: number; gapX: number } | null;
  phase: "countdown" | "racing" | "over";
  /** What happened this tick; cleared at the start of each step. */
  events: SimEvent[];
};

export const TICKS = 60;
export const DT = 1 / TICKS;
export const COUNTDOWN = 180;
export const ROAD_HALF = 5;
export const SEG = 5;
export const halfOf = (m: MapDef) => m.half ?? ROAD_HALF;
