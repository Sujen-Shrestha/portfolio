import { Kit, type V3 } from "./kit";

type Look = {
  bike: string; trim: string; scooter?: boolean; top: string; sleeve?: string; legs: string; skin: string;
  size?: number; bulk?: number; head: (k: Kit) => void; extra?: (k: Kit) => void; back?: (k: Kit) => void;
};
const SKIN = "#d29562", HAIR = "#1c1420";
const R = 0.27; // oversized head

const LOOKS: Record<string, Look> = {
  player: {
    bike: "#d8232f", trim: "#ffb52e", top: "#2456c9", legs: "#2b2f4a", skin: SKIN,
    head: (k) => { k.ball("#e02435", R * 1.08, [0, 0, 0]); k.box("#ffffff", [0.1, 0.1, 0.58], [0, 0.24, 0], [0, 0, 0], 0.03); k.box("#201830", [0.5, 0.1, 0.1], [0, -0.17, 0.2]); },
    back: (k) => { k.cone("#ffb52e", 0.13, 0.05, [0, 0.12, 0.2], [Math.PI / 2, 0, 0]); k.box("#ffb52e", [0.44, 0.05, 0.06], [0, -0.1, 0.17]); },
  },
  police: {
    bike: "#f2f4fa", trim: "#1f55d6", top: "#d6ec3c", sleeve: "#8fb4e8", legs: "#1b2550", skin: SKIN,
    head: (k) => { k.ball("#ffffff", R * 1.08, [0, 0, 0]); k.box("#1f55d6", [0.56, 0.09, 0.5], [0, 0.02, 0.05], [0, 0, 0], 0.04); },
    back: (k) => { k.box("#f4f6ff", [0.46, 0.06, 0.05], [0, 0.05, 0.19]); k.box("#f4f6ff", [0.46, 0.06, 0.05], [0, -0.1, 0.19]); },
    extra: (k) => { k.box("#1f55d6", [0.3, 0.28, 0.22], [-0.33, 0.72, 0.5]); k.box("#1f55d6", [0.3, 0.28, 0.22], [0.33, 0.72, 0.5]); k.limb("#cfd6e6", [0, 0.8, 0.6], [0, 1.25, 0.66], 0.02); k.ball("#ff2338", 0.09, [-0.07, 1.3, 0.66]); k.ball("#2f7bff", 0.09, [0.08, 1.3, 0.66]); },
  },
  chiya: {
    bike: "#1fb5a6", trim: "#fff1cf", scooter: true, top: "#f0529c", legs: "#7a2fb0", skin: "#e2a878", size: 0.9,
    head: (k) => { k.ball(HAIR, R, [0, 0.03, 0.03]); for (const s of [-1, 1]) { k.ball(HAIR, 0.11, [s * 0.27, -0.12, 0.08]); k.ball("#ffb52e", 0.05, [s * 0.31, -0.22, 0.08]); k.ball(HAIR, 0.1, [s * 0.33, -0.32, 0.08]); k.ball(HAIR, 0.07, [s * 0.35, -0.44, 0.08]); } },
    extra: (k) => { k.cyl("#d9dde8", 0.2, 0.25, 0.32, [0, 1.0, 0.66]); k.cyl("#aab2c6", 0.12, 0.18, 0.07, [0, 1.19, 0.66]); k.ball("#d8232f", 0.05, [0, 1.25, 0.66]); k.limb("#d9dde8", [0.2, 0.98, 0.66], [0.38, 1.12, 0.66], 0.04); },
  },
  thule: {
    bike: "#2a2338", trim: "#c9ccd8", top: "#ffc21f", sleeve: SKIN, legs: "#3a5a34", skin: SKIN, bulk: 1.55,
    head: (k) => { k.ball(SKIN, R * 0.98, [0, 0, 0]); k.torus("#d8232f", R * 0.93, 0.05, [0, 0.05, 0], [Math.PI / 2 - 0.1, 0, 0]); k.limb("#d8232f", [0.03, 0.02, 0.28], [0.17, -0.18, 0.33], 0.035); k.limb("#d8232f", [0.0, 0.02, 0.28], [0.03, -0.22, 0.34], 0.035); for (const s of [-1, 1]) k.ball(SKIN, 0.07, [s * 0.27, -0.03, 0]); },
  },
  baje: {
    bike: "#58703a", trim: "#d9c07a", top: "#4a4658", sleeve: "#f1ead8", legs: "#e6dcc4", skin: "#c98a5a", bulk: 0.85,
    head: (k) => {
      k.ball("#f3f0ee", R * 0.95, [0, -0.03, 0]);
      for (const s of [-1, 1]) k.ball("#c98a5a", 0.08, [s * 0.26, -0.05, 0]);
      const c = k.group([0, 0.15, 0], [0, 0, -0.14]);
      c.cyl("#e8475c", 0.23, 0.275, 0.22, [0, 0.02, 0]);
      for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; c.box(i % 2 ? "#ffd34d" : "#27409c", [0.05, 0.05, 0.03], [Math.cos(a) * 0.265, -0.03, Math.sin(a) * 0.265], [0, Math.PI / 2 - a, 0.78], 0.01); c.box(i % 2 ? "#ffffff" : "#1d8f63", [0.045, 0.045, 0.03], [Math.cos(a) * 0.25, 0.06, Math.sin(a) * 0.25], [0, Math.PI / 2 - a, 0.78], 0.01); }
    },
  },
  momo: {
    bike: "#e2333a", trim: "#fff1cf", scooter: true, top: "#8a3fd1", legs: "#40306b", skin: "#e2a878", bulk: 1.15,
    head: (k) => { k.ball(HAIR, R, [0, 0, 0.02]); const m = k.group([0, 0.33, 0]); m.ball("#fff3df", 0.21, [0, 0, 0], [1, 0.72, 1]); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; m.limb("#f0dcbc", [Math.cos(a) * 0.18, 0.02, Math.sin(a) * 0.18], [Math.cos(a) * 0.04, 0.17, Math.sin(a) * 0.04], 0.025); } },
    back: (k) => { k.box("#ffffff", [0.5, 0.06, 0.05], [0, -0.12, 0.18]); k.ball("#ffffff", 0.08, [-0.08, -0.12, 0.23], [1.4, 0.8, 0.6]); k.ball("#ffffff", 0.08, [0.08, -0.12, 0.23], [1.4, 0.8, 0.6]); },
    extra: (k) => { for (let i = 0; i < 3; i++) { k.cyl("#d9a860", 0.27, 0.27, 0.13, [0, 0.93 + i * 0.15, 0.68]); k.cyl("#9a6a34", 0.285, 0.285, 0.03, [0, 1.0 + i * 0.15, 0.68]); } },
  },
  yeti: {
    bike: "#2f7de0", trim: "#ffffff", top: "#e9f1ff", sleeve: "#e9f1ff", legs: "#d6e4fb", skin: "#8fa6c9", bulk: 1.5,
    head: (k) => { k.ball("#f4f8ff", R * 1.12, [0, 0, 0]); for (let i = 0; i < 7; i++) k.cone("#ffffff", 0.08, 0.2, [Math.cos((i / 6) * Math.PI) * 0.28, Math.sin((i / 6) * Math.PI) * 0.26, 0.04], [0, 0, (i / 6) * Math.PI - Math.PI / 2]); k.torus("#ffb52e", 0.27, 0.04, [0, -0.2, 0], [Math.PI / 2, 0, 0]); },
    back: (k) => { for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) k.cone(y % 2 ? "#ffffff" : "#dce8fb", 0.09, 0.2, [x * 0.13 + (y % 2) * 0.05, 0.17 - y * 0.15, 0.2], [Math.PI - 0.5, 0, 0]); },
  },
  hero: {
    bike: "#7b2cc4", trim: "#ffd34d", top: "#f2a51c", legs: "#f3f0ff", skin: "#e2a878",
    head: (k) => { k.ball(HAIR, R * 0.98, [0, 0, 0]); k.ball(HAIR, 0.25, [0, 0.25, -0.08], [1.15, 0.85, 1.1]); k.ball("#3b2d55", 0.08, [0.1, 0.38, 0.08], [1.8, 0.5, 0.6]); k.ball(HAIR, 0.14, [0, -0.2, 0.16], [1.3, 1, 0.8]); },
    back: (k) => { k.limb("#ffffff", [-0.05, 0.26, 0.14], [0.26, 0.2, 0.5], 0.06); k.limb("#ffffff", [0.0, 0.24, 0.16], [0.36, 0.06, 0.55], 0.05); },
  },
  dai: {
    bike: "#f26a1b", trim: "#2a2338", top: "#2c2440", legs: "#33406e", skin: SKIN, bulk: 1.12,
    head: (k) => { k.ball(HAIR, R, [0, 0, 0.02]); k.box(HAIR, [0.44, 0.34, 0.16], [0, -0.22, 0.14], [0, 0, 0], 0.08); k.torus("#d8232f", R * 0.98, 0.055, [0, 0.07, 0], [Math.PI / 2 - 0.15, 0, 0]); for (const s of [-1, 1]) { k.limb(HAIR, [s * 0.2, -0.12, -0.2], [s * 0.4, -0.08, -0.16], 0.045); k.limb(HAIR, [s * 0.4, -0.08, -0.16], [s * 0.46, 0.05, -0.16], 0.03); } },
    back: (k) => { k.cone("#f2451b", 0.15, 0.3, [0, 0, 0.2], [0.05, 0, 0]); k.cone("#ffc21f", 0.09, 0.18, [0, -0.05, 0.27], [0.05, 0, 0]); },
  },
};
export const LOOK_NAMES = Object.keys(LOOKS);

function bike(k: Kit, l: Look) {
  const s = l.scooter;
  const r = s ? 0.25 : 0.33;
  for (const z of [0.55, -0.62]) {
    k.torus("#241c33", r - 0.05, 0.085, [0, r + 0.03, z], [0, Math.PI / 2, 0]);
    k.cyl("#b8bfd2", 0.09, 0.09, 0.16, [0, r + 0.03, z], [0, 0, Math.PI / 2]);
  }
  if (s) {
    k.box(l.bike, [0.42, 0.42, 0.72], [0, 0.6, 0.38], [0, 0, 0], 0.16);
    k.box(l.bike, [0.5, 0.7, 0.12], [0, 0.72, -0.48], [-0.2, 0, 0], 0.06);
    k.box(l.trim, [0.44, 0.07, 0.6], [0, 0.32, -0.12]);
  } else {
    k.box(l.bike, [0.26, 0.2, 0.5], [0, 0.72, 0.52], [0.2, 0, 0], 0.08);
    k.ball(l.bike, 0.24, [0, 0.86, -0.22], [0.95, 0.75, 1.35]);
    k.box("#4b4660", [0.34, 0.3, 0.4], [0, 0.45, -0.1], [0, 0, 0], 0.08);
    k.limb("#cfd6e6", [0.24, 0.36, 0.1], [0.26, 0.42, 0.78], 0.065);
  }
  k.box("#241c33", [0.32, 0.1, 0.62], [0, 0.84, 0.28], [0.05, 0, 0], 0.05);
  k.box("#ff2a2a", [0.2, 0.08, 0.06], [0, s ? 0.72 : 0.76, s ? 0.76 : 0.79]);
  k.box("#c81f2b", [0.24, 0.14, 0.03], [0, s ? 0.55 : 0.58, 0.8]);
  k.box("#ffffff", [0.17, 0.03, 0.02], [0, s ? 0.55 : 0.58, 0.82], [0, 0, 0], 0.01);
  k.limb("#3a3450", [-0.42, 1.08, -0.5], [0.42, 1.08, -0.5], 0.035);
  for (const x of [-1, 1]) { k.limb("#3a3450", [x * 0.34, 1.08, -0.5], [x * 0.46, 1.3, -0.5], 0.015); k.box("#8fd0ff", [0.17, 0.1, 0.03], [x * 0.48, 1.33, -0.48]); }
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
  const fallen = (k: Kit) => bike(k.group([-0.55, 0.16, 0.1], [0, 0.5, 1.35]), l);
  const roll = (p: V3, r: V3, pose: Pose) => (k: Kit) => { fallen(k); person(k.group(p, r), l, pose); };
  const flail: Pose = { armL: [-0.75, 1.75, 0.1], armR: [0.75, 1.6, 0.2], footL: [-0.5, 0.35, 0.3], footR: [0.45, 0.25, -0.1] };
  const poses: Record<string, (k: Kit) => void> = {
    "stagger": ride(0.24, { armR: [0.62, 1.75, 0.1], tilt: 0.32, head: 0.35 }),
    "punch-0": ride(0.1, { armR: [0.34, 1.62, 0.62], twist: -0.75, tilt: 0.14, head: -0.15 }),
    "punch-1": ride(-0.02, { armR: [0.82, 1.68, 0.28], twist: 0.05, tilt: -0.14, head: -0.12 }),
    "punch-2": ride(-0.12, { armR: [1.34, 1.62, 0.0], twist: 0.55, tilt: -0.36, head: -0.2 }),
    "kick-0": ride(0.1, { footR: [0.4, 1.02, 0.0], tilt: 0.2 }),
    "kick-1": ride(0.16, { footR: [0.85, 1.05, 0.1], tilt: 0.36, head: -0.25 }),
    "kick-2": ride(0.2, { footR: [1.42, 1.08, 0.1], tilt: 0.52, head: -0.4 }),
    "tumble-0": roll([0.35, 0.65, 0], [0, 0, -1.0], flail),
    "tumble-1": roll([1.15, 1.35, 0], [0.2, 0.3, -2.7], flail),
    "tumble-2": roll([1.45, 0.5, 0], [0.2, 0.2, 1.5], flail),
    "tumble-3": roll([1.5, 0.02, 0.1], [-0.2, 0.1, 1.25], { armL: [-0.65, 1.3, 0.3], armR: [0.7, 1.3, 0.3], footL: [-0.35, 0.05, 0.2], footR: [0.35, 0.05, 0.2] }),
    "run-0": roll([0.7, -0.02, 0.2], [0, 0.2, 0.06], { armL: [-0.45, 1.3, -0.2], armR: [0.45, 1.05, 0.5], footL: [-0.14, 0.1, 0.35], footR: [0.16, 0.45, 0.6] }),
    "run-1": roll([0.7, 0.03, 0.2], [0, -0.2, -0.06], { armL: [-0.45, 1.05, 0.5], armR: [0.45, 1.3, -0.2], footL: [-0.16, 0.45, 0.6], footR: [0.14, 0.1, 0.35] }),
  };
  for (const n of [-2, -1, 0, 1, 2]) poses[`lean${n}`] = ride(-n * 0.24, { tilt: -n * 0.07, head: n * 0.12 });
  for (const w of ["lathi", "chain", "umbrella"]) {
    poses[`${w}-0`] = ride(0.12, { armR: [0.3, 2.12, 0.5], weapon: w, wDir: [-0.75, 0.6, 0.25], twist: -0.6, tilt: 0.16 });
    poses[`${w}-1`] = ride(0, { armR: [0.78, 2.05, 0.15], weapon: w, wDir: [0.5, 0.86, 0.05], twist: 0, tilt: -0.1 });
    poses[`${w}-2`] = ride(-0.14, { armR: [1.12, 1.45, 0], weapon: w, wDir: [0.9, -0.42, 0.1], twist: 0.5, tilt: -0.36, head: -0.2 });
  }
  return poses;
}
