import type { VehicleKind } from "../sim/types";
import type { Words } from "../text";

export type Difficulty = "easy" | "normal" | "hard";
export type Rules = {
  name: Words;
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
  /** How hard they must hit to do it: closing speed in m/s. Above 13 a passing vehicle cannot fell someone standing still. */
  knockAt: number;
  /** Ticks after remounting in which no vehicle can touch the player. */
  mercy: number;
  /** Whether a tiger or a rhino that connects throws the player off, whatever stamina is left. */
  mauled: boolean;
  /** Ticks within an officer's grasp that make an arrest. */
  bustTicks: number;
  /** Half as many animals lying in wait, and never in packs. */
  fewBeasts: boolean;
};
const HEAVY: VehicleKind[] = ["truck", "micro", "microbus"];

export const RULES: Record<Difficulty, Rules> = {
  easy: { name: { en: "Easy", ne: "सजिलो" }, officers: 1, pursuers: 1, roadblocks: false, aggression: 0.35, hunts: false, pace: -1.5, spread: 1.9, knocks: HEAVY, knockAt: 18, mercy: 360, mauled: false, bustTicks: 45, fewBeasts: true },
  normal: { name: { en: "Normal", ne: "ठिकै" }, officers: 8, pursuers: 2, roadblocks: true, aggression: 1, hunts: true, pace: 0, spread: 1, knocks: [...HEAVY, "bus", "coach"], knockAt: 14, mercy: 240, mauled: true, bustTicks: 45, fewBeasts: false },
  hard: { name: { en: "Hard", ne: "गाह्रो" }, officers: 8, pursuers: 3, roadblocks: true, aggression: 1.5, hunts: true, pace: 0.5, spread: 0.8, knocks: [...HEAVY, "bus", "coach", "jeep", "tractor", "taxi", "tempo", "cow"], knockAt: 10, mercy: 150, mauled: true, bustTicks: 45, fewBeasts: false },
};
export const LEVELS = Object.keys(RULES) as Difficulty[];
