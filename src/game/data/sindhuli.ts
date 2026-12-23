import type { MapDef, Site } from "../sim/types";
import { dress, placeSites, road, shapeLand, w, type Marks } from "./course";

const PATROLS = [1600, 3600, 5750];
const LENGTH = 6600, HALF = 5.4;
/** The BP Highway: down to the Sunkoshi, up a wall of hairpins to the old fort, and down again. */
const pin = (dir: number, climb: number, len = 150): [number, number, number] => [len, dir * 0.021, climb];
const segments = road([
  [260, 0, 1], [240, 0.008, -8], [220, -0.01, -9], pin(1, -8), [120, 0, -5], pin(-1, -8), [240, 0.007, -10], // Bhakundebesi
  [260, -0.009, -10], [200, 0.012, -9], pin(-1, -8), [110, 0, -5], [280, 0.006, -6], [260, -0.008, 2], // Nepalthok
  [280, 0.01, 2], [240, -0.007, -2], [260, 0.005, 1], [220, -0.01, 3], // Khurkot
  [120, 0, 5], pin(1, 10), [90, 0, 5], pin(-1, 10), [90, 0, 5], pin(1, 10), [90, 0, 5], pin(-1, 10), [120, 0, 4], [200, 0.006, 6], // Sindhuligadhi
  [180, 0, 1], pin(-1, -10), [90, 0, -5], pin(1, -10), [90, 0, -5], pin(-1, -10), [100, 0, -5], pin(1, -10), [240, -0.008, -8], // Sindhulimadhi
  [260, 0.009, -4], [240, -0.007, 2], [500, 0.002, 1], [1900],
]);
const sites: Site[] = [
  { id: "dhulikhel", name: "Dhulikhel", nepali: "धुलिखेल", z: 380 },
  { id: "bhakunde", name: "Bhakundebesi", nepali: "भकुण्डेबेसी", z: 1250 },
  { id: "nepalthok", name: "Nepalthok Temple", nepali: "नेपालथोक मन्दिर", z: 2250 },
  { id: "khurkot", name: "Khurkot Bridge", nepali: "खुर्कोट पुल", z: 3250 },
  { id: "gadhi", name: "Sindhuligadhi Fort", nepali: "सिन्धुलीगढी", z: 4350 },
  { id: "madhi", name: "Sindhulimadhi", nepali: "सिन्धुलीमाढी", z: 5350 },
  { id: "bardibas", name: "Bardibas", nepali: "बर्दिबास", z: 6250 },
];
const marks: Marks = { nepalthok: { kind: "temple", x: 27, hill: 3, wide: 11 }, khurkot: { kind: "truss", x: -34 }, gadhi: { kind: "fort", x: 32, hill: 7, wide: 14 } };
segments.forEach((s, i) => { s.lake = 12 + Math.sin(i / 7) * 1.1 + 26 * Math.max(0, 1 - (i * 5) / 240); });
shapeLand(segments, sites, marks);
dress(segments, sites, marks, { patrols: PATROLS, seed: 519, half: HALF, left: ["guard", "guard", "guard", "bush"], right: ["house", "wall", "bamboo", "rock", "pine", "maize"], town: ["shop", "house", "hotel", "shop", "cafe"], hill: ["pine", "house", "tree", "maize", "pine"], towns: [[120, 560], [1050, 1400], [5150, 5550], [6000, 6500]], every: [2, 3, 2, 2] });
placeSites(segments, sites, marks, { tall: "pine", round: "tree", low: "bush" }, HALF + 3);

const areas = [
  { to: 850, names: [w("धुलिखेल", "Dhulikhel"), w("काभ्रे", "Kavre"), w("पनौती", "Panauti")] },
  { to: 1800, names: [w("भकुण्डेबेसी", "Bhakundebesi"), w("नमोबुद्ध", "Namobuddha"), w("दाप्चा", "Dapcha")] },
  { to: 2800, names: [w("नेपालथोक", "Nepalthok"), w("मङ्गलटार", "Mangaltar"), w("रोशी", "Roshi")] },
  { to: 3800, names: [w("खुर्कोट", "Khurkot"), w("सुनकोशी", "Sunkoshi"), w("मुल्कोट", "Mulkot")] },
  { to: 4900, names: [w("सिन्धुलीगढी", "Sindhuligadhi"), w("खनियाखर्क", "Khaniyakharka")] },
  { to: 5800, names: [w("सिन्धुलीमाढी", "Sindhulimadhi"), w("कमलामाई", "Kamalamai")] },
  { to: Infinity, names: [w("बर्दिबास", "Bardibas"), w("महोत्तरी", "Mahottari")] },
];
const routes = [w("बर्दिबास", "Bardibas"), w("काठमाडौं", "Kathmandu"), w("जनकपुर", "Janakpur"), w("सिन्धुली", "Sindhuli"), w("धुलिखेल", "Dhulikhel"), w("रामेछाप", "Ramechhap"), w("ओखलढुङ्गा", "Okhaldhunga"), w("धरान", "Dharan"), w("इलाम", "Ilam")];
export const SINDHULI: MapDef = {
  id: "sindhuli", course: "sindhuli-bp", name: "Sindhuli, BP Highway", nepali: "सिन्धुली, बीपी राजमार्ग", theme: "sindhuli", rough: 5,
  about: w("घुम्तीमाथि घुम्ती, बायाँ भीर। ब्रेक नबिर्स!", "Hairpin after hairpin with a cliff on the left. Use the brake!"),
  segments, length: LENGTH, half: HALF, edge: "cliff", drop: 15, hills: 1.2, sites, areas, routes,
  patrols: PATROLS, traffic: { mix: ["micro", "jeep", "bus", "micro", "truck", "taxi"], gap: 1.35, cows: 0.6 },
};
