import type { MapDef } from "../sim/types";
import type { Language, Words } from "../text";

/** The words for one painted panel; size is a share of the panel's height. */
export type SignWord = { text: string; color: string; size: number };
type Entry = { words: Words; color: string; size: number };
const w = (ne: string, en: string): Words => ({ ne, en });
const of = (words: Words, color: string, size = 0.72): Entry => ({ words, color, size });
const join = (l: Words, r: Words, sep = " "): Words => ({ ne: l.ne + sep + r.ne, en: l.en + sep + r.en });
const FIRMS = [w("मोबाइल", "Mobile"), w("मोमो", "Momo"), w("मेडिकल", "Medical"), w("टेलर्स", "Tailors"), w("किराना", "Grocery"), w("बाइक वर्कसप", "Bike Workshop"), w("ब्युटी पार्लर", "Beauty Parlour")];
/** Yellow warning signs. */
export const WARN: Record<string, Words> = { merge: w("बाटो जोडिन्छ", "ROADS JOIN"), brick: w("इँटाको बाटो", "BRICK ROAD"), slow: w("बिस्तारै!", "SLOW!"), bend: w("घुम्ती", "SHARP BEND"), split: w("बाटो छुट्टिन्छ", "ROAD SPLITS"), slide: w("पहिरो", "LANDSLIDE"), bridge: w("पुल", "BRIDGE"), narrow: w("साँघुरो बाटो", "NARROW ROAD"), wide: w("फराकिलो बाटो", "ROAD WIDENS"), bumps: w("खाल्डाखुल्डी", "BUMPY ROAD"), gravel: w("ग्राभेल", "GRAVEL"), snow: w("हिउँ", "SNOW"), fog: w("कुहिरो", "FOG"), wild: w("वन्यजन्तु", "WILD ANIMALS"), tilt: w("ढल्केको बाटो", "TILTED ROAD"), underpass: w("अन्डरपास", "UNDERPASS"), onelane: w("आधा बाटो बिग्रेको", "HALF ROAD BROKEN") };
const HERE = w("पोखरा", "Pokhara");

/** What each panel of a sprite says, in the order the panels were built. seed tells one bus or café from the next. */
function entries(name: string, seed: number, z: number, map: MapDef, say?: string): Entry[] {
  const routes = map.routes ?? [HERE], area = map.areas?.find((a) => z < a.to)?.names ?? [HERE];
  const to = routes[seed % routes.length], from = routes[(seed * 5 + 3) % routes.length], local = area[seed % area.length];
  switch (name) {
    case "board": { const s = map.sites?.find((q) => q.z > z); return [of(s ? w(s.nepali, s.name) : HERE, "#ffd34d", 0.42)]; } // the next famous place
    case "block": return [of(join(local, FIRMS[seed % FIRMS.length]), "#fff", 0.66)];
    case "buspark": return [of(w("गोंगबु बसपार्क", "Gongabu Bus Park"), "#fff", 0.7)];
    case "fishstall": return [of(join(local, w("ताजा माछा", "Fresh Fish")), "#fff", 0.62)];
    case "cablecar": return [of(w("मनकामना केबलकार", "Manakamana Cable Car"), "#fff", 0.66)];
    case "parkgate": return [of(w("चितवन राष्ट्रिय निकुञ्ज", "Chitwan National Park"), "#ffe28a", 0.66)];
    case "microbus-front": return [of(to, "#fff")];
    case "micro-front": return [of(to, "#ffe27a")];
    case "micro-back": return [of(w("ग १ ज २०८३", "GA 1 JA 2083"), "#fff", 0.7), of(to, "#fff", 0.78)];
    case "bus-front": return [of(from === to ? to : join(from, to, " – "), "#ffb52e", 0.66)];
    case "bus-back": return [of(to, "#ffb52e", 0.74), of(w("बिस्तारै, ज्यान ठूलो!", "Go slow, live long!"), "#c81f2b", 0.66)];
    case "coach-front": return [of(w("काठमाडौं – पोखरा", "Kathmandu – Pokhara"), "#ffe28a", 0.68)];
    case "coach-back": return [of(w("माछापुच्छ्रे यातायात", "Machhapuchhre Travels"), "#ffe28a", 0.95)];
    case "truck-front": return [of(w("सडकको राजा", "King of the Road"), "#ffe28a", 0.55)];
    case "truck-back": return [of(w("फेरि भेटौंला", "See you again"), "#ffe28a", 0.8), of(w("हर्न प्लिज", "Horn please"), "#fff", 0.8)];
    case "tempo-front": case "tempo-back": return [of(w("सफा टेम्पो", "Safa Tempo"), "#1d7a45")];
    case "taxi-front": case "taxi-back": return [of(w("ट्याक्सी", "TAXI"), "#1a0f2b", 0.9)];
    case "sign": return [of(WARN[say ?? "slow"], "#c81f2b", 0.42)];
    case "splitboard": { const f = map.forks?.find((q) => q.from > z - 30); return f ? [of(f.left.name, "#ffe28a", 0.6), of(f.right.name, "#ffffff", 0.6)] : []; }
    case "dhoka": { const f = map.forks?.find((q) => q.to > z); return f ? [of(f.left.name, "#ffd34d", 0.66)] : []; }
    case "shrine": return [of(w("सेतीदेवी माई", "Seti Devi Mai"), "#ffd34d", 0.7)];
    case "gumba": return [of(w("बौद्ध गुम्बा", "Boudha Gumba"), "#ffd34d", 0.7)];
    case "shop": return [of(join(local, w("चिया पसल", "Tea Shop")), "#fff", 0.66)];
    case "cafe": return [of(join(local, w("क्याफे", "Café")), "#ffe27a", 0.66)];
    case "hotel": return [of(join(w("होटल", "Hotel"), local), "#fff", 0.62)];
    case "barrier": return [of(w("प्रहरी", "POLICE"), "#fff", 0.72)];
    case "checkpost": return [of(w("प्रहरी चौकी", "Police Post"), "#fff", 0.6)];
    case "gate": return [of(map.gate ?? w("समाप्त", "FINISH"), "#fff", 0.72)];
    case "museum": return [of(w("पर्वतीय संग्रहालय", "Mountain Museum"), "#ffd98a", 0.78)];
  }
  return [];
}
export const signText = (name: string, seed: number, z: number, map: MapDef, l: Language, say?: string): SignWord[] => entries(name, seed, z, map, say).map((e) => ({ text: e.words[l], color: e.color, size: e.size }));
