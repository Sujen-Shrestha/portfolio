import type { Fork, Haunt, MapDef, Site } from "../sim/types";
import { bridge, dress, forkRoad, lay, pit, placeSites, road, shapeLand, standClear, w, type Marks } from "./course";

const PATROLS = [1900, 4300, 7700];
const LENGTH = 8200, HALF = 7;
/** Flat out across the Terai: long straights, lazy bends, low fog. */
const segments = road([
  [500, 0, 1], [380, 0.004, -1], [520, 0, 2], [340, -0.005, -1], [600, 0, 1], // Bharatpur
  [360, 0.006, -2], [480, 0, 2], [320, -0.007, 0], [560, 0, -1], [380, 0.005, 2], // Sauraha
  [520, 0, -2], [340, -0.006, 1], [420, 0.008, 1], [560, 0, -1], [360, -0.007, 0], // the park, or round it
  [500, 0, 2], [380, 0.006, -1], [700, 0, 0], [1700],
]);
const sites: Site[] = [
  { id: "narayangadh", name: "Narayangadh", nepali: "नारायणगढ", z: 380 },
  { id: "bharatpur", name: "Bharatpur", nepali: "भरतपुर", z: 1300 },
  { id: "bishazari", name: "Bis Hazari Lake", nepali: "बीसहजारी ताल", z: 2300 },
  { id: "tandi", name: "Tandi", nepali: "टाँडी", z: 3100 },
  { id: "sauraha", name: "Sauraha Tharu Village", nepali: "सौराहा थारु गाउँ", z: 3900 },
  { id: "park", name: "Chitwan National Park", nepali: "चितवन राष्ट्रिय निकुञ्ज", z: 5000 },
  { id: "rapti", name: "Rapti Watchtower", nepali: "राप्ती मचान", z: 7300 },
];
/** Through the park on a forest track, or the long way round on the highway. */
const forks: Fork[] = [{ from: 4800, to: 6500, left: { half: 4.2, surface: "gravel", rough: 0.35, name: w("निकुञ्ज", "National Park"), beasts: ["tiger", "elephant", "deer", "rhino", "deer"] }, right: { half: 7, stretch: 1.24, name: w("राजमार्ग", "Highway") } }];
forkRoad(segments, HALF, forks);
bridge(segments, HALF, 6860, 6960); // the Rapti
lay(segments, 1750, 1950, { rough: 0.5 });
pit(segments, HALF, 1500, 4500, 130, 31);
export const marks: Marks = { sauraha: { kind: "tharu", x: 27, hill: 0.5, wide: 11 }, rapti: { kind: "machan", x: 23, hill: 0.5, wide: 9 } };
shapeLand(segments, sites, marks);
const WILD = ["sal", "sal", "tree", "sal", "bamboo", "sal", "bush"];
dress(segments, sites, marks, {
  patrols: PATROLS, seed: 745, half: HALF, forks, left: ["mustard", "sal", "sal", "haystack", "mustard", "tree"], right: ["sal", "sal", "hut", "mustard", "haystack", "bamboo"], town: ["shop", "hotel", "hut", "shop", "cafe"], hill: ["sal", "sal", "tree", "sal", "hut"], towns: [[120, 800], [1100, 1700], [2950, 3300]], every: [2, 2, 2, 1], island: WILD,
  zones: [{ from: 2050, to: 2700, left: WILD, right: WILD, hill: ["sal", "tree", "sal"] }, { from: 4500, to: 6800, left: WILD, right: WILD, hill: ["sal", "sal", "tree", "sal", "elephant", "sal", "deer", "sal"] }],
});
placeSites(segments, sites, marks, { tall: "sal", round: "tree", low: "bush" });
standClear(segments, HALF);
// A gate across the forest track, and what lives along it.
const park = (z: number) => segments[z / 5].ways![0];
segments[1000].props.push({ kind: "parkgate", x: park(5000).x });
for (const [z, kind, side] of [[5120, "deer", -1], [5210, "tiger", 1], [5350, "elephant", -1], [5480, "deer", 1], [5640, "tiger", -1], [5760, "rhino", 1], [5900, "elephant", 1], [6040, "tiger", -1], [6180, "deer", -1]] as const) segments[z / 5].props.push({ kind, x: park(z).x + side * (park(z).half + 3.4) });
for (const [z, x] of [[2270, -10.5], [2300, -12], [2345, -10], [6835, -11], [6845, 11.5], [6975, -12], [6985, 12]]) segments[z / 5].props.push({ kind: "croc", x });

const areas = [
  { to: 900, names: [w("नारायणगढ", "Narayangadh"), w("पुल्चोक", "Pulchowk"), w("देवघाट", "Devghat")] },
  { to: 1900, names: [w("भरतपुर", "Bharatpur"), w("चौबिसकोठी", "Chaubiskothi"), w("हाकिमचोक", "Hakim Chowk")] },
  { to: 2750, names: [w("बीसहजारी", "Bis Hazari"), w("गीतानगर", "Gitanagar"), w("टिकौली", "Tikauli")] },
  { to: 3500, names: [w("टाँडी", "Tandi"), w("रत्ननगर", "Ratnanagar"), w("खैरहनी", "Khairahani")] },
  { to: 4600, names: [w("सौराहा", "Sauraha"), w("बछ्यौली", "Bachhauli"), w("थारु", "Tharu")] },
  { to: 6700, names: [w("निकुञ्ज", "Park View"), w("कसरा", "Kasara"), w("गैंडा", "Rhino")] },
  { to: Infinity, names: [w("राप्ती", "Rapti"), w("मेघौली", "Meghauli")] },
];
const routes = [w("नारायणगढ", "Narayangadh"), w("सौराहा", "Sauraha"), w("हेटौंडा", "Hetauda"), w("बुटवल", "Butwal"), w("टाँडी", "Tandi"), w("बिरगञ्ज", "Birgunj"), w("मेघौली", "Meghauli"), w("काठमाडौं", "Kathmandu"), w("लुम्बिनी", "Lumbini"), w("जनकपुर", "Janakpur")];
/** Village dogs by the houses, rhinos where the forest comes down to the road, tigers in the park. */
const prowl: Haunt[] = [
  { kind: "dog", z: 620, side: 1 }, { kind: "dog", z: 1250, side: -1, pack: 2 }, { kind: "dog", z: 1620, side: 1 }, { kind: "rhino", z: 2480, side: 1 }, { kind: "dog", z: 3150, side: -1, pack: 3 }, { kind: "dog", z: 3980, side: 1, pack: 2 },
  { kind: "tiger", z: 5170, side: 1, way: -1 }, { kind: "rhino", z: 5560, side: -1, way: -1 }, { kind: "tiger", z: 6240, side: 1, way: -1 }, { kind: "dog", z: 5500, side: 1, pack: 2, way: 1 }, { kind: "rhino", z: 7120, side: -1 }, { kind: "dog", z: 7600, side: 1, pack: 2 },
];
export const CHITWAN: MapDef = {
  id: "chitwan", course: "chitwan-park", name: "Chitwan", nepali: "चितवन", theme: "chitwan", rough: 2,
  about: w("बाक्लो कुहिरो। छोटो बाटो निकुञ्जभित्र, बाघ र हात्तीसँगै।", "Thick fog, and a short cut through the park, past tigers and elephants."),
  segments, length: LENGTH, half: HALF, hills: 0.07, sites, areas, routes, animals: ["rhino", "cow"], goats: { every: 800 }, prowl, forks,
  patrols: PATROLS, pace: 2.6, traffic: { mix: ["truck", "bus", "jeep", "tractor", "truck", "coach", "jeep", "tempo", "tractor", "micro"], gap: 1.15, cows: 1.7 },
};
