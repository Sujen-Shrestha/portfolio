import type { Fork, MapDef, Site } from "../sim/types";
import { bridge, dress, forkRoad, lay, mend, pit, placeSites, road, shapeLand, standClear, vary, w, type Marks } from "./course";

const PATROLS = [1900, 5300];
const LENGTH = 7400, HALF = 5.6;
/** Up the Kali Gandaki, over bare passes to the walled city. */
const parts: [number, number?, number?][] = [
  [260, 0, 2], [280, -0.007, 4], [260, 0.008, 2], [300, 0.003, 0], [260, -0.009, 3], // Marpha, Jomsom
  [300, 0.006, 2], [60, 0, 5], [60, 0, -6], [300, -0.008, 4], [280, 0.01, 6], [240, 0, -3], // Kagbeni
  [280, -0.011, 14], [260, 0.012, 14], [240, -0.007, 10], [220, 0, -4], [300, 0.009, -16], // Chhusang
  [280, -0.01, 10], [60, 0, 6], [60, 0, -8], [300, 0.007, 8], [280, -0.012, 14], [240, 0.005, -8], // Ghami
  [300, 0.011, -14], [280, -0.008, 8], [260, 0.004, 6], [60, 0, -6], [300, -0.01, 8], // Tsarang
  [280, 0.009, 10], [260, -0.006, -6], [300, 0.004, 3], [500, 0, 2], [1500],
];
const segments = road(parts, "gravel");
// A little tarmac where the road leaves Jomsom's airstrip.
segments.forEach((s, i) => { if (i * 5 > 1150 && i * 5 < 1750) s.surface = "tar"; s.lake = 24 + Math.sin(i / 11) * 3; });
/** Down along the bed of the Kali Gandaki, or up and round on the jeep road. */
const forks: Fork[] = [{ from: 2680, to: 3200, left: { half: 4.2, surface: "gravel", rough: 0.8, name: w("नदीको बगर", "River Bed") }, right: { half: 5, surface: "gravel", stretch: 1.25, name: w("जिप बाटो", "Jeep Road") } }];
vary(segments, HALF, [[1900, HALF], [2060, 4.6], [2300, 4.6], [2440, HALF], [5000, HALF], [5150, 4.8], [5400, 4.8], [5560, HALF]]);
forkRoad(segments, HALF, forks);
segments.forEach((s, i) => { if (i * 5 > 2540 && i * 5 < 3340) s.lake = 60; });
lay(segments, 3950, 4560, { surface: "snow" }); // the high pass
lay(segments, 6080, 6560, { surface: "snow" });
lay(segments, 1900, 2050, { rough: 0.6 });
lay(segments, 5000, 5180, { rough: 0.8 });
lay(segments, 3640, 3800, { tilt: -0.8 });
bridge(segments, HALF, 1800, 1850);
pit(segments, HALF, 900, 7000, 170, 19);
mend(segments); // the black road is new
const sites: Site[] = [
  { id: "marpha", name: "Marpha", nepali: "मार्फा", z: 400 },
  { id: "jomsom", name: "Jomsom", nepali: "जोमसोम", z: 1350 },
  { id: "kagbeni", name: "Kagbeni", nepali: "कागबेनी", z: 2400 },
  { id: "chhusang", name: "Chhusang Caves", nepali: "छुसाङ गुफा", z: 3500 },
  { id: "ghami", name: "Ghami Chortens", nepali: "घमी छोर्तेन", z: 4700 },
  { id: "tsarang", name: "Tsarang", nepali: "चराङ", z: 5800 },
  { id: "lomanthang", name: "Lo Manthang", nepali: "लोमान्थाङ", z: 6900 },
];
export const marks: Marks = { kagbeni: { kind: "gompa", x: 26, hill: 4, wide: 9 }, chhusang: { kind: "caves", x: 36, hill: 1.5, wide: 17 }, ghami: { kind: "chortens", x: 24, hill: 1.5, wide: 10 }, tsarang: { kind: "gompa", x: 27, hill: 6, wide: 9 }, lomanthang: { kind: "walledcity", x: 35, hill: 2, wide: 16 } };
shapeLand(segments, sites, marks);
dress(segments, sites, marks, { patrols: PATROLS, seed: 283, half: HALF, left: ["ochre", "flags", "chorten", "ochre", "maniwall"], right: ["ochre", "mudhouse", "flags", "poplar", "maniwall", "chorten"], town: ["mudhouse", "mudhouse", "poplar", "shop"], forks, island: ["ochre", "yak", "ochre"], hill: ["ochre", "yak", "ochre", "poplar"], towns: [[120, 640], [1120, 1640], [2100, 2320], [5450, 5720], [6550, 6820]], every: [4, 4, 2, 3],
  zones: [
    { from: 100, to: 1120, left: ["apple", "apple", "wall", "apple", "flags"], right: ["apple", "mudhouse", "apple", "poplar"], town: ["mudhouse", "apple", "mudhouse", "shop"], hill: ["apple", "apple", "poplar"] }, // the orchards of Marpha
    { from: 3340, to: 5400, left: ["ochre", "yak", "chorten", "yak", "flags"], right: ["ochre", "yak", "maniwall", "flags"], hill: ["yak", "ochre", "yak"] },
  ] });
placeSites(segments, sites, marks, { tall: "poplar", round: "ochre", low: "ochre" }, HALF + 3);
standClear(segments, HALF);

const areas = [
  { to: 900, names: [w("मार्फा", "Marpha"), w("टुकुचे", "Tukuche"), w("स्याउ बगैंचा", "Apple Garden")] },
  { to: 1900, names: [w("जोमसोम", "Jomsom"), w("ठिनी", "Thini"), w("नीलगिरी", "Nilgiri")] },
  { to: 3000, names: [w("कागबेनी", "Kagbeni"), w("मुक्तिनाथ", "Muktinath"), w("झारकोट", "Jharkot")] },
  { to: 4200, names: [w("छुसाङ", "Chhusang"), w("चेले", "Chele"), w("समर", "Samar")] },
  { to: 5300, names: [w("घमी", "Ghami"), w("घिलिङ", "Ghiling"), w("ढाक्मार", "Dhakmar")] },
  { to: 6400, names: [w("चराङ", "Tsarang"), w("लो", "Lo")] },
  { to: Infinity, names: [w("लोमान्थाङ", "Lo Manthang"), w("छोसेर", "Chhoser")] },
];
const routes = [w("जोमसोम", "Jomsom"), w("बेनी", "Beni"), w("कागबेनी", "Kagbeni"), w("मुक्तिनाथ", "Muktinath"), w("लोमान्थाङ", "Lo Manthang"), w("मार्फा", "Marpha"), w("चराङ", "Tsarang"), w("कोरला", "Korala")];
export const MUSTANG: MapDef = {
  id: "mustang", course: "mustang-pass", name: "Mustang", nepali: "मुस्ताङ", theme: "mustang", rough: 4,
  about: w("ग्राभेल, हिउँ, अनि मोटरसाइकल नै धकेल्ने हावा।", "Gravel, snow, and a wind that shoves the bike."),
  segments, length: LENGTH, half: HALF, hills: 1.15, wind: 2.6, sites, areas, routes, forks, animals: ["yak"], goats: { every: 600 },
  patrols: PATROLS, traffic: { mix: ["jeep", "jeep", "truck", "tractor", "jeep", "bus"], gap: 1.7, cows: 0.6 },
};
