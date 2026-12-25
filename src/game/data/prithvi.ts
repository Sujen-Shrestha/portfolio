import type { MapDef, Site } from "../sim/types";
import { bridge, dress, halfBad, lay, pit, placeSites, rail, road, shapeLand, standClear, w, type Marks } from "./course";

const PATROLS = [1000, 2700, 4100, 6500];
const LENGTH = 7800, HALF = 7;
/** Down from the valley rim, then along the Trishuli gorge. */
const segments = road([
  [260, 0, -1.8], [300, 0.008, -6.3], [280, -0.009, -6.3], [260, 0.007, -4.5], [240, -0.005, -1.8], // Naubise
  [320, 0.009, -1.8], [300, -0.008, 1.4], [260, 0.004, -1.4], [340, -0.01, 0.9], [280, 0.006, 1.8], // Malekhu
  [60, 0, -5], [320, 0.011, -0.9], [300, -0.007, 0.9], [300, 0.005, -1.8], // Benighat
  [340, -0.011, 1.4], [280, 0.009, 2.2], [240, 0, -1.4], [320, -0.006, -1.8], // Manakamana
  [300, 0.01, 0.9], [280, -0.01, -1.4], [320, 0.007, 1.8], [240, -0.004, -1.4], // Mugling
  [300, 0.009, 3.6], [280, -0.011, 4.5], [60, 0, -7], [300, 0.008, 4], [280, -0.006, 2.2], [500, 0.003, 1.4], [1700],
]);
const sites: Site[] = [
  { id: "naubise", name: "Naubise", nepali: "नौबिसे", z: 380 },
  { id: "gajuri", name: "Gajuri", nepali: "गजुरी", z: 1300 },
  { id: "malekhu", name: "Malekhu", nepali: "मलेखु", z: 2350 },
  { id: "benighat", name: "Benighat Bridge", nepali: "बेनीघाट पुल", z: 3350 },
  { id: "manakamana", name: "Manakamana Cable Car", nepali: "मनकामना केबलकार", z: 4500 },
  { id: "mugling", name: "Mugling Bridge", nepali: "मुग्लिन पुल", z: 5700 },
  { id: "bandipur", name: "Bandipur", nepali: "बन्दीपुर", z: 7000 },
];
export const marks: Marks = { benighat: { kind: "jhulunge", x: -44.2 }, manakamana: { kind: "cablecar", x: 30, hill: 3, wide: 12 }, bandipur: { kind: "bandipur", x: 32, hill: 6, wide: 14 } };
segments.forEach((s, i) => { s.lake = 13 + Math.sin(i / 8) * 1.4 + 30 * Math.max(0, 1 - (i * 5) / 260); });
/** Krishnabhir, and another slope as bad. */
const SLIDES = [1800, 3820];
rail(segments, 250, 7700);
for (const [a, b] of [[1450, 1560], [3060, 3160], [6120, 6220]]) for (let i = a / 5; i <= b / 5; i++) segments[i].rail = undefined;
bridge(segments, HALF, 5650, 5750, true);
bridge(segments, HALF, 2560, 2610);
lay(segments, 1880, 2060, { rough: 0.7 });
lay(segments, 4760, 4920, { rough: 0.6, surface: "gravel" });
lay(segments, 6300, 6460, { tilt: 0.7 });
pit(segments, HALF, 700, 7400, 150, 73);
// Past Mugling the widening is half done: one side new, the other torn up, changing over as it goes.
halfBad(segments, 5800, 6270, -1); halfBad(segments, 6480, 7000, 1); halfBad(segments, 7110, 7480, -1);
shapeLand(segments, sites, marks);
dress(segments, sites, marks, { patrols: PATROLS, seed: 612, half: HALF, slides: SLIDES, left: ["bush", "tree", "rock", "flags", "bamboo"], right: ["house", "bamboo", "rock", "shop", "pine", "wall"], town: ["fishstall", "hotel", "shop", "cafe", "fishstall"], hill: ["pine", "tree", "pine", "house"], towns: [[180, 520], [2150, 2600], [4180, 4400], [5450, 5950], [6600, 6880]], every: [3, 3, 2, 1] });
placeSites(segments, sites, marks, { tall: "pine", round: "tree", low: "bush" });
standClear(segments, HALF);

const areas = [
  { to: 900, names: [w("नौबिसे", "Naubise"), w("नागढुङ्गा", "Nagdhunga"), w("धार्के", "Dharke")] },
  { to: 1900, names: [w("गजुरी", "Gajuri"), w("महादेवबेसी", "Mahadevbesi"), w("बैरेनी", "Baireni")] },
  { to: 2900, names: [w("मलेखु", "Malekhu"), w("त्रिशूली", "Trishuli"), w("धादिङ", "Dhading")] },
  { to: 4000, names: [w("बेनीघाट", "Benighat"), w("चरौंदी", "Charaudi"), w("मझिमटार", "Majhimtar")] },
  { to: 5100, names: [w("कुरिनटार", "Kurintar"), w("मनकामना", "Manakamana"), w("चेरेस", "Cheres")] },
  { to: 6300, names: [w("मुग्लिन", "Mugling"), w("आँबुखैरेनी", "Aanbu Khaireni"), w("मर्स्याङ्दी", "Marsyangdi")] },
  { to: Infinity, names: [w("डुम्रे", "Dumre"), w("बन्दीपुर", "Bandipur"), w("विमलनगर", "Bimalnagar")] },
];
const routes = [w("काठमाडौं", "Kathmandu"), w("पोखरा", "Pokhara"), w("गोरखा", "Gorkha"), w("मुग्लिन", "Mugling"), w("दमौली", "Damauli"), w("नारायणगढ", "Narayangadh"), w("लमजुङ", "Lamjung"), w("धादिङबेसी", "Dhading Besi"), w("बिरगञ्ज", "Birgunj"), w("बुटवल", "Butwal")];
export const PRITHVI: MapDef = {
  id: "prithvi", course: "prithvi-half-mended", name: "Prithvi Highway", nepali: "पृथ्वी राजमार्ग", theme: "prithvi", rough: 2,
  about: w("एकातिर त्रिशूली, अर्कोतिर ट्रकको लाम।", "The Trishuli on one side, a line of trucks on the other."),
  segments, length: LENGTH, half: HALF, edge: "river", drop: 11, sites, areas, routes, slides: SLIDES, goats: { every: 700 },
  patrols: PATROLS, traffic: { mix: ["truck", "coach", "truck", "bus", "micro", "truck", "coach", "jeep", "truck", "microbus"], gap: 0.8, cows: 0.8 },
};
