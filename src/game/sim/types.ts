import type { Difficulty, Rules } from "../data/difficulty";
import type { Words } from "../text";

/** Units: metres, seconds, m/s. x = 0 is the road centre, positive is right. */
export type RiderId = string; // "player", "rival-0".."rival-6", "police-0"...; together, "person-yeti" and so on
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
  /** On ice: how fast the bike is really moving sideways, and how far that is from where it is steered, m/s. */
  slide: number; slip: number;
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

export type VehicleKind = "microbus" | "micro" | "bus" | "coach" | "jeep" | "truck" | "tempo" | "taxi" | "tractor" | "cow" | "pedestrian" | "rock";
export type Vehicle = { id: number; kind: VehicleKind; z: number; x: number; speed: number; w: number; l: number;
  /** Changing lanes: from where, to where, and ticks into the move; below zero it is still only indicating. */
  from?: number; aim?: number; turn?: number;
  /** Ticks until the driver next thinks of changing lanes. */
  wait?: number;
  /** On a fork: which way it takes, and its place across a road as a share of half the width. */
  way?: -1 | 1; lane?: number;
  /** Height above the road, for falling rocks. */
  y?: number;
  /** Waiting behind fallen rock. */
  stuck?: boolean;
  /** Its sprite, if not the usual one for its kind. */
  /** Where a goat or dog likes to stand. */ home?: number; look?: string };

/** Animals that come after the player. */
export type ProwlerKind = "dog" | "tiger" | "rhino";
/** Where one lies in wait, on which side, how many together, and on which arm of a fork. */
export type Haunt = { kind: ProwlerKind; z: number; side: -1 | 1; pack?: number; way?: -1 | 1 };
export type Prowler = { id: number; kind: ProwlerKind; z: number; x: number; y: number; speed: number; vx: number; way: -1 | 0 | 1; /** The side it came from. */ side: -1 | 1; mode: "wait" | "run" | "leap" | "gone"; ticks: number; /** Ticks until it may leap again. */ rest: number };

export type SimEvent = {
  type: "hit" | "steal" | "crash" | "jump" | "heat" | "busted" | "roadblock" | "finish" | "splash" | "bump" | "cheer" | "start" | "stall" | "lead" | "lostlead" | "alarm" | "trample" | "nearmiss" | "slide" | "growl" | "bite" | "yelp" | "rain";
  rider: RiderId;
  other?: RiderId;
  kind?: AttackKind;
};

export type Surface = "tar" | "gravel" | "snow";
export type RailKind = "steel" | "stone";
/** One arm of a fork: its centre line, half its width, and what it is made of. */
export type Way = { x: number; half: number; surface: Surface; rough?: number; stretch?: number; /** Paved with bricks; it still counts as tar. */ brick?: boolean };
export type Segment = { curve: number; y: number; surface: Surface; props: { kind: string; x: number; /** What a warning sign says. */ say?: string }[];
  /** Half the width here and how far the middle has shifted, where they differ from the map's; the two arms of a fork. */ half?: number; mid?: number; ways?: [Way, Way];
  /** 0 smooth to 1 broken; lean of the surface, 1 being steep with its right side high; potholes, metres from the middle. */ rough?: number; tilt?: number; holes?: number[];
  /** A barrier along the left edge; or a bridge, with one on each side and a drop beyond. */ rail?: RailKind; deck?: boolean | "truss";
  /** One side of the road broken up while the other stays good: which one. */ bad?: -1 | 1;
  /** How far the road is sunk below the ground, between walls; and whether something crosses over it. */ trench?: number; roof?: boolean;
  /** A wall of votive mirrors along the right edge; prayer flags strung across. */ mirrors?: boolean; flags?: boolean; /** Distance from the road centre to deep water on the left. */ lake?: number; /** 1 on open hillside, near 0 where a landmark needs level ground. */ rise?: number; /** The same for ground beyond a landmark, and a low hill to stand it on. */ knoll?: { x: number; h: number; /** Half-width of its level top. */ w: number; near: number } };
export type ForkWay = { half: number; surface?: Surface; rough?: number; brick?: boolean; /** Metres ridden for each metre of progress; above 1 is the long way round. */ stretch?: number; name: Words; /** Animals that wander onto it. */ beasts?: string[] };
export type Fork = { from: number; to: number; left: ForkWay; right: ForkWay };
export type Site = { id: string; name: string; nepali: string; z: number };
export type MapDef = { id: string; /** Key for best times; change it when the route changes. */ course: string; name: string; nepali: string; segments: Segment[]; length: number; /** Half the width of the tarmac: about 4.5 in a city, 7 on a highway. */ half?: number; /** Famous places along the way. */ sites?: Site[]; /** Neighbourhoods up to each distance, for the names over shops and cafés. */ areas?: { to: number; names: Words[] }[]; /** Where the buses go. */ routes?: Words[];
  /** Which light and land to draw: see render/themes.ts. */ theme: ThemeId;
  /** Difficulty out of five, and what to expect. */ rough: number; about: Words;
  /** What swallows riders who leave the road on the left; none if it is safe. And how far below the road it lies. */ edge?: Edge; drop?: number;
  /** Height of the hillsides; 1 is Pokhara. */ hills?: number;
  /** At most this many officers after the player at once, whatever the difficulty allows. */ pursuers?: number;
  /** A ring: the route ends about where it began. */ loop?: boolean;
  /** What the gate at the end leads to, if the road goes on. */ gate?: Words;
  /** Where the road divides, and where hillsides may come down. */ forks?: Fork[]; slides?: number[];
  /** Strength of the crosswind, m/s sideways. */ wind?: number;
  /** Where officers wait, if not at the usual spots. */ patrols?: number[];
  /** Extra rival speed, m/s, for roads where it is easy to go flat out. */ pace?: number;
  /** Sprites for the animals that wander onto it. */ animals?: string[];
  /** Showers that make the road slippery. */ rain?: boolean;
  /** Metres between herds of goats, and stretches with none. */ goats?: { every: number; skip?: [number, number][] };
  /** Those that attack. */ prowl?: Haunt[];
  /** What drives here, how far apart (1 is Pokhara), and how many animals. */ traffic?: { mix: VehicleKind[]; gap: number; cows: number } };
export type ThemeId = "pokhara" | "kathmandu" | "prithvi" | "mustang" | "chitwan" | "sindhuli";
export type Edge = "lake" | "river" | "cliff";

/** What the race remembers about one person. */
export type Track = {
  heat: number;
  unseenTicks: number;
  /** Tick of the player's latest offence. */
  lastOffence: number;
  /** Officers currently chasing the player. */
  pursuers: RiderId[];
  /** The officer who brought the player down, until they are up again. */
  arresting: RiderId | null;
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
};

export type RaceState = Track & {
  tick: number;
  rng: number;
  map: MapDef;
  level: Difficulty;
  /** How hard it is: those of the level, or a leg's own. */
  rules: Rules;
  riders: Rider[];
  vehicles: Vehicle[];
  prowlers: Prowler[];
  /** Ticks each rider has been within an officer's grasp. */
  busts: Record<RiderId, number>;
  /** A record for each person when several ride together. Alone it is null, and the race itself is the record. */
  people: Record<RiderId, Track> | null;
  /** Together: the tick at which the race is called off, set once someone has finished. */
  endsAt: number | null;
  roadblock: { z: number; gapX: number } | null;
  /** How hard it rains and how wet the road is, 0 to 1, and when showers come, in ticks. */
  rain: number; wet: number; showers: [number, number][];
  /** Landslides still to come, by distance. */
  slides: number[];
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
