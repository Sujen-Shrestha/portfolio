import type { VehicleKind } from "../sim/types";

export type Difficulty = "easy" | "normal" | "hard";
type Rules = {
  name: string;
  nepali: string;
  /** Officers on the whole route, and how many may chase the player at once. */
  officers: number;
  pursuers: number;
  roadblocks: boolean;
  /** Scales how often rivals swing. */
  aggression: number;
  /** Whether hostile rivals seek the player out, and ride them down on foot. */
  hunts: boolean;
  /** Added to the rivals' cruising speed, m/s. */
  pace: number;
  /** Stretches the gaps between vehicles and animals. */
  spread: number;
  /** Vehicles heavy enough to knock the player off; the rest only shove. */
  knocks: VehicleKind[];
  /** Ticks after remounting in which no vehicle can touch the player. */
  mercy: number;
};
const HEAVY: VehicleKind[] = ["truck", "micro", "microbus"];

export const RULES: Record<Difficulty, Rules> = {
  easy: { name: "Easy", nepali: "सजिलो", officers: 1, pursuers: 1, roadblocks: false, aggression: 0.35, hunts: false, pace: -1.5, spread: 1.9, knocks: HEAVY, mercy: 360 },
  normal: { name: "Normal", nepali: "ठिकै", officers: 5, pursuers: 2, roadblocks: true, aggression: 1, hunts: true, pace: 0, spread: 1, knocks: [...HEAVY, "bus", "coach"], mercy: 240 },
  hard: { name: "Hard", nepali: "गाह्रो", officers: 5, pursuers: 3, roadblocks: true, aggression: 1.5, hunts: true, pace: 0.5, spread: 0.8, knocks: [...HEAVY, "bus", "coach", "jeep", "tractor", "taxi", "tempo", "cow"], mercy: 150 },
};
export const LEVELS = Object.keys(RULES) as Difficulty[];
