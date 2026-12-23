import type { ThemeId } from "../sim/types";

type Pair = [string, string];
/** Everything about a place's light and land that is not a sprite. */
export type Theme = {
  /** Sky from the top down to the horizon, how many stars, and cloud shade and light. */
  sky: string[]; stars: number; clouds: Pair;
  /** Far peaks: colour from summit to foot, sunlit and shaded snow, how far snow reaches (0 for none), and their height. */
  peaks: { base: string[]; snow: Pair; reach: number; tall: number; shape: "fishtail" | "range" | "none" };
  /** Three nearer ridges, back to front, each a colour from top to bottom, and how high they stand. */
  ridges: [Pair, Pair, Pair]; ridgeTall: number; ridgeShape: "soft" | "mesa" | "city" | "trees"; lights: number;
  /** What distance fades to, and how much of the road ahead stays clear: 1 is a fine evening, 0.3 thick fog. */
  haze: [number, number, number]; clear: number;
  ground: string; verge: Pair;
  /** Hillside from the roadside to the top; treads and the steps between them. */
  tread: Pair; riser: Pair; crest: string; bank: [string, string, string, string];
  /** The low ground past the left edge: a lake, a river or fields. No glint means dry land. */
  low: Pair; glint?: string;
  /** The far wall of a gorge: distance from the road, height and colours. */
  wall?: { x: number; h: number; colors: Pair };
  tar: Pair; dirt: Pair; gravel: Pair;
  /** Tints that settle a landmark into the land: its foot, and the air in front of it. */
  foot: string; air: string;
  gliders?: boolean;
  /** Colours of a river under a bridge. */
  stream: Pair;
  /** After dark: the colour everything is dimmed to, and lit from by lamps and windows. */
  night?: string;
  /** Banks of fog drifting over the road, 0 to 1. */
  drift?: number;
};
export const SNOW: Pair = ["#eef3fb", "#dde6f3"];

const DUSK = { tar: ["#50486c", "#443d5d"] as Pair, dirt: ["#a87a58", "#9c7050"] as Pair, gravel: ["#b08a66", "#a47e5c"] as Pair };
export const THEMES: Record<ThemeId, Theme> = {
  pokhara: {
    sky: ["#1d1346", "#43217a", "#8b3088", "#e0526f", "#ff9a4d", "#ffd07a"], stars: 90, clouds: ["92,38,120", "255,170,130"],
    peaks: { base: ["#b98bd6", "#8a5bb0", "#d98aa0"], snow: ["#fff0ea", "#a678c8"], reach: 1, tall: 1, shape: "fishtail" },
    ridges: [["#7a4a94", "#5a3a80"], ["#4d3a7c", "#3f5a6a"], ["#33406a", "#2c5a52"]], ridgeTall: 1, ridgeShape: "soft", lights: 130,
    haze: [214, 112, 128], clear: 1, ground: "#8a6a8e", verge: ["#5a8a48", "#517f43"],
    tread: ["#5f9a4c", "#c49a6c"], riser: ["#3f5f3c", "#70505a"], crest: "#7d6a72", bank: ["#7d9a52", "#6f8a4b", "#8f7a50", "#77604c"],
    low: ["#3a5fb4", "#4168bd"], glint: "#ffb37a", ...DUSK, foot: "74,98,70", air: "196,112,140", gliders: true, stream: ["#3a5fb4", "#4168bd"],
  },
  kathmandu: { // the valley after dark: a bowl of lights under a cold moon
    sky: ["#070a1e", "#0d1433", "#17204a", "#28305e", "#463f6c", "#6b4d6e"], stars: 170, clouds: ["34,38,84", "96,88,140"],
    peaks: { base: ["#3c4878", "#2a3260", "#3a3a66"], snow: ["#a9b8e6", "#56639c"], reach: 0.8, tall: 0.6, shape: "range" },
    ridges: [["#262c56", "#2a2a50"], ["#1f2347", "#241f42"], ["#191a38", "#211a36"]], ridgeTall: 0.9, ridgeShape: "city", lights: 900,
    haze: [62, 52, 92], clear: 0.8, ground: "#2b2946", verge: ["#7d7866", "#74705f"],
    tread: ["#857a6c", "#8c7a6c"], riser: ["#6f6258", "#6e5a50"], crest: "#5a4c62", bank: ["#767258", "#6f6a56", "#706254", "#665848"],
    low: ["#7a6e60", "#73675a"], tar: ["#6a6880", "#5f5d74"], dirt: ["#94806c", "#8a7664"], gravel: DUSK.gravel, foot: "80,72,72", air: "84,72,120", stream: ["#2c3a66", "#34436f"], night: "#747ab4",
  },
  prithvi: { // late sun down a green gorge
    sky: ["#234a7c", "#3f7fa8", "#86b8b4", "#f0cf92", "#ffc06a", "#ffe0a0"], stars: 0, clouds: ["120,130,150", "255,232,190"],
    peaks: { base: ["#a9c4d2", "#7fa4b4", "#d8c79a"], snow: ["#fffaf0", "#9db8cc"], reach: 0.7, tall: 0.8, shape: "range" },
    ridges: [["#6f9a94", "#5f8f82"], ["#4b8068", "#3f7558"], ["#356b48", "#2d5f3c"]], ridgeTall: 1.9, ridgeShape: "soft", lights: 40,
    haze: [214, 196, 146], clear: 0.95, ground: "#7f9a78", verge: ["#6a9a48", "#5f8e42"],
    tread: ["#5a9a46", "#8fae5c"], riser: ["#4a6b3c", "#76724e"], crest: "#66805a", bank: ["#7f9a50", "#8c8458", "#8d7a60", "#76685a"],
    low: ["#5f9fa0", "#6cabab"], glint: "#eefaf0", wall: { x: 78, h: 46, colors: ["#4b8250", "#41764a"] },
    tar: ["#5b5a6a", "#504f5f"], dirt: ["#b3916a", "#a68560"], gravel: DUSK.gravel, foot: "78,112,62", air: "206,186,136", stream: ["#5f9fa0", "#6cabab"],
  },
  mustang: { // thin air, ochre rock, hard light
    sky: ["#123a86", "#2462b4", "#5a9bd6", "#a9d0e4", "#f2dcb4", "#ffe2a8"], stars: 0, clouds: ["190,205,225", "255,255,250"],
    peaks: { base: ["#dbe6f4", "#9fb2d2", "#c8a892"], snow: ["#ffffff", "#a9bfe0"], reach: 1.5, tall: 1.12, shape: "range" },
    ridges: [["#c98a5e", "#b5764e"], ["#b56a42", "#a8623e"], ["#a87850", "#9c6c48"]], ridgeTall: 1.25, ridgeShape: "mesa", lights: 0,
    haze: [222, 190, 158], clear: 1, ground: "#c09a74", verge: ["#b8935f", "#ae8a58"],
    tread: ["#c29a66", "#c97f50"], riser: ["#a8744a", "#96543a"], crest: "#a8603e", bank: ["#bd986a", "#b89468", "#ad8c68", "#a0866a"],
    low: ["#a39c96", "#99928d"], tar: ["#6c6872", "#605c66"], dirt: ["#c8a274", "#bb966a"], gravel: ["#c4a27c", "#b89670"], foot: "184,140,92", air: "214,182,152", stream: ["#7f93a0", "#8a9eab"],
  },
  chitwan: { // sunrise soaking through fog
    sky: ["#8fa6b4", "#b2bdb8", "#d6cfb4", "#f0d9a4", "#f6dfae", "#f2e2ba"], stars: 0, clouds: ["200,200,190", "255,244,214"],
    peaks: { base: ["#c4cdc8", "#cfd2c2", "#e4dab8"], snow: ["#ffffff", "#cdd4d2"], reach: 0, tall: 0.3, shape: "none" },
    ridges: [["#c9cdb4", "#d6d2b0"], ["#a9b896", "#c4c6a0"], ["#86a07a", "#b4bc92"]], ridgeTall: 0.7, ridgeShape: "trees", lights: 0,
    haze: [232, 224, 196], clear: 0.12, ground: "#d9d0a4", verge: ["#7fa24c", "#759746"],
    tread: ["#c8c04a", "#8fae58"], riser: ["#8a9a4a", "#7c9650"], crest: "#7f9a62", bank: ["#a8b04c", "#c9bf48", "#d2c548", "#c4ba4c"],
    low: ["#d6c848", "#c9bd46"], tar: ["#646470", "#595965"], dirt: ["#b89a6c", "#ab8e62"], gravel: DUSK.gravel, foot: "122,140,72", air: "236,222,182", stream: ["#a9b8a4", "#b6c4ae"], drift: 1,
  },
  sindhuli: { // rain-washed green hills, clouds in the valleys
    sky: ["#2a3f78", "#5570a8", "#a08fb8", "#eba694", "#ffc896", "#ffe4be"], stars: 0, clouds: ["130,120,160", "255,226,210"],
    peaks: { base: ["#c2c4e0", "#98a0c8", "#e0b8b0"], snow: ["#fff6f0", "#a8accf"], reach: 0.9, tall: 0.7, shape: "range" },
    ridges: [["#7d8fae", "#8a9cb0"], ["#4f7f7c", "#6f988c"], ["#3a7052", "#4f8260"]], ridgeTall: 1.45, ridgeShape: "soft", lights: 70,
    haze: [220, 178, 170], clear: 0.9, ground: "#8fa08c", verge: ["#62a04c", "#589444"],
    tread: ["#6cb04c", "#a8c060"], riser: ["#4c7a3c", "#7a7a4c"], crest: "#5f8a58", bank: ["#7cae50", "#8a9a50", "#96804f", "#7c6a4c"],
    low: ["#6d9c62", "#63925b"], wall: { x: 90, h: 40, colors: ["#5a8f5c", "#508554"] },
    tar: ["#5a5668", "#4e4b5c"], dirt: ["#b48a62", "#a67e58"], gravel: DUSK.gravel, foot: "82,124,66", air: "210,166,160", stream: ["#5c93a8", "#69a1b5"],
  },
};
