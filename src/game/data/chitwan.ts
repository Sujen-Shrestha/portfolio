import type { MapDef, Site } from "../sim/types";
import { dress, placeSites, road, shapeLand, w, type Marks } from "./course";

const PATROLS = [2000, 4400, 6700];
const LENGTH = 8200, HALF = 7;
/** Flat out across the Terai: long straights, lazy bends, low fog. */
const segments = road([
  [500, 0, 1], [380, 0.004, -1], [520, 0, 2], [340, -0.005, -1], [600, 0, 1], // Bharatpur
  [360, 0.006, -2], [480, 0, 2], [320, -0.007, 0], [560, 0, -1], [380, 0.005, 2], // Tandi
  [520, 0, -2], [340, -0.006, 1], [420, 0.008, 1], [560, 0, -1], [360, -0.007, 0], // Sauraha, the Rapti
  [500, 0, 2], [380, 0.006, -1], [700, 0, 0], [1700],
]);
const sites: Site[] = [
  { id: "narayangadh", name: "Narayangadh", nepali: "नारायणगढ", z: 380 },
  { id: "bharatpur", name: "Bharatpur", nepali: "भरतपुर", z: 1300 },
  { id: "bishazari", name: "Bis Hazari Lake", nepali: "बीसहजारी ताल", z: 2500 },
  { id: "tandi", name: "Tandi", nepali: "टाँडी", z: 3700 },
  { id: "sauraha", name: "Sauraha Tharu Village", nepali: "सौराहा थारु गाउँ", z: 4900 },
  { id: "rapti", name: "Rapti Watchtower", nepali: "राप्ती मचान", z: 6200 },
  { id: "park", name: "Chitwan National Park", nepali: "चितवन राष्ट्रिय निकुञ्ज", z: 7500 },
];
const marks: Marks = { sauraha: { kind: "tharu", x: 27, hill: 0.5, wide: 11 }, rapti: { kind: "machan", x: 23, hill: 0.5, wide: 9 }, park: { kind: "parkgate", x: 26, hill: 0.4, wide: 11 } };
shapeLand(segments, sites, marks);
dress(segments, sites, marks, { patrols: PATROLS, seed: 745, half: HALF, left: ["mustard", "mustard", "sal", "haystack", "mustard"], right: ["sal", "sal", "hut", "mustard", "haystack", "bamboo"], town: ["shop", "hotel", "hut", "shop", "cafe"], hill: ["sal", "sal", "sal", "elephant", "hut"], towns: [[120, 800], [1100, 1700], [3500, 3950]], every: [2, 2, 2, 1] });
placeSites(segments, sites, marks, { tall: "sal", round: "tree", low: "bush" });

const areas = [
  { to: 900, names: [w("नारायणगढ", "Narayangadh"), w("पुल्चोक", "Pulchowk"), w("देवघाट", "Devghat")] },
  { to: 2000, names: [w("भरतपुर", "Bharatpur"), w("चौबिसकोठी", "Chaubiskothi"), w("हाकिमचोक", "Hakim Chowk")] },
  { to: 3200, names: [w("बीसहजारी", "Bis Hazari"), w("गीतानगर", "Gitanagar"), w("टिकौली", "Tikauli")] },
  { to: 4300, names: [w("टाँडी", "Tandi"), w("रत्ननगर", "Ratnanagar"), w("खैरहनी", "Khairahani")] },
  { to: 5600, names: [w("सौराहा", "Sauraha"), w("बछ्यौली", "Bachhauli"), w("थारु", "Tharu")] },
  { to: 6900, names: [w("राप्ती", "Rapti"), w("गैंडा", "Rhino"), w("कसरा", "Kasara")] },
  { to: Infinity, names: [w("निकुञ्ज", "Park View"), w("मेघौली", "Meghauli")] },
];
const routes = [w("नारायणगढ", "Narayangadh"), w("सौराहा", "Sauraha"), w("हेटौंडा", "Hetauda"), w("बुटवल", "Butwal"), w("टाँडी", "Tandi"), w("बिरगञ्ज", "Birgunj"), w("मेघौली", "Meghauli"), w("काठमाडौं", "Kathmandu"), w("लुम्बिनी", "Lumbini"), w("जनकपुर", "Janakpur")];
export const CHITWAN: MapDef = {
  id: "chitwan", course: "chitwan-terai", name: "Chitwan", nepali: "चितवन", theme: "chitwan", rough: 2,
  about: w("सिधा बाटो, बाक्लो कुहिरो, अनि बाटोमै गैंडा।", "Flat-out straights, thick fog, and rhinos in the road."),
  segments, length: LENGTH, half: HALF, hills: 0.07, sites, areas, routes, animals: ["rhino", "cow"],
  patrols: PATROLS, pace: 2.6, traffic: { mix: ["bus", "truck", "tractor", "tempo", "coach", "jeep", "tractor", "micro"], gap: 1.15, cows: 2 },
};
