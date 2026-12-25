import { RULES, type Rules } from "./difficulty";
import type { Words } from "../text";

/** The way through Nepal, one place a leg, round and round. */
export const ROUTE = ["mustang", "pokhara", "prithvi", "chitwan", "kathmandu", "sindhuli"];
/** Legs count from 1. */
export const placeOf = (leg: number): string => ROUTE[(leg - 1) % ROUTE.length];
export const lapOf = (leg: number): number => Math.ceil(leg / ROUTE.length);

/** From this leg on it gets no harder. */
const LAST = 13;
const SPREAD = [1.9, 1.5, 1.2, 1, 0.8, 0.7, 0.65, 0.61, 0.57, 0.53, 0.49, 0.45, 0.4];
const PURSUERS = [1, 1, 2, 2, 3, 3, 4, 4, 4, 4, 4, 4, 5];
const OFFICERS = [1, 3, 6, 8];
const BUST = [45, 45, 45, 45, 45, 39, 36, 34, 32, 31, 29, 27, 24];
/** What it comes to in the end. */
const WORST = { aggression: 2.5, pace: 1.5, knockAt: 8, mercy: 90 };

/** How hard a leg is: Easy at first, Normal by the fourth, Hard on the fifth, and then worse until the thirteenth. */
export function legRules(leg: number): Rules {
  const n = Math.max(1, Math.min(LAST, leg)), i = n - 1, { easy, normal, hard } = RULES;
  const [from, to, t] = n <= 4 ? [easy, normal, (n - 1) / 3] : [hard, WORST, ((n - 5) / (LAST - 5)) ** 0.6];
  const at = (k: keyof typeof WORST) => (t === 1 ? to[k] : from[k] + (to[k] - from[k]) * t);
  return {
    ...(n < 4 ? easy : n === 4 ? normal : hard),
    officers: OFFICERS[Math.min(i, 3)], pursuers: PURSUERS[i], roadblocks: n >= 3, hunts: n >= 3,
    aggression: at("aggression"), pace: at("pace"), knockAt: at("knockAt"), mercy: Math.round(at("mercy")),
    spread: SPREAD[i], bustTicks: BUST[i], fewBeasts: n < 3,
  };
}
export const legRivals = (leg: number): number => Math.min(7, leg + 2);

const NAMES: Record<string, Words> = {
  mustang: { ne: "मुस्ताङ", en: "Mustang" }, pokhara: { ne: "पोखरा", en: "Pokhara" }, prithvi: { ne: "पृथ्वी राजमार्ग", en: "Prithvi Highway" },
  chitwan: { ne: "चितवन", en: "Chitwan" }, kathmandu: { ne: "काठमाडौं", en: "Kathmandu" }, sindhuli: { ne: "सिन्धुली", en: "Sindhuli" },
};
export const placeName = (leg: number): Words => NAMES[placeOf(leg)];
