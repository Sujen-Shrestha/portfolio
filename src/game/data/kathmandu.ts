import type { Fork, Haunt, MapDef, Segment, Site } from "../sim/types";
import { between, bridge, dip, dress, forkRoad, lay, pit, placeSites, road, shapeLand, standClear, vary, w, type Marks } from "./course";

const PATROLS = [600, 1650, 2750, 3700, 4800, 5500];
const LENGTH = 6200, HALF = 4.6;
/** The Ring Road: once clockwise round the valley floor, ending near where it began. */
const segments = road([
  [260, 0, 1], [300, 0.0027, 2], [220, 0.00432, -2], [240, 0, 3], [220, -0.004, 5], [260, 0.00495, -4], // Kalanki to Swayambhu
  [240, 0.0027, -5], [220, -0.005, 0], [260, 0.0063, 3], [200, 0, 0], [240, 0.0045, 2], // Gongabu
  [260, -0.004, 4], [220, 0.0063, -3], [240, 0.0028, -4], [200, -0.005, 6], [60, 0, -4], // Narayan Gopal Chowk
  [260, 0.0049, -2], [240, 0.0021, 3], [220, -0.004, 0], [260, 0.0042, 4], // Boudha
  [240, 0.0056, -6], [220, -0.006, -5], [240, 0.0028, 2], [200, 0, 3], // Pashupati
  [260, 0.00455, -3], [220, -0.004, -4], [260, 0.0042, 2], [500, 0.0014, 1], [1600],
]);
/** Each neighbourhood has its own width: broad at the junctions, squeezed past the shrines. */
vary(segments, 5.6, [[640, 5.6], [820, 4.3], [1500, 4.3], [1680, 6.2], [2380, 6.2], [2560, 4.6], [3240, 4.8], [3420, 4.2], [3900, 4.2], [4640, 4.2], [4880, 4.2], [5080, 6.4]]);
const forks: Fork[] = [{ from: 4030, to: 4470, left: { half: 3.6, rough: 0.5, brick: true, name: w("पुरानो बजार", "Old Bazaar") }, right: { half: 5, stretch: 1.35, name: w("चक्रपथ", "Ring Road") } }];
forkRoad(segments, HALF, forks);
bridge(segments, HALF, 2470, 2535); // the Bishnumati
bridge(segments, HALF, 4960, 5030); // the Bagmati
dip(segments, 285, 560, 6.6, [395, 455]); // the only underpass in Nepal, at Kalanki
lay(segments, 1300, 1480, { rough: 0.7 }); // the road is good as far as Swayambhu
lay(segments, 3260, 3400, { rough: 0.8 });
pit(segments, HALF, 1300, 6100, 75, 88);
const sites: Site[] = [
  { id: "kalanki", name: "Kalanki", nepali: "कलंकी", z: 420 },
  { id: "swayambhu", name: "Swayambhunath", nepali: "स्वयम्भूनाथ", z: 1180 },
  { id: "gongabu", name: "Gongabu Bus Park", nepali: "गोंगबु बसपार्क", z: 2060 },
  { id: "narayangopal", name: "Narayan Gopal Chowk", nepali: "नारायणगोपाल चोक", z: 2900 },
  { id: "boudha", name: "Boudhanath", nepali: "बौद्धनाथ", z: 3760 },
  { id: "pashupati", name: "Pashupatinath", nepali: "पशुपतिनाथ", z: 4640 },
  { id: "koteshwor", name: "Koteshwor", nepali: "कोटेश्वर", z: 5560 },
];
export const marks: Marks = { swayambhu: { kind: "swayambhu", x: 32, hill: 8, wide: 14 }, gongabu: { kind: "buspark", x: 24, hill: 0.6, wide: 12 }, boudha: { kind: "boudha", x: 34, hill: 1.6, wide: 17 }, pashupati: { kind: "pashupati", x: 25, hill: 2.4, wide: 10 } };
shapeLand(segments, sites, marks);
const BUSES = ["bus-back", "micro-back", "bus-front", "coach-back", "microbus-back", "bus-back", "coach-front", "micro-front"];
dress(segments, sites, marks, {
  patrols: PATROLS, seed: 401, half: HALF, forks, left: ["newar"], right: ["newar"], town: ["block", "shop", "block", "newar", "cafe", "hotel"], hill: ["block", "newar", "block", "tree"], towns: [[30, 6900]], every: [2, 2, 1, 2], set: 3.4, both: true, island: ["newar", "block", "newar", "shop"],
  zones: [
    { from: 860, to: 1290, town: ["monkey", "tree", "flags", "monkey", "stall", "tree", "newar"], hill: ["tree", "tree", "newar", "tree"] }, // the wooded foot of Swayambhu
    { from: 1720, to: 2300, town: [...BUSES, "shop", "hotel"] }, // the bus park
    { from: 2560, to: 3200, town: ["block", "hotel", "block", "cafe"] }, // Maharajgunj
    { from: 3420, to: 3960, town: ["gumba", "newar", "stall", "newar", "cafe", "flags"], hill: ["newar", "gumba", "newar", "block"] }, // Boudha
    { from: 4480, to: 4940, town: ["stall", "newar", "tree", "stall", "newar", "monkey"], hill: ["tree", "newar", "tree"] }, // Pashupati
    { from: 5060, to: 7800, town: ["block", "shop", "block", "hotel", "taxi-back", "micro-back"] }, // Koteshwor
  ],
});
/** The old town, along the left arm: brick houses shoulder to shoulder on both sides, a shrine or a rest house where there is room. */
const HOUSES = ["newahouse", "newashop", "newahouse", "newar", "newashop", "newahouse", "pati", "newahouse", "newashop", "newar"], KEEP = new Set(["sign", "splitboard", "divide", "barricade", "checkpost"]);
export function oldTown(segments: Segment[]) {
segments.forEach((s, i) => {
  const gap = between(s);
  if (!gap || !s.ways) return;
  const [a, b] = gap, out = s.ways[0].x - s.ways[0].half, marked = s.props.some((p) => KEEP.has(p.kind) && p.x > a && p.x < b), was = segments[i - 1].props, crowded = was.some((p) => p.kind === "divide" || p.kind === "barricade");
  s.props = s.props.filter((p) => KEEP.has(p.kind) || p.x >= b);
  if (!s.props.some((p) => p.kind === "sign" && p.x < out)) s.props.push({ kind: i % 17 === 5 ? "dega" : HOUSES[(i * 7) % 10], x: out - 3.9 });
  if (i % 2) s.props.push({ kind: "newahouse", x: out - 12 - (i % 5) });
  if (marked || crowded || b - a < 8.4) return;
  s.props.push({ kind: b - a > 13 ? HOUSES[(i * 3 + 1) % 10] : i % 2 ? "chaitya" : "pati", x: b - a > 13 ? a + 3.9 : (a + b) / 2 });
  if (b - a > 17) s.props.push({ kind: i % 6 === 0 ? "dega" : i % 6 === 3 ? "chaitya" : HOUSES[(i * 7 + 3) % 10], x: b - 3.9 });
});
// The gateway stands where the arm is on its own.
const g = segments.findIndex((s) => { const q = between(s); return !!q && q[1] - q[0] > 6.4; });
if (g > 0) segments[g].props.push({ kind: "dhoka", x: segments[g].ways![0].x });
}
/** Lamp posts, which the wires hang from. */
export const lampPosts = (segments: Segment[]) => segments.forEach((s, i) => {
  if (i > 8 && i % 8 === 4 && !s.deck && !s.trench) for (const side of i % 16 === 4 || s.ways ? [-1, 1] : [1]) { const h = s.half ?? HALF, x = s.ways ? s.ways[side < 0 ? 0 : 1].x + side * s.ways[side < 0 ? 0 : 1].half : (s.mid ?? 0) + side * h; s.props.push({ kind: "pole", x: x + side * 1.9 }); }
});
oldTown(segments);
lampPosts(segments);
segments.forEach((s, i) => {
  const z = i * 5;
  if ((z > 900 && z < 1290 && i % 7 === 0) || (z > 3440 && z < 3900 && i % 9 === 0)) s.flags = true;
});
placeSites(segments, sites, marks, { tall: "tree", round: "tree", low: "bush" }, HALF + 3.6);
standClear(segments, HALF);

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
/** Street dogs, alone or in packs. */
const prowl = ([[760, 1], [1120, -1, 2], [1560, 1], [2340, 1], [2700, -1, 2], [3480, -1, 2], [3880, 1, 3], [4620, -1], [4860, 1, 2], [5250, -1, 2], [5640, 1], [5960, -1, 2]] as const).map(([z, side, pack]): Haunt => ({ kind: "dog", z, side, pack }));
export const KATHMANDU: MapDef = {
  id: "kathmandu", course: "kathmandu-underpass", name: "Kathmandu Ring Road", nepali: "काठमाडौं चक्रपथ", theme: "kathmandu", rough: 3,
  about: w("रातको चक्रपथ: साँघुरो बाटो, बाक्लो जाम, जताततै प्रहरी।", "The Ring Road by night: tight streets, thick traffic, police everywhere."),
  segments, length: LENGTH, half: HALF, hills: 0.16, sites, areas, routes, animals: ["dog0/lie", "dog1/stand", "dog2/lie", "dog0/stand", "dog1/lie"], prowl, loop: true, forks,
  patrols: PATROLS, pursuers: 1, pace: 1.5, traffic: { mix: ["micro", "bus", "micro", "tempo", "microbus", "taxi", "bus", "micro", "microbus", "taxi", "bus", "tempo"], gap: 0.6, cows: 1 },
};
