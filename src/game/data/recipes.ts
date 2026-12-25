import type { MapDef, Segment } from "../sim/types";
import { marks as chitwan } from "./chitwan";
import { mend, w, type Dress, type Marks } from "./course";
import { lampPosts, marks as kathmandu, oldTown } from "./kathmandu";
import { marks as mustang } from "./mustang";
import { marks as pokhara } from "./pokhara";
import { marks as prithvi } from "./prithvi";
import { marks as sindhuli } from "./sindhuli";
import type { Fork, ProwlerKind } from "../sim/types";

export type Feature = "bridge" | "fork" | "slide" | "rough" | "snow" | "narrow" | "tilt" | "mended";
type Zone = NonNullable<Dress["zones"]>[number];
type Look = Omit<Zone, "from" | "to">;
/** What makes a random road look and ride like its place. */
export type Recipe = {
  /** Sharpest bend of all, and of an ordinary one where there are hairpins too. */ bend: number; turn: number;
  /** Most it climbs in one stretch, how high a hump may be, and how many stretches in ten run straight. */ climb: number; hump: number; straight: number;
  surface?: Segment["surface"];
  marks: Marks;
  features: Feature[];
  /** Half its width where it narrows, and beside a famous place. */ narrow: number; wide?: number;
  /** What a broken stretch is like. */ broken: { surface?: Segment["surface"]; rough: number };
  /** Metres from the middle of the road to what lies below on the left. */ shore?: (i: number) => number;
  /** Famous places that stand away from the shore. */ inland?: string[];
  /** Where a barrier runs along the left. */ rail?: "steel" | "stone";
  fork?: { left: Fork["left"]; right: Fork["right"]; /** Its length, if not all the room there is. */ len?: number; /** The famous place on it. */ site?: string; look?: Look };
  dress: Pick<Dress, "left" | "right" | "town" | "hill" | "every" | "set" | "both" | "island">;
  /** It is a city all the way. */ city?: boolean;
  /** How it looks around some famous places. */ looks?: Record<string, Look>;
  grove: { tall: string; round: string; low: string }; board?: number;
  /** What attacks beside the road, and on the wild arm of a fork. */ prowl?: { kind: ProwlerKind; pack?: number }[]; wild?: ProwlerKind[];
  /** Last touches of its own. */ finish?: (map: MapDef, random: () => number) => void;
};

const WILD = ["sal", "sal", "tree", "sal", "bamboo", "sal", "bush"];
const BUSES = ["bus-back", "micro-back", "bus-front", "coach-back", "microbus-back", "bus-back", "coach-front", "micro-front"];
const siteAt = (map: MapDef, id: string) => map.sites!.find((s) => s.id === id)?.z;

export const RECIPES: Record<string, Recipe> = {
  mustang: {
    bend: 0.012, turn: 0.012, climb: 14, hump: 5, straight: 1.5, surface: "gravel", marks: mustang, narrow: 4.7, broken: { rough: 0.8 },
    features: ["snow", "fork", "bridge", "tilt", "rough", "narrow"],
    shore: (i) => 24 + Math.sin(i / 11) * 3,
    fork: { len: 520, left: { half: 4.2, surface: "gravel", rough: 0.8, name: w("नदीको बगर", "River Bed") }, right: { half: 5, surface: "gravel", stretch: 1.25, name: w("जिप बाटो", "Jeep Road") } },
    dress: { left: ["ochre", "flags", "chorten", "ochre", "maniwall", "yak"], right: ["ochre", "mudhouse", "flags", "poplar", "maniwall", "chorten"], town: ["mudhouse", "mudhouse", "poplar", "shop"], hill: ["ochre", "yak", "ochre", "poplar"], island: ["ochre", "yak", "ochre"], every: [4, 4, 2, 3] },
    looks: { marpha: { left: ["apple", "apple", "wall", "apple", "flags"], right: ["apple", "mudhouse", "apple", "poplar"], town: ["mudhouse", "apple", "mudhouse", "shop"], hill: ["apple", "apple", "poplar"] } },
    grove: { tall: "poplar", round: "ochre", low: "ochre" }, board: 8.6,
    finish: (map) => { const z = siteAt(map, "jomsom"); if (z) map.segments.slice(z / 5 - 25, z / 5 + 26).forEach((s) => { if (!s.deck) s.surface = "tar"; }); mend(map.segments); },
  },
  pokhara: {
    bend: 0.012, turn: 0.012, climb: 15, hump: 9, straight: 1.5, marks: pokhara, narrow: 5.7, broken: { rough: 0.5 },
    features: ["rough", "tilt", "narrow"],
    shore: (i) => 13.2 + Math.sin(i / 9) * 1.6, inland: ["falls", "museum", "temple"],
    dress: { left: ["bamboo", "flags", "wall", "tree", "pine"], right: ["shop", "house", "bamboo", "wall", "flags", "pine", "house"], town: ["cafe", "hotel", "cafe", "shop"], hill: ["pine", "pine", "tree", "house"], every: [3, 3, 2, 2] },
    grove: { tall: "pine", round: "tree", low: "bush" },
    finish: (map, random) => map.segments.forEach((s, i) => { if (i % 5 === 0 && s.lake! < 18) s.props.push({ kind: "boat", x: -(s.lake! + 3 + random() * 14) }); }),
  },
  prithvi: {
    bend: 0.011, turn: 0.011, climb: 6, hump: 5, straight: 1.5, marks: prithvi, narrow: 5.7, broken: { surface: "gravel", rough: 0.6 },
    features: ["slide", "mended", "bridge", "rough", "tilt", "narrow"],
    shore: (i) => 13 + Math.sin(i / 8) * 1.4 + 30 * Math.max(0, 1 - (i * 5) / 260), rail: "steel",
    dress: { left: ["bush", "tree", "rock", "flags", "bamboo"], right: ["house", "bamboo", "rock", "shop", "pine", "wall"], town: ["fishstall", "hotel", "shop", "cafe", "fishstall"], hill: ["pine", "tree", "pine", "house"], every: [3, 3, 2, 1] },
    grove: { tall: "pine", round: "tree", low: "bush" },
  },
  chitwan: {
    bend: 0.008, turn: 0.008, climb: 2, hump: 0, straight: 5, marks: chitwan, narrow: 5.7, broken: { rough: 0.5 },
    features: ["fork", "bridge", "rough", "narrow"],
    fork: { site: "park", left: { half: 4.2, surface: "gravel", rough: 0.35, name: w("निकुञ्ज", "National Park"), beasts: ["tiger", "elephant", "deer", "rhino", "deer"] }, right: { half: 7, stretch: 1.24, name: w("राजमार्ग", "Highway") }, look: { left: WILD, right: WILD, hill: ["sal", "sal", "tree", "sal", "elephant", "sal", "deer", "sal"] } },
    dress: { left: ["mustard", "sal", "sal", "haystack", "mustard", "tree"], right: ["sal", "sal", "hut", "mustard", "haystack", "bamboo"], town: ["shop", "hotel", "hut", "shop", "cafe"], hill: ["sal", "sal", "tree", "sal", "hut"], every: [2, 2, 2, 1], island: WILD },
    looks: { bishazari: { left: WILD, right: WILD, town: WILD, hill: ["sal", "tree", "sal"] } },
    grove: { tall: "sal", round: "tree", low: "bush" },
    prowl: [{ kind: "dog" }, { kind: "dog", pack: 2 }, { kind: "rhino" }, { kind: "dog", pack: 3 }], wild: ["tiger", "rhino", "tiger"],
    finish: (map, random) => {
      const f = map.forks?.[0], segs = map.segments;
      if (f) {
        const park = (z: number) => segs[z / 5].ways![0];
        segs[(f.from + 200) / 5].props.push({ kind: "parkgate", x: park(f.from + 200).x });
        for (let z = f.from + 280, k = 0; z < f.to - 220; z += 5 * Math.round(20 + random() * 12), k++) { const p = park(z), side = random() < 0.5 ? -1 : 1; segs[z / 5].props.push({ kind: ["deer", "elephant", "deer", "rhino"][k % 4], x: p.x + side * (p.half + 3.4) }); }
      }
      segs.forEach((s, i) => { if (s.deck && !segs[i - 1].deck) segs[i - 4].props.push({ kind: "croc", x: -12 }, { kind: "croc", x: 12 }); });
    },
  },
  kathmandu: {
    bend: 0.0065, turn: 0.0065, climb: 5, hump: 0, straight: 1.5, marks: kathmandu, narrow: 4.2, wide: 5.8, broken: { rough: 0.8 },
    features: ["fork", "bridge", "rough", "narrow"], city: true,
    fork: { len: 440, left: { half: 3.6, rough: 0.5, brick: true, name: w("पुरानो बजार", "Old Bazaar") }, right: { half: 5, stretch: 1.35, name: w("चक्रपथ", "Ring Road") } },
    dress: { left: ["newar"], right: ["newar"], town: ["block", "shop", "block", "newar", "cafe", "hotel"], hill: ["block", "newar", "block", "tree"], every: [2, 2, 1, 2], set: 3.4, both: true, island: ["newar", "block", "newar", "shop"] },
    looks: {
      swayambhu: { town: ["monkey", "tree", "flags", "monkey", "stall", "tree", "newar"], hill: ["tree", "tree", "newar", "tree"] },
      gongabu: { town: [...BUSES, "shop", "hotel"] },
      narayangopal: { town: ["block", "hotel", "block", "cafe"] },
      boudha: { town: ["gumba", "newar", "stall", "newar", "cafe", "flags"], hill: ["newar", "gumba", "newar", "block"] },
      pashupati: { town: ["stall", "newar", "tree", "stall", "newar", "monkey"], hill: ["tree", "newar", "tree"] },
      koteshwor: { town: ["block", "shop", "block", "hotel", "taxi-back", "micro-back"] },
    },
    grove: { tall: "tree", round: "tree", low: "bush" }, board: 8.2,
    prowl: [{ kind: "dog" }, { kind: "dog", pack: 2 }, { kind: "dog" }, { kind: "dog", pack: 3 }],
    finish: (map) => {
      oldTown(map.segments);
      lampPosts(map.segments);
      for (const id of ["swayambhu", "boudha"]) { const z = siteAt(map, id); if (z) for (let i = z / 5 - 40; i < z / 5 + 20; i += 8) if (!map.segments[i].deck) map.segments[i].flags = true; }
    },
  },
  sindhuli: {
    bend: 0.021, turn: 0.012, climb: 12, hump: 0, straight: 0.5, marks: sindhuli, narrow: 4.6, broken: { surface: "gravel", rough: 0.7 },
    features: ["slide", "tilt", "bridge", "rough", "narrow"],
    shore: (i) => 12 + Math.sin(i / 7) * 1.1 + 26 * Math.max(0, 1 - (i * 5) / 240), rail: "stone",
    dress: { left: ["bush", "pine", "rock", "tree"], right: ["house", "wall", "bamboo", "rock", "pine", "maize"], town: ["shop", "house", "hotel", "shop", "cafe"], hill: ["pine", "house", "tree", "maize", "pine"], every: [2, 3, 2, 2] },
    grove: { tall: "pine", round: "tree", low: "bush" }, board: 8.4,
  },
};
