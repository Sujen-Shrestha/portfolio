import { PATROLS } from "../sim/police";
import { buildSegments } from "../sim/track";
import { next } from "../sim/rng";
import type { MapDef, Site } from "../sim/types";
import type { Words } from "../text";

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
const w = (ne: string, en: string): Words => ({ ne, en });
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
/** The landmark itself: sprite and distance right of the road. Negative stands out in the lake. */
const LANDMARK: Record<string, [string, number]> = { barahi: ["barahi", -40], falls: ["falls", 34], stupa: ["stupa", 36], museum: ["museum", 35], temple: ["temple", 28], sarangkot: ["viewpoint", 21] };
const KNOLL: Record<string, number> = { falls: 2.5, stupa: 7, museum: 2.6, temple: 4.5, sarangkot: 6 };
const WIDTH: Record<string, number> = { falls: 17, stupa: 17, museum: 17, temple: 11, sarangkot: 7 };
const clearing = (z: number) => sites.some((s) => LANDMARK[s.id]?.[1] > 0 && z > s.z - 70 && z < s.z + 25);

// Where the road leaves the shore for a village or a wooded spur.
const INLAND: [number, number][] = [[0, 150], [1950, 2500], [3900, 5350]];
const SHORE = 13.2, AWAY = 60;
segments.forEach((s, i) => {
  const z = i * 5;
  const gap = Math.min(...INLAND.map(([a, b]) => (z < a ? a - z : z > b ? z - b : 0)));
  s.lake = SHORE + Math.sin(i / 9) * 1.6 + AWAY * Math.max(0, 1 - gap / 120) ** 2;
  // Level the hillside around each landmark so it stands on the ground.
  const far = Math.min(...sites.filter((p) => LANDMARK[p.id]?.[1] > 0).map((p) => Math.abs(z - p.z)));
  s.rise = Math.max(0.06, Math.min(1, (far - 45) / 130));
  // A low hill under it, cresting just in front so the slope hides its foot.
  for (const p of sites) {
    const mark = LANDMARK[p.id], off = z - (p.z - 6);
    if (mark?.[1] > 0 && Math.abs(off) < 110) s.knoll = { x: mark[1], w: WIDTH[p.id], h: KNOLL[p.id] * Math.exp(-((off / 42) ** 2)), near: Math.min(1, (110 - Math.abs(off)) / 70) };
  }
});

// Dress the roadside: shore on the left, terraces and shops on the right.
const rng = { rng: 977 };
const LEFT = ["bamboo", "flags", "wall", "tree", "pine"];
const RIGHT = ["shop", "house", "bamboo", "wall", "flags", "pine", "house"];
const TOWN = ["cafe", "hotel", "cafe", "shop"];
const inTown = (z: number) => (z > 90 && z < 780) || (z > 4900 && z < 5450);
segments.forEach((s, i) => {
  if (i < 6) return;
  const z = i * 5, town = inTown(z), open = clearing(z);
  const room = s.lake! - 9.8; // metres of bank to stand things on
  const view = z > 860 && z < 1020; // keep the island temple in sight
  if (i % 4 === 0 && !view) s.props.push({ kind: LEFT[Math.floor(next(rng) * LEFT.length)], x: -(9.8 + next(rng) * Math.min(7, Math.max(0.2, room - 1))) });
  if (i % 9 === 0 && s.lake! < 18) s.props.push({ kind: "boat", x: -(s.lake! + 3 + next(rng) * 14) });
  const right = town ? TOWN : RIGHT;
  if (i % (town ? 2 : 3) === 0 && !open) s.props.push({ kind: right[Math.floor(next(rng) * right.length)], x: 11.2 + next(rng) * (town ? 2 : 8) });
  // Woods and houses climbing the hillsides, out of reach.
  if (i % 2 === 0 && !open) s.props.push({ kind: next(rng) < 0.7 ? "pine" : "tree", x: 24 + next(rng) * 45 });
  if (i % 7 === 0 && !open) s.props.push({ kind: "house", x: 22 + next(rng) * 30 });
  if (i % 60 === 30) s.props.push({ kind: "sign", x: -8.8 });
  if (PATROLS.includes(z)) s.props.push({ kind: "checkpost", x: -10.6 });
});
for (const p of sites) {
  segments[p.z / 5 - 16].props.push({ kind: `board-${p.id}`, x: 9.6 });
  const mark = LANDMARK[p.id];
  if (!mark) continue;
  segments[p.z / 5].props.push({ kind: mark[0], x: mark[1] });
  if (mark[1] < 0) continue;
  // A grove around it: trees behind and to the sides, low bushes at its feet.
  const wide = WIDTH[p.id];
  for (const [dz, dx, kind] of [[4, -1.25, "pine"], [3, 1.2, "tree"], [5, 1.6, "pine"], [6, -0.7, "tree"], [7, 0.75, "pine"], [8, 1.9, "pine"], [-1, -1.15, "bush"], [-2, 1.1, "bush"], [-2, -0.55, "bush"], [-3, 0.7, "bush"], [-1, 1.45, "tree"], [9, 0.2, "pine"], [11, 1.3, "tree"], [12, -0.4, "pine"]] as const) {
    segments[p.z / 5 + dz].props.push({ kind, x: Math.max(11, mark[1] + dx * wide) });
  }
}

export const POKHARA: MapDef = { id: "pokhara", course: "pokhara-tour", name: "Pokhara", nepali: "पोखरा", segments, length: LENGTH, half: HALF, sites, areas, routes };
