import type { Weapon } from "../sim/types";

export type Rival = {
  name: string; nepali: string;
  /** Sprite and portrait key. */
  look: string;
  bike: "scooter" | "commuter" | "classic" | "dirt";
  aggression: number; skill: number; weapon: Weapon | null;
};

/** Fictional riders, listed in grid order from the back. */
export const RIVALS: Rival[] = [
  { name: "Chiya Kanchhi", nepali: "चिया कान्छी", look: "chiya", bike: "scooter", aggression: 0.35, skill: 0.35, weapon: null },
  { name: "Turbo Thule", nepali: "टर्बो ठूले", look: "thule", bike: "classic", aggression: 0.9, skill: 0.3, weapon: null },
  { name: "Baje Bullet", nepali: "बाजे बुलेट", look: "baje", bike: "classic", aggression: 0.5, skill: 0.5, weapon: "umbrella" },
  { name: "Momo Maharani", nepali: "मोमो महारानी", look: "momo", bike: "scooter", aggression: 0.6, skill: 0.6, weapon: null },
  { name: "Yeti Don", nepali: "यती डन", look: "yeti", bike: "dirt", aggression: 1, skill: 0.65, weapon: "chain" },
  { name: "Hero Hiralal", nepali: "हिरो हिरालाल", look: "hero", bike: "commuter", aggression: 0.4, skill: 0.85, weapon: null },
  { name: "Dai Dhamaka", nepali: "दाइ धमाका", look: "dai", bike: "commuter", aggression: 0.8, skill: 1, weapon: "lathi" },
];
