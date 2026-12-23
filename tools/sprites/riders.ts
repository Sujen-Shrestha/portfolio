import * as THREE from "three";
import { Kit, type V3 } from "./kit";

const TREAD = new THREE.BoxGeometry(1, 1, 1);

type Look = {
  bike: string; trim: string; type: "sport" | "classic" | "dirt" | "scooter"; top: string; sleeve?: string; legs: string; skin: string;
  size?: number; bulk?: number; head: (k: Kit) => void; extra?: (k: Kit) => void; back?: (k: Kit) => void;
};
const SKIN = "#d29562", HAIR = "#1c1420";
const R = 0.27; // oversized head

const LOOKS: Record<string, Look> = {
  player: {
    bike: "#d8232f", trim: "#ffb52e", type: "sport", top: "#2456c9", legs: "#2b2f4a", skin: SKIN,
    head: (k) => { k.ball("#e02435", R * 1.08, [0, 0, 0]); k.box("#ffffff", [0.1, 0.1, 0.58], [0, 0.24, 0], [0, 0, 0], 0.03); k.box("#201830", [0.5, 0.1, 0.1], [0, -0.17, 0.2]); },
    back: (k) => { k.cone("#ffb52e", 0.13, 0.05, [0, 0.12, 0.2], [Math.PI / 2, 0, 0]); k.box("#ffb52e", [0.44, 0.05, 0.06], [0, -0.1, 0.17]); },
  },
  police: {
    bike: "#f2f4fa", trim: "#1f55d6", type: "classic", top: "#d6ec3c", sleeve: "#8fb4e8", legs: "#1b2550", skin: SKIN,
    head: (k) => { k.ball("#ffffff", R * 1.08, [0, 0, 0]); k.box("#1f55d6", [0.56, 0.09, 0.5], [0, 0.02, 0.05], [0, 0, 0], 0.04); },
    back: (k) => { k.box("#f4f6ff", [0.46, 0.06, 0.05], [0, 0.05, 0.19]); k.box("#f4f6ff", [0.46, 0.06, 0.05], [0, -0.1, 0.19]); },
    extra: (k) => { k.box("#1f55d6", [0.3, 0.28, 0.22], [-0.33, 0.72, 0.5]); k.box("#1f55d6", [0.3, 0.28, 0.22], [0.33, 0.72, 0.5]); k.limb("#cfd6e6", [0, 0.8, 0.6], [0, 1.25, 0.66], 0.02); k.ball("#ff2338", 0.09, [-0.07, 1.3, 0.66]); k.ball("#2f7bff", 0.09, [0.08, 1.3, 0.66]); },
  },
  chiya: {
    bike: "#1fb5a6", trim: "#fff1cf", type: "scooter", top: "#f0529c", legs: "#7a2fb0", skin: "#e2a878", size: 0.9,
    head: (k) => { k.ball(HAIR, R, [0, 0.03, 0.03]); for (const s of [-1, 1]) { k.ball(HAIR, 0.11, [s * 0.27, -0.12, 0.08]); k.ball("#ffb52e", 0.05, [s * 0.31, -0.22, 0.08]); k.ball(HAIR, 0.1, [s * 0.33, -0.32, 0.08]); k.ball(HAIR, 0.07, [s * 0.35, -0.44, 0.08]); } },
    extra: (k) => { k.cyl("#d9dde8", 0.2, 0.25, 0.32, [0, 1.0, 0.66]); k.cyl("#aab2c6", 0.12, 0.18, 0.07, [0, 1.19, 0.66]); k.ball("#d8232f", 0.05, [0, 1.25, 0.66]); k.limb("#d9dde8", [0.2, 0.98, 0.66], [0.38, 1.12, 0.66], 0.04); },
  },
  thule: {
    bike: "#2a2338", trim: "#c9ccd8", type: "classic", top: "#ffc21f", sleeve: SKIN, legs: "#3a5a34", skin: SKIN, bulk: 1.55,
    head: (k) => { k.ball(SKIN, R * 0.98, [0, 0, 0]); k.torus("#d8232f", R * 0.93, 0.05, [0, 0.05, 0], [Math.PI / 2 - 0.1, 0, 0]); k.limb("#d8232f", [0.03, 0.02, 0.28], [0.17, -0.18, 0.33], 0.035); k.limb("#d8232f", [0.0, 0.02, 0.28], [0.03, -0.22, 0.34], 0.035); for (const s of [-1, 1]) k.ball(SKIN, 0.07, [s * 0.27, -0.03, 0]); },
  },
  baje: {
    bike: "#58703a", trim: "#d9c07a", type: "classic", top: "#4a4658", sleeve: "#f1ead8", legs: "#e6dcc4", skin: "#c98a5a", bulk: 0.85,
    head: (k) => {
      k.ball("#f3f0ee", R * 0.95, [0, -0.03, 0]);
      for (const s of [-1, 1]) k.ball("#c98a5a", 0.08, [s * 0.26, -0.05, 0]);
      const c = k.group([0, 0.15, 0], [0, 0, -0.14]);
      c.cyl("#e8475c", 0.23, 0.275, 0.22, [0, 0.02, 0]);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; c.box(i % 2 ? "#ffd34d" : "#27409c", [0.05, 0.05, 0.03], [Math.cos(a) * 0.265, -0.03, Math.sin(a) * 0.265], [0, Math.PI / 2 - a, 0.78], 0.01); c.box(i % 2 ? "#ffffff" : "#1d8f63", [0.045, 0.045, 0.03], [Math.cos(a) * 0.25, 0.06, Math.sin(a) * 0.25], [0, Math.PI / 2 - a, 0.78], 0.01); }
    },
  },
  momo: {
    bike: "#e2333a", trim: "#fff1cf", type: "scooter", top: "#8a3fd1", legs: "#40306b", skin: "#e2a878", bulk: 1.15,
    head: (k) => { k.ball(HAIR, R, [0, 0, 0.02]); const m = k.group([0, 0.33, 0]); m.ball("#fff3df", 0.21, [0, 0, 0], [1, 0.72, 1]); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; m.limb("#f0dcbc", [Math.cos(a) * 0.18, 0.02, Math.sin(a) * 0.18], [Math.cos(a) * 0.04, 0.17, Math.sin(a) * 0.04], 0.025); } },
    back: (k) => { k.box("#ffffff", [0.5, 0.06, 0.05], [0, -0.12, 0.18]); k.ball("#ffffff", 0.08, [-0.08, -0.12, 0.23], [1.4, 0.8, 0.6]); k.ball("#ffffff", 0.08, [0.08, -0.12, 0.23], [1.4, 0.8, 0.6]); },
    extra: (k) => { for (let i = 0; i < 3; i++) { k.cyl("#d9a860", 0.27, 0.27, 0.13, [0, 0.93 + i * 0.15, 0.68]); k.cyl("#9a6a34", 0.285, 0.285, 0.03, [0, 1.0 + i * 0.15, 0.68]); } },
  },
  yeti: {
    bike: "#2f7de0", trim: "#ffffff", type: "dirt", top: "#e9f1ff", sleeve: "#e9f1ff", legs: "#d6e4fb", skin: "#8fa6c9", bulk: 1.5,
    head: (k) => { k.ball("#f4f8ff", R * 1.12, [0, 0, 0]); for (let i = 0; i < 7; i++) k.cone("#ffffff", 0.08, 0.2, [Math.cos((i / 6) * Math.PI) * 0.28, Math.sin((i / 6) * Math.PI) * 0.26, 0.04], [0, 0, (i / 6) * Math.PI - Math.PI / 2]); k.torus("#ffb52e", 0.27, 0.04, [0, -0.2, 0], [Math.PI / 2, 0, 0]); },
    back: (k) => { for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) k.cone(y % 2 ? "#ffffff" : "#dce8fb", 0.09, 0.2, [x * 0.13 + (y % 2) * 0.05, 0.17 - y * 0.15, 0.2], [Math.PI - 0.5, 0, 0]); },
  },
  hero: {
    bike: "#7b2cc4", trim: "#ffd34d", type: "sport", top: "#f2a51c", legs: "#f3f0ff", skin: "#e2a878",
    head: (k) => { k.ball(HAIR, R * 0.98, [0, 0, 0]); k.ball(HAIR, 0.25, [0, 0.25, -0.08], [1.15, 0.85, 1.1]); k.ball("#3b2d55", 0.08, [0.1, 0.38, 0.08], [1.8, 0.5, 0.6]); k.ball(HAIR, 0.14, [0, -0.2, 0.16], [1.3, 1, 0.8]); },
    back: (k) => { k.limb("#ffffff", [-0.05, 0.26, 0.14], [0.26, 0.2, 0.5], 0.06); k.limb("#ffffff", [0.0, 0.24, 0.16], [0.36, 0.06, 0.55], 0.05); },
  },
  dai: {
    bike: "#f26a1b", trim: "#2a2338", type: "sport", top: "#2c2440", legs: "#33406e", skin: SKIN, bulk: 1.12,
    head: (k) => { k.ball(HAIR, R, [0, 0, 0.02]); k.box(HAIR, [0.44, 0.34, 0.16], [0, -0.22, 0.14], [0, 0, 0], 0.08); k.torus("#d8232f", R * 0.98, 0.055, [0, 0.07, 0], [Math.PI / 2 - 0.15, 0, 0]); for (const s of [-1, 1]) { k.limb(HAIR, [s * 0.2, -0.12, -0.2], [s * 0.4, -0.08, -0.16], 0.045); k.limb(HAIR, [s * 0.4, -0.08, -0.16], [s * 0.46, 0.05, -0.16], 0.03); } },
    back: (k) => { k.cone("#f2451b", 0.15, 0.3, [0, 0, 0.2], [0.05, 0, 0]); k.cone("#ffc21f", 0.09, 0.18, [0, -0.05, 0.27], [0.05, 0, 0]); },
  },
};
export const LOOK_NAMES = Object.keys(LOOKS);

const STEEL = "#cfd6e6", DARK = "#2a2338", RUBBER = "#1d1729";

function wheel(k: Kit, z: number, r: number, fat: number, spokes: boolean) {
  k.torus(RUBBER, r - fat, fat, [0, r, z], [0, Math.PI / 2, 0]);
  // Tread blocks make the tyre read as a tyre from behind.
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; for (const s of [-1, 1]) k.add(TREAD, "#3b3350", [s * fat * 0.45, r + Math.sin(a) * (r - 0.005), z + Math.cos(a) * (r - 0.005)], [-a, 0, 0], [fat * 0.55, 0.05, 0.02], 0); }
  k.torus(STEEL, r - fat * 2, 0.022, [0, r, z], [0, Math.PI / 2, 0]);
  if (spokes) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI; k.limb(STEEL, [0, r + Math.sin(a) * (r - fat * 2), z + Math.cos(a) * (r - fat * 2)], [0, r - Math.sin(a) * (r - fat * 2), z - Math.cos(a) * (r - fat * 2)], 0.008); }
  else for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.limb("#8d95ac", [0, r, z], [0, r + Math.sin(a) * (r - fat * 2), z + Math.cos(a) * (r - fat * 2)], 0.025); }
  k.cyl(STEEL, 0.07, 0.07, 0.17, [0, r, z], [0, 0, Math.PI / 2]);
  k.cyl("#9aa2b8", 0.13, 0.13, 0.02, [-0.09, r, z], [0, 0, Math.PI / 2]); // brake disc
}

function bike(k: Kit, l: Look) {
  const t = l.type, scooter = t === "scooter", dirt = t === "dirt", classic = t === "classic", sport = t === "sport";
  const r = scooter ? 0.26 : dirt ? 0.38 : 0.35, seat = dirt ? 0.94 : 0.84;
  wheel(k, 0.6, r, sport ? 0.115 : scooter ? 0.09 : 0.1, classic || dirt);
  wheel(k, -0.68, r, 0.08, classic || dirt);

  // Front end: forks, mudguard, headlamp and a glow on the road side.
  for (const x of [-1, 1]) k.limb(STEEL, [x * 0.12, r, -0.68], [x * 0.13, 1.0, -0.46], 0.032);
  k.torus(scooter || classic ? l.bike : DARK, r + 0.03, 0.045, [0, r + (dirt ? 0.12 : 0.02), -0.68], [0, Math.PI / 2, 0]);
  k.ball(classic ? STEEL : l.bike, 0.15, [0, 0.98, -0.6], [1.1, 1, 0.8]);
  k.ball("#fff3b8", 0.1, [0, 0.98, -0.7]);

  // Swingarm, chain guard and twin shocks behind the wheel.
  for (const x of [-1, 1]) {
    k.limb(dirt || sport ? "#8d95ac" : DARK, [x * 0.15, r, 0.6], [x * 0.14, 0.42, 0.05], 0.032);
    if (!scooter) { k.limb(STEEL, [x * 0.19, r + 0.06, 0.56], [x * 0.18, seat - 0.06, 0.4], 0.018); for (let i = 0; i < 4; i++) k.torus(sport ? "#ff4a3a" : "#e9edf6", 0.042, 0.013, [x * 0.187, r + 0.16 + i * 0.07, 0.53 - i * 0.028], [Math.PI / 2 - 0.35, 0, 0]); }
  }

  if (scooter) {
    k.box(l.bike, [0.44, 0.4, 0.74], [0, 0.62, 0.36], [0, 0, 0], 0.17);
    for (const x of [-1, 1]) { k.ball(l.bike, 0.2, [x * 0.17, 0.5, 0.42], [0.6, 0.85, 1.5]); k.limb(l.trim, [x * 0.25, 0.62, 0.16], [x * 0.24, 0.6, 0.66], 0.02); }
    k.box(l.bike, [0.52, 0.72, 0.1], [0, 0.72, -0.46], [-0.2, 0, 0], 0.06);
    k.box(l.trim, [0.46, 0.06, 0.6], [0, 0.33, -0.1]);
    k.limb(STEEL, [-0.2, 0.92, 0.74], [0.2, 0.92, 0.74], 0.022); // grab rail
  } else {
    // Engine with cooling fins, frame tubes and pipes.
    k.box("#4b4660", [0.34, 0.26, 0.36], [0, 0.42, -0.1], [0, 0, 0], 0.07);
    for (let i = 0; i < 4; i++) k.box("#9aa2b8", [0.32, 0.022, 0.26], [0, 0.56 + i * 0.045, -0.12], [0.1, 0, 0], 0.01);
    for (const x of [-1, 1]) { k.ball("#8d95ac", 0.1, [x * 0.18, 0.4, -0.08], [0.45, 1, 1]); k.limb(DARK, [x * 0.12, 0.8, -0.4], [x * 0.14, 0.3, -0.25], 0.025); }
    // Tank with a contrast stripe and filler cap.
    k.ball(l.bike, 0.25, [0, 0.9, -0.2], [classic ? 0.98 : 0.92, 0.78, 1.35]);
    k.box(l.trim, [0.07, 0.03, 0.46], [0, 1.09, -0.2], [0, 0, 0], 0.015);
    k.cyl(STEEL, 0.05, 0.05, 0.03, [0, 1.11, -0.28]);
    if (sport) {
      // Sharp tail, twin undertail pipes, side fairings.
      k.box(l.bike, [0.27, 0.13, 0.5], [0, 0.88, 0.58], [0.34, 0, 0], 0.05);
      k.box(l.trim, [0.09, 0.02, 0.4], [0, 0.965, 0.58], [0.34, 0, 0], 0.01);
      for (const x of [-1, 1]) { k.box(l.bike, [0.05, 0.34, 0.5], [x * 0.21, 0.62, -0.32], [0, x * 0.12, 0], 0.03); k.box(l.trim, [0.055, 0.06, 0.42], [x * 0.215, 0.7, -0.3], [0.3, x * 0.12, 0], 0.02); }
      k.limb("#7d8499", [0.24, 0.38, 0.05], [0.29, 0.56, 0.6], 0.06); k.cyl(STEEL, 0.085, 0.075, 0.3, [0.3, 0.6, 0.68], [Math.PI / 2 - 0.32, 0, 0]); k.cyl("#15101f", 0.05, 0.05, 0.02, [0.3, 0.655, 0.84], [Math.PI / 2 - 0.32, 0, 0]);
      k.box("#8fd0ff", [0.32, 0.26, 0.03], [0, 1.2, -0.62], [-0.5, 0, 0], 0.02);
    } else if (dirt) {
      k.box(l.bike, [0.24, 0.05, 0.62], [0, 1.0, 0.66], [0.2, 0, 0], 0.025);
      for (const x of [-1, 1]) k.box(l.trim, [0.04, 0.26, 0.34], [x * 0.19, 0.82, 0.34], [0, 0, x * 0.1], 0.03);
      k.limb("#7d8499", [0.2, 0.45, 0], [0.25, 0.86, 0.62], 0.055); k.cyl(STEEL, 0.07, 0.07, 0.26, [0.25, 0.87, 0.68], [Math.PI / 2 - 0.4, 0, 0]);
    } else {
      // Deep painted mudguard and long chrome pea-shooters.
      for (let i = 0; i < 7; i++) { const a = 0.15 + i * 0.3; k.box(l.bike, [0.25, 0.05, 0.16], [0, r + Math.sin(a) * (r + 0.05), 0.6 + Math.cos(a) * (r + 0.05)], [Math.PI / 2 - a, 0, 0], 0.02); }
      for (const x of [-1, 1]) { k.limb(STEEL, [x * 0.22, 0.3, -0.05], [x * 0.27, 0.33, 0.85], 0.06); k.cyl("#15101f", 0.04, 0.04, 0.02, [x * 0.272, 0.332, 0.92], [Math.PI / 2, 0, 0]); k.box(l.bike, [0.06, 0.2, 0.26], [x * 0.18, 0.66, 0.2], [0, 0, 0], 0.05); k.ball(l.trim, 0.035, [x * 0.215, 0.67, 0.24]); }
    }
  }

  // Seat with piping, tail lamp, indicators and a Nepali red plate.
  k.box(DARK, [0.3, 0.1, 0.66], [0, seat, 0.26], [dirt ? 0.02 : 0.05, 0, 0], 0.05);
  k.box(l.trim, [0.31, 0.022, 0.6], [0, seat - 0.045, 0.26], [0.05, 0, 0], 0.01);
  const tz = sport ? 0.84 : scooter ? 0.76 : 0.9, ty = sport ? 0.86 : scooter ? 0.74 : dirt ? 0.92 : 0.8;
  k.box("#ff2a2a", [0.2, 0.085, 0.06], [0, ty, tz]); k.box("#ffb0a0", [0.1, 0.035, 0.02], [0, ty, tz + 0.035], [0, 0, 0], 0.01);
  for (const x of [-1, 1]) { k.limb(DARK, [x * 0.08, ty - 0.05, tz - 0.03], [x * 0.2, ty - 0.05, tz - 0.02], 0.013); k.ball("#ffa726", 0.042, [x * 0.23, ty - 0.05, tz - 0.01]); }
  k.box("#c81f2b", [0.26, 0.17, 0.025], [0, ty - 0.2, tz + 0.02], [0.12, 0, 0], 0.02);
  for (const y of [0.035, -0.035]) k.box("#ffffff", [0.17, 0.026, 0.01], [0, ty - 0.2 + y, tz + 0.045], [0.12, 0, 0], 0.005);

  // Bars, rubber grips, levers and mirrors.
  const w = dirt ? 0.5 : 0.45;
  k.limb("#8d95ac", [-w, 1.08, -0.5], [w, 1.08, -0.5], 0.026);
  for (const x of [-1, 1]) {
    k.limb(RUBBER, [x * (w - 0.15), 1.08, -0.5], [x * w, 1.08, -0.5], 0.042);
    k.limb(STEEL, [x * (w - 0.14), 1.1, -0.57], [x * w, 1.08, -0.6], 0.012);
    if (!dirt) { k.limb(DARK, [x * 0.32, 1.08, -0.5], [x * 0.47, 1.33, -0.5], 0.014); k.ball(DARK, 0.1, [x * 0.5, 1.37, -0.5], [1.1, 0.72, 0.35]); k.ball("#8fd0ff", 0.08, [x * 0.5, 1.37, -0.465], [1.1, 0.7, 0.2]); }
  }
  if (classic && l === LOOKS.police) k.box("#bfe3ff", [0.5, 0.36, 0.02], [0, 1.28, -0.62], [-0.3, 0, 0], 0.02);
  l.extra?.(k);
}

type Pose = { armL?: V3; armR?: V3; footR?: V3; footL?: V3; tilt?: number; twist?: number; head?: number; weapon?: string; wDir?: V3 };

function person(k: Kit, l: Look, p: Pose) {
  const b = l.bulk ?? 1;
  const body = k.group([0, 0.9, 0.22], [-0.2, p.twist ?? 0, p.tilt ?? 0]);
  body.ball(l.legs, 0.2, [0, 0.02, 0], [1.15 * b, 0.8, 1]);
  body.box(l.top, [0.44 * b, 0.56, 0.34], [0, 0.32, 0], [0, 0, 0], 0.15);
  if (l.back) l.back(body.group([0, 0.34, 0], [0, 0, 0], Math.min(1.25, b)));
  const head = body.group([0, 0.84, -0.04], [0.12, 0, p.head ?? 0]);
  head.limb(l.skin, [0, -0.3, 0], [0, -0.15, 0], 0.09);
  l.head(head);

  // Limbs are placed in bike space so hands really meet the bars.
  body.g.updateMatrix();
  const at = (v: V3): V3 => { const w = body.g.localToWorld(body.g.position.clone().set(...v)); k.g.worldToLocal(w); return [w.x, w.y, w.z]; };
  k.g.updateWorldMatrix(true, true);
  const arm = (side: number, hand: V3) => {
    const sh = at([side * 0.25 * b, 0.5, 0]);
    const straight = Math.hypot(hand[0] - sh[0], hand[1] - sh[1], hand[2] - sh[2]);
    const out = Math.max(0.02, 0.24 - straight * 0.16);
    const el: V3 = [(sh[0] + hand[0]) / 2 + side * out, (sh[1] + hand[1]) / 2 - out * 0.7, (sh[2] + hand[2]) / 2];
    const w = 0.075 * Math.min(1.3, b);
    k.limb(l.sleeve ?? l.top, sh, el, w * 1.1);
    k.limb(l.sleeve ?? l.top, el, hand, w);
    k.ball(l.skin, 0.1, hand);
  };
  arm(-1, p.armL ?? [-0.4, 1.1, -0.46]);
  const hr = p.armR ?? [0.4, 1.1, -0.46];
  arm(1, hr);
  const leg = (side: number, foot: V3) => {
    const hip: V3 = [side * 0.13 * b, 0.88, 0.2];
    const kn: V3 = [(hip[0] + foot[0]) / 2 + side * 0.16, (hip[1] + foot[1]) / 2 + 0.12, (hip[2] + foot[2]) / 2 - 0.2];
    k.limb(l.legs, hip, kn, 0.1 * Math.min(1.25, b));
    k.limb(l.legs, kn, foot, 0.08);
    k.box("#241c33", [0.14, 0.12, 0.28], [foot[0], foot[1] - 0.04, foot[2] - 0.03], [0, -side * 0.15, 0], 0.05);
  };
  leg(-1, p.footL ?? [-0.27, 0.4, 0.12]);
  leg(1, p.footR ?? [0.27, 0.4, 0.12]);

  if (p.weapon) {
    const d = p.wDir!;
    const tip = (t: number): V3 => [hr[0] + d[0] * t, hr[1] + d[1] * t, hr[2] + d[2] * t];
    if (p.weapon === "lathi") { k.limb("#d9a14a", tip(-0.18), tip(0.95), 0.038); k.limb("#7a4a1c", tip(-0.18), tip(0.08), 0.045); }
    if (p.weapon === "chain") for (let i = 0; i < 9; i++) { const q = tip(0.08 + i * 0.1); k.torus("#c4ccdf", 0.055, 0.02, [q[0], q[1] - Math.sin((i / 8) * Math.PI) * 0.1, q[2]], [0, i % 2 ? 1.2 : 0, Math.atan2(d[1], d[0])]); }
    if (p.weapon === "umbrella") { k.limb("#3a2a20", tip(-0.2), tip(0.15), 0.025); k.limb("#25204a", tip(0.15), tip(0.7), 0.075); k.limb("#c4ccdf", tip(0.7), tip(0.88), 0.018); k.torus("#7a4a1c", 0.06, 0.02, tip(-0.24)); }
  }
}

/** Every pose for one rider: name -> builder. */
export function riderPoses(look: string): Record<string, (k: Kit) => void> {
  const l = LOOKS[look];
  const ride = (angle: number, pose: Pose = {}) => (k: Kit) => {
    const g = k.group([0, 0, 0], [0, 0, angle], 1);
    bike(g, l);
    person(l.size ? g.group([0, 0.09, 0], [0, 0, 0], l.size) : g, l, pose);
  };
  const alone = (p: V3, r: V3, pose: Pose) => (k: Kit) => person(k.group(p, r, l.size ?? 1), l, pose);
  const bikeAt = (p: V3, r: V3) => (k: Kit) => bike(k.group(p, r), l);
  const flail: Pose = { armL: [-0.75, 1.75, 0.1], armR: [0.75, 1.6, 0.2], footL: [-0.5, 0.35, 0.3], footR: [0.45, 0.25, -0.1] };
  const poses: Record<string, (k: Kit) => void> = {
    "stagger": ride(0.24, { armR: [0.62, 1.75, 0.1], tilt: 0.32, head: 0.35 }),
    "punch-0": ride(0.1, { armR: [0.34, 1.62, 0.62], twist: -0.75, tilt: 0.14, head: -0.15 }),
    "punch-1": ride(-0.02, { armR: [0.82, 1.68, 0.28], twist: 0.05, tilt: -0.14, head: -0.12 }),
    "punch-2": ride(-0.12, { armR: [1.34, 1.62, 0.0], twist: 0.55, tilt: -0.36, head: -0.2 }),
    "kick-0": ride(0.1, { footR: [0.4, 1.02, 0.0], tilt: 0.2 }),
    "kick-1": ride(0.16, { footR: [0.85, 1.05, 0.1], tilt: 0.36, head: -0.25 }),
    "kick-2": ride(0.2, { footR: [1.42, 1.08, 0.1], tilt: 0.52, head: -0.4 }),
    "tumble-0": alone([-0.6, 0.45, 0], [0, 0, -1.0], flail),
    "tumble-1": alone([0.2, 1.7, 0], [0.2, 0.3, -2.7], flail),
    "tumble-2": alone([0.8, 0.5, 0], [0.2, 0.2, 1.5], flail),
    "tumble-3": alone([0.8, 0.02, 0.1], [-0.2, 0.1, 1.25], { armL: [-0.65, 1.3, 0.3], armR: [0.7, 1.3, 0.3], footL: [-0.35, 0.05, 0.2], footR: [0.35, 0.05, 0.2] }),
    "run-0": alone([0, 0.0, 0], [-0.12, 0.2, 0.05], { armL: [-0.42, 1.42, -0.35], armR: [0.4, 1.12, 0.62], footL: [-0.13, 0.1, 0.75], footR: [0.15, 0.42, -0.3], twist: 0.25 }),
    "run-1": alone([0, 0.1, 0], [-0.12, 0.05, 0], { armL: [-0.45, 1.2, 0.0], armR: [0.45, 1.2, 0.2], footL: [-0.14, 0.5, 0.75], footR: [0.14, 0.05, 0.15] }),
    "run-2": alone([0, 0.0, 0], [-0.12, -0.2, -0.05], { armL: [-0.4, 1.12, 0.62], armR: [0.42, 1.42, -0.35], footL: [-0.15, 0.42, -0.3], footR: [0.13, 0.1, 0.75], twist: -0.25 }),
    "run-3": alone([0, 0.1, 0], [-0.12, -0.05, 0], { armL: [-0.45, 1.2, 0.2], armR: [0.45, 1.2, 0.0], footL: [-0.14, 0.05, 0.15], footR: [0.14, 0.5, 0.75] }),
    "front": (k) => { const g = k.group([0, 0, 0], [0, Math.PI, 0], 1); ride(0)(g); g.ball("#fff6d0", 0.13, [0, 0.95, -0.66]); }, // in the mirrors
    "caught": alone([0, 0, 0], [0, 0, 0], { armL: [-0.5, 2.05, 0.1], armR: [0.5, 2.05, 0.1], footL: [-0.17, 0.06, 0.2], footR: [0.17, 0.06, 0.2], head: 0.12 }),
    "start-0": (k) => { bike(k.group([0, 0, 0], [0, 0, 0.1]), l); person(k.group([-0.12, 0.2, 0], [0, 0, 0.05], l.size ?? 1), l, { footL: [-0.42, -0.1, 0.2], footR: [0.36, 0.62, 0.1], tilt: 0.05 }); },
    "start-1": (k) => { bike(k.group([0, 0, 0], [0, 0, 0.03]), l); person(k.group([0.04, 0.0, 0], [0, 0, -0.08], l.size ?? 1), l, { footL: [-0.42, 0.1, 0.2], footR: [0.38, 0.14, 0.2], tilt: -0.12, head: 0.1 }); },
    "cheer-0": ride(0.03, { armR: [0.5, 2.3, 0.1], tilt: 0.05, head: -0.15 }),
    "cheer-1": ride(-0.03, { armR: [0.62, 2.12, 0.15], armL: [-0.55, 2.25, 0.1], tilt: -0.05, head: 0.12 }),
    "bike-0": bikeAt([0.45, 0.2, 0.1], [0, 0.55, 1.4]), // lying on its side
    "bike-1": bikeAt([0, 0.5, 0], [0.9, 0.5, 0.5]),
    "bike-2": bikeAt([0.4, 1.3, 0], [0.4, 0.9, 2.4]),
    "bike-3": bikeAt([-0.5, 0.9, 0], [-0.5, 1.1, -1.2]),
  };
  for (const n of [-2, -1, 0, 1, 2]) poses[`lean${n}`] = ride(-n * 0.24, { tilt: -n * 0.07, head: n * 0.12 });
  for (const w of ["lathi", "chain", "umbrella"]) {
    poses[`${w}-0`] = ride(0.12, { armR: [0.3, 2.12, 0.5], weapon: w, wDir: [-0.75, 0.6, 0.25], twist: -0.6, tilt: 0.16 });
    poses[`${w}-1`] = ride(0, { armR: [0.78, 2.05, 0.15], weapon: w, wDir: [0.5, 0.86, 0.05], twist: 0, tilt: -0.1 });
    poses[`${w}-2`] = ride(-0.14, { armR: [1.12, 1.45, 0], weapon: w, wDir: [0.9, -0.42, 0.1], twist: 0.5, tilt: -0.36, head: -0.2 });
  }
  return poses;
}
