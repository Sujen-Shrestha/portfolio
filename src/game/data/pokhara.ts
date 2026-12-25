import { PATROLS } from "../sim/police";
import { buildSegments } from "../sim/track";
import { next } from "../sim/rng";
import type { MapDef, Site } from "../sim/types";
import { inClearing, lay, pit, placeSites, shapeLand, standClear, w, type Marks } from "./course";

const LENGTH = 7000;
const HALF = 7; // a proper highway; city maps will be narrower

const segments = buildSegments([
  { len: 300, climb: 3 }, // Lakeside
  { len: 250, curve: 0.006, climb: -3 },
  { len: 300, climb: 2 },
  { len: 250, curve: -0.008, climb: 2 }, // Tal Barahi
  { len: 200, climb: 14 },
  { len: 60, climb: -9 },
  { len: 280, curve: 0.009, climb: -8 },
  { len: 260, curve: -0.005, climb: 4 },
  { len: 200, climb: -6 },
  { len: 240, curve: 0.006, climb: 2 }, // Davis Falls
  { len: 160, climb: 10 },
  { len: 260, curve: -0.01, climb: 16 }, // the climb to the stupa
  { len: 240, curve: 0.012, climb: 16 },
  { len: 200, curve: -0.006, climb: 14 },
  { len: 200, climb: 2 }, // World Peace Stupa
  { len: 60, climb: -10 },
  { len: 300, curve: 0.008, climb: -22 },
  { len: 260, curve: -0.011, climb: -16 },
  { len: 180, climb: -4 },
  { len: 260, curve: 0.004, climb: 3 }, // Mountain Museum
  { len: 240, climb: 8 },
  { len: 60, climb: -9 },
  { len: 280, curve: -0.009, climb: -4 },
  { len: 260, curve: 0.005, climb: 4 }, // Bindhyabasini Temple
  { len: 200, climb: 5 },
  { len: 260, curve: 0.011, climb: 14 },
  { len: 240, curve: -0.012, climb: 14 },
  { len: 60, climb: -8 },
  { len: 240, curve: 0.01, climb: 16 },
  { len: 300, curve: -0.005, climb: 8 }, // Sarangkot
  { len: 400, climb: 4 },
  { len: 1500 }, // run-off past the finish
]);

/** A tour of the valley, in riding order. */
const sites: Site[] = [
  { id: "lakeside", name: "Lakeside", nepali: "लेकसाइड", z: 340 },
  { id: "barahi", name: "Tal Barahi Temple", nepali: "ताल बाराही मन्दिर", z: 1000 },
  { id: "falls", name: "Davis Falls", nepali: "पाताले छाँगो", z: 2220 },
  { id: "stupa", name: "World Peace Stupa", nepali: "विश्व शान्ति स्तूप", z: 3300 },
  { id: "museum", name: "Mountain Museum", nepali: "पर्वतीय संग्रहालय", z: 4330 },
  { id: "temple", name: "Bindhyabasini Temple", nepali: "विन्ध्यवासिनी मन्दिर", z: 5170 },
  { id: "sarangkot", name: "Sarangkot Viewpoint", nepali: "सराङकोट", z: 6460 },
];
const areas = [
  { to: 860, names: [w("लेकसाइड", "Lakeside"), w("हल्लनचोक", "Hallan Chowk"), w("फेवा", "Phewa"), w("सेदी", "Sedi"), w("बैदाम", "Baidam")] },
  { to: 1700, names: [w("बाराही", "Barahi"), w("खहरे", "Khahare"), w("ड्यामसाइड", "Damside")] },
  { to: 2750, names: [w("छोरेपाटन", "Chhorepatan"), w("पाताले छाँगो", "Davis Falls"), w("बिरौटा", "Birauta")] },
  { to: 3800, names: [w("शान्ति स्तूप", "Peace Stupa"), w("पुम्दीकोट", "Pumdikot"), w("कल्लेरी", "Kalleri")] },
  { to: 4800, names: [w("संग्रहालय", "Museum"), w("रातोपैरो", "Ratopairo"), w("घारीपाटन", "Gharipatan")] },
  { to: 5700, names: [w("विन्ध्यवासिनी", "Bindhyabasini"), w("बगर", "Bagar"), w("पुरानो बजार", "Old Bazaar"), w("भैरव टोल", "Bhairab Tol")] },
  { to: Infinity, names: [w("सराङकोट", "Sarangkot"), w("मेथलाङ", "Methlang"), w("कास्कीकोट", "Kaskikot")] },
];
const routes = [w("पृथ्वीचोक", "Prithvi Chowk"), w("सराङकोट", "Sarangkot"), w("महेन्द्रपुल", "Mahendrapul"), w("पाताले छाँगो", "Davis Falls"), w("विन्ध्यवासिनी", "Bindhyabasini"), w("शान्ति स्तूप", "Peace Stupa"), w("चिप्लेढुङ्गा", "Chipledhunga"), w("बगर", "Bagar"), w("संग्रहालय", "Museum"), w("लेकसाइड", "Lakeside"), w("हेम्जा", "Hemja"), w("ताल बाराही", "Tal Barahi"), w("बिरौटा", "Birauta")];
/** Tal Barahi stands out in the lake. */
export const marks: Marks = { barahi: { kind: "barahi", x: -40 }, falls: { kind: "falls", x: 34, hill: 2.5, wide: 17 }, stupa: { kind: "stupa", x: 36, hill: 7, wide: 17 }, museum: { kind: "museum", x: 35, hill: 2.6, wide: 17 }, temple: { kind: "temple", x: 28, hill: 4.5, wide: 11 }, sarangkot: { kind: "viewpoint", x: 21, hill: 6, wide: 7 } };

// Where the road leaves the shore for a village or a wooded spur.
const INLAND: [number, number][] = [[0, 150], [1950, 2500], [3900, 5350]];
const SHORE = 13.2, AWAY = 60;
segments.forEach((s, i) => {
  const z = i * 5;
  const gap = Math.min(...INLAND.map(([a, b]) => (z < a ? a - z : z > b ? z - b : 0)));
  s.lake = SHORE + Math.sin(i / 9) * 1.6 + AWAY * Math.max(0, 1 - gap / 120) ** 2;
});
shapeLand(segments, sites, marks);
lay(segments, 2560, 2720, { rough: 0.5 });
pit(segments, HALF, 1200, 6600, 210, 64);

// Dress the roadside: shore on the left, terraces and shops on the right.
const rng = { rng: 977 };
const LEFT = ["bamboo", "flags", "wall", "tree", "pine"];
const RIGHT = ["shop", "house", "bamboo", "wall", "flags", "pine", "house"];
const TOWN = ["cafe", "hotel", "cafe", "shop"];
const inTown = (z: number) => (z > 90 && z < 780) || (z > 4900 && z < 5450);
segments.forEach((s, i) => {
  if (i < 6) return;
  const z = i * 5, town = inTown(z), open = inClearing(sites, marks, z);
  const room = s.lake! - 9.8; // metres of bank to stand things on
  const view = z > 860 && z < 1020; // keep the island temple in sight
  if (i % 3 === 0 && !view) s.props.push({ kind: LEFT[Math.floor(next(rng) * LEFT.length)], x: -(9.8 + next(rng) * Math.min(7, Math.max(0.2, room - 1))) });
  if (i % 5 === 0 && s.lake! < 18) s.props.push({ kind: "boat", x: -(s.lake! + 3 + next(rng) * 14) });
  const right = town ? TOWN : RIGHT;
  if (i % (town ? 2 : 3) === 0 && !open) s.props.push({ kind: right[Math.floor(next(rng) * right.length)], x: 11.2 + next(rng) * (town ? 2 : 8) });
  // Inland, the left is as wooded and lived-in as the right.
  if (room > 14) { if (i % 2 === 0) s.props.push({ kind: next(rng) < 0.7 ? "pine" : "tree", x: -(19 + next(rng) * Math.min(38, room - 8)) }); if (i % 5 === 0) s.props.push({ kind: "house", x: -(17 + next(rng) * Math.min(20, room - 8)) }); }
  // Woods and houses climbing the hillsides, out of reach.
  if (i % 2 === 0 && !open) s.props.push({ kind: next(rng) < 0.7 ? "pine" : "tree", x: 24 + next(rng) * 45 });
  if (i % 7 === 0 && !open) s.props.push({ kind: "house", x: 22 + next(rng) * 30 });
  if (i % 60 === 30) s.props.push({ kind: "sign", x: -8.8 });
  if (PATROLS.includes(z)) s.props.push({ kind: "checkpost", x: -10.6 });
});
placeSites(segments, sites, marks, { tall: "pine", round: "tree", low: "bush" });
standClear(segments, HALF);

export const POKHARA: MapDef = { id: "pokhara", course: "pokhara-tour", name: "Pokhara", nepali: "पोखरा", theme: "pokhara", rough: 1, about: w("फराकिलो बाटो, फेवा ताल र माछापुच्छ्रे।", "A wide road past Phewa Lake, under Machhapuchhre."), segments, length: LENGTH, half: HALF, edge: "lake", sites, areas, routes, rain: true, goats: { every: 850, skip: [[0, 900], [4800, 5550]] } };
