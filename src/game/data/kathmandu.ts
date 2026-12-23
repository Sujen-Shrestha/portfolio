import type { MapDef, Site } from "../sim/types";
import { dress, placeSites, road, shapeLand, w, type Marks } from "./course";

const PATROLS = [900, 1900, 3050, 4450, 5400];
const LENGTH = 6200, HALF = 4.6;
/** The Ring Road: a slow clockwise loop over the valley floor. */
const segments = road([
  [260, 0, 1], [300, 0.004, 2], [220, 0.007, -2], [240, 0, 3], [220, -0.004, 5], [260, 0.008, -4], // Kalanki to Swayambhu
  [240, 0.003, -5], [220, -0.006, 0], [260, 0.009, 3], [200, 0, 0], [240, 0.006, 2], // Gongabu
  [260, -0.005, 4], [220, 0.008, -3], [240, 0.004, -4], [200, -0.007, 6], [60, 0, -4], // Narayan Gopal Chowk
  [260, 0.009, -2], [240, 0.003, 3], [220, -0.005, 0], [260, 0.007, 4], // Boudha
  [240, 0.01, -6], [220, -0.008, -5], [240, 0.004, 2], [200, 0, 3], // Pashupati
  [260, 0.008, -3], [220, -0.004, -4], [260, 0.006, 2], [500, 0.002, 1], [1600],
]);
const sites: Site[] = [
  { id: "kalanki", name: "Kalanki", nepali: "कलंकी", z: 420 },
  { id: "swayambhu", name: "Swayambhunath", nepali: "स्वयम्भूनाथ", z: 1180 },
  { id: "gongabu", name: "Gongabu Bus Park", nepali: "गोंगबु बसपार्क", z: 2060 },
  { id: "narayangopal", name: "Narayan Gopal Chowk", nepali: "नारायणगोपाल चोक", z: 2900 },
  { id: "boudha", name: "Boudhanath", nepali: "बौद्धनाथ", z: 3760 },
  { id: "pashupati", name: "Pashupatinath", nepali: "पशुपतिनाथ", z: 4640 },
  { id: "koteshwor", name: "Koteshwor", nepali: "कोटेश्वर", z: 5560 },
];
const marks: Marks = { swayambhu: { kind: "swayambhu", x: 32, hill: 8, wide: 14 }, gongabu: { kind: "buspark", x: 24, hill: 0.6, wide: 12 }, boudha: { kind: "boudha", x: 34, hill: 1.6, wide: 17 }, pashupati: { kind: "pashupati", x: 25, hill: 2.4, wide: 10 } };
shapeLand(segments, sites, marks);
dress(segments, sites, marks, { patrols: PATROLS, seed: 401, half: HALF, left: ["newar", "block", "pole", "tree", "shop"], right: ["newar", "block", "shop", "newar"], town: ["newar", "block", "shop", "newar", "cafe", "hotel"], hill: ["block", "newar", "block", "tree"], towns: [[30, 6900]], every: [3, 2, 1, 1], set: 3.4, both: true });
segments.forEach((s, i) => { if (i > 8 && i % 8 === 4) s.props.push({ kind: "pole", x: i % 16 === 4 ? -(HALF + 1.9) : HALF + 1.9 }); });
placeSites(segments, sites, marks, { tall: "tree", round: "tree", low: "bush" }, HALF + 3.6);

const areas = [
  { to: 860, names: [w("कलंकी", "Kalanki"), w("सितापाइला", "Sitapaila"), w("बाफल", "Bafal"), w("रविभवन", "Rabi Bhawan")] },
  { to: 1700, names: [w("स्वयम्भू", "Swayambhu"), w("बनस्थली", "Banasthali"), w("ढुङ्गेधारा", "Dhungedhara")] },
  { to: 2500, names: [w("बालाजु", "Balaju"), w("माछापोखरी", "Machhapokhari"), w("गोंगबु", "Gongabu"), w("सामाखुसी", "Samakhusi")] },
  { to: 3300, names: [w("बसुन्धरा", "Basundhara"), w("महाराजगञ्ज", "Maharajgunj"), w("चक्रपथ", "Chakrapath")] },
  { to: 4200, names: [w("चाबहिल", "Chabahil"), w("बौद्ध", "Boudha"), w("मित्रपार्क", "Mitrapark")] },
  { to: 5100, names: [w("गौशाला", "Gaushala"), w("सिनामङ्गल", "Sinamangal"), w("तिलगङ्गा", "Tilganga")] },
  { to: Infinity, names: [w("तीनकुने", "Tinkune"), w("कोटेश्वर", "Koteshwor"), w("जडीबुटी", "Jadibuti")] },
];
const routes = [w("रत्नपार्क", "Ratna Park"), w("कलंकी", "Kalanki"), w("लगनखेल", "Lagankhel"), w("चाबहिल", "Chabahil"), w("गोंगबु", "Gongabu"), w("कोटेश्वर", "Koteshwor"), w("बौद्ध", "Boudha"), w("सुन्धारा", "Sundhara"), w("भक्तपुर", "Bhaktapur"), w("बालाजु", "Balaju"), w("कीर्तिपुर", "Kirtipur"), w("जावलाखेल", "Jawalakhel")];
export const KATHMANDU: MapDef = {
  id: "kathmandu", course: "kathmandu-ring", name: "Kathmandu Ring Road", nepali: "काठमाडौं चक्रपथ", theme: "kathmandu", rough: 3,
  about: w("साँघुरो बाटो, बाक्लो जाम, जताततै प्रहरी।", "Narrow road, thick traffic, police everywhere."),
  segments, length: LENGTH, half: HALF, hills: 0.16, sites, areas, routes, animals: ["cow"],
  patrols: PATROLS, pace: 1.5, traffic: { mix: ["micro", "taxi", "tempo", "microbus", "bus", "taxi", "micro", "tempo", "truck", "taxi"], gap: 0.6, cows: 1.2 },
};
