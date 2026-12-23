import * as THREE from "three";
import { Kit } from "./kit";

const glass = "#5fb4e6", tyre = "#241c33";
const wheels = (k: Kit, x: number, z: number[], r: number, w = 0.24) => {
  for (const s of [-1, 1]) for (const d of z) { k.cyl(tyre, r, r, w, [s * x, r, d], [0, 0, Math.PI / 2]); k.cyl("#c4ccdf", r * 0.45, r * 0.45, w + 0.04, [s * x, r, d], [0, 0, Math.PI / 2]); }
};
const lamps = (k: Kit, x: number, y: number, z: number, color: string, r = 0.11) => { for (const s of [-1, 1]) k.ball(color, r, [s * x, y, z], [1, 1, 0.5]); };

/** Each builder faces the camera at +z; `front` shows oncoming vehicles. */
export const VEHICLES: Record<string, { ppm: number; /** Squashes long bodies so the raised view shows less roof. */ depth?: number; build: (k: Kit, front: boolean) => void }> = {
  microbus: {
    ppm: 60,
    build: (k, front) => {
      wheels(k, 0.82, [1.5, -1.5], 0.36);
      k.box("#f4f6ff", [1.95, 1.75, 4.6], [0, 1.25, 0], [0, 0, 0], 0.22);
      k.box("#1f78d1", [2.0, 0.34, 4.64], [0, 0.85, 0], [0, 0, 0], 0.14);
      k.box("#e2333a", [2.0, 0.1, 4.66], [0, 1.1, 0]);
      k.box(glass, [1.6, 0.62, 0.1], [0, 1.62, 2.28], [-0.08, 0, 0], 0.1);
      k.box("#3a3450", [1.8, 0.16, 0.2], [0, 0.45, 2.3]);
      for (const s of [-0.5, 0, 0.55]) k.box(s ? "#d98b2b" : "#7a4aa8", [0.5, 0.34, 0.7], [s, 2.3, 0.4 + s], [0, s, 0], 0.1);
      if (front) {
        lamps(k, 0.72, 0.85, 2.33, "#fff4b8", 0.15);
        k.sign(1.1, 0.24, [0, 2.0, 2.36], "#e2333a");
      } else {
        lamps(k, 0.82, 1.0, 2.31, "#ff2a2a", 0.1);
        k.limb("#3a3450", [0, 1.3, 2.33], [0, 0.6, 2.33], 0.02);
        k.box(SKINNY, [0.24, 0.24, 0.2], [1.02, 1.95, 1.2]); // the conductor, leaning out
        k.box("#2fa36b", [0.26, 0.5, 0.26], [1.08, 1.55, 1.2], [0, 0, -0.2], 0.08);
      }
    },
  },
  micro: { // the high-roofed van that does most of the valley's carrying
    ppm: 62, depth: 0.4,
    build: (k, front) => {
      wheels(k, 0.78, [1.6, -1.6], 0.35);
      k.box("#eef9ee", [1.86, 1.5, 5], [0, 1.15, 0], [0, 0, 0], 0.24); k.box("#eef9ee", [1.72, 0.55, 4.7], [0, 2.05, -0.1], [0, 0, 0], 0.22);
      k.box("#1f9d62", [1.9, 0.2, 5.04], [0, 0.95, 0], [0, 0, 0], 0.08); k.box("#ffc21f", [1.9, 0.07, 5.05], [0, 1.1, 0]);
      k.box(glass, [1.5, 0.68, 0.1], [0, 1.62, 2.48], [-0.08, 0, 0], 0.12); k.box("#3a3450", [1.74, 0.2, 0.2], [0, 0.45, 2.48]);
      if (front) {
        lamps(k, 0.68, 0.88, 2.52, "#fff4b8", 0.15); k.box("#3a3450", [0.8, 0.2, 0.06], [0, 0.85, 2.53]);
        k.sign(1.3, 0.28, [0, 2.12, 2.36], "#14532d");
      } else {
        for (const x of [-1, 1]) { k.box("#ff2a2a", [0.14, 0.42, 0.06], [x * 0.8, 1.15, 2.5]); k.box("#ffa726", [0.14, 0.14, 0.06], [x * 0.8, 0.84, 2.5]); }
        k.limb("#b9bfd0", [0, 0.6, 2.53], [0, 1.25, 2.53], 0.015);
        k.sign(0.95, 0.24, [0, 0.72, 2.56], "#c81f2b");
        k.sign(1.2, 0.24, [0, 2.1, 2.3], "#1f9d62");
        k.ball(SKINNY, 0.17, [-1.04, 1.95, 1.3]); k.box("#e2333a", [0.28, 0.5, 0.26], [-1.06, 1.55, 1.3], [0, 0, 0.2], 0.08); k.limb(SKINNY, [-1.15, 1.7, 1.35], [-1.42, 1.95, 1.4], 0.05); // conductor waving from the door
      }
    },
  },
  bus: { // the green city bus
    ppm: 56, depth: 0.3,
    build: (k, front) => {
      wheels(k, 1.05, [2.9, -2.9], 0.48, 0.32);
      k.box("#2aa35a", [2.45, 2.5, 6.6], [0, 1.72, 0], [0, 0, 0], 0.2); k.box("#eef6e2", [2.48, 0.5, 6.62], [0, 1.15, 0], [0, 0, 0], 0.08); k.box("#ffc21f", [2.49, 0.09, 6.63], [0, 1.45, 0]);
      k.box("#cfd9cf", [2.1, 0.2, 5.6], [0, 3.05, -0.2], [0, 0, 0], 0.08);
      k.box("#3a3450", [2.4, 0.24, 0.2], [0, 0.52, 3.28]);
      if (front) {
        k.box(glass, [2.1, 0.95, 0.1], [0, 2.02, 3.3], [-0.04, 0, 0], 0.12); k.limb("#1a0f2b", [0, 1.6, 3.37], [0, 2.45, 3.33], 0.025); lamps(k, 0.92, 0.98, 3.32, "#fff4b8", 0.18);
        k.sign(2, 0.38, [0, 2.74, 3.36], "#1a0f2b");
        for (let i = 0; i < 9; i++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.08, [-0.8 + i * 0.2, 1.55 - Math.sin((i / 8) * Math.PI) * 0.14, 3.4]);
      } else {
        k.box(glass, [1.9, 0.72, 0.1], [0, 2.2, 3.3], [0, 0, 0], 0.1);
        for (const x of [-1, 1]) { k.box("#ff2a2a", [0.2, 0.34, 0.06], [x * 1.04, 1.0, 3.33]); k.box("#ffa726", [0.2, 0.16, 0.06], [x * 1.04, 0.74, 3.33]); }
        k.sign(2, 0.36, [0, 2.76, 3.34], "#1a0f2b");
        k.sign(1.7, 0.36, [0, 1.15, 3.36], "#eef6e2");
      }
    },
  },
  coach: { // the painted night coach, luggage piled on top
    ppm: 56, depth: 0.3,
    build: (k, front) => {
      wheels(k, 1.05, [3, -3], 0.5, 0.32);
      k.box("#2456c9", [2.45, 2.7, 6.8], [0, 1.85, 0], [0, 0, 0], 0.3); k.box("#e2333a", [2.48, 0.55, 6.82], [0, 1.02, 0], [0, 0, 0], 0.1); k.box("#ffd34d", [2.49, 0.1, 6.84], [0, 1.36, 0]); k.box("#ffffff", [2.49, 0.07, 6.84], [0, 1.5, 0]);
      [["#d98b2b", -0.75], ["#7a4aa8", -0.1], ["#2fa36b", 0.6]].forEach(([c, x], i) => k.box(c as string, [0.62, 0.42 + (i % 2) * 0.12, 0.9], [x as number, 3.42, 1.4 - i * 0.4], [0, i * 0.3, 0], 0.12));
      for (const x of [-1.05, 1.05]) k.limb("#c4ccdf", [x, 3.32, 2.6], [x, 3.32, -2.6], 0.04);
      k.box("#3a3450", [2.4, 0.24, 0.2], [0, 0.52, 3.38]);
      if (front) {
        k.box(glass, [2.12, 1.1, 0.1], [0, 2.15, 3.4], [-0.05, 0, 0], 0.16); lamps(k, 0.9, 0.95, 3.43, "#fff4b8", 0.18); lamps(k, 0.5, 0.95, 3.43, "#ffe08a", 0.1);
        k.sign(1.9, 0.36, [0, 2.95, 3.42], "#c81f3a");
      } else {
        k.box(glass, [1.5, 0.6, 0.1], [0, 2.7, 3.38], [0, 0, 0], 0.14);
        k.panel(2.1, 0.78, [0, 1.98, 3.44], (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#ff9a5a"); g.addColorStop(1, "#7a3fb0"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(w * 0.3, h); c.lineTo(w * 0.5, h * 0.1); c.lineTo(w * 0.7, h); c.fill(); c.fillStyle = "#8b8fc0"; c.beginPath(); c.moveTo(w * 0.5, h * 0.1); c.lineTo(w * 0.7, h); c.lineTo(w * 0.54, h); c.fill(); }); k.mark(2.1, 0.26, [0, 1.75, 3.45]);
        for (const x of [-1, 1]) { k.ball("#ff2a2a", 0.13, [x * 1.0, 1.02, 3.42], [1, 1, 0.5]); k.ball("#ffa726", 0.09, [x * 0.74, 1.02, 3.42], [1, 1, 0.5]); }
        k.limb("#c4ccdf", [0.95, 1.4, 3.48], [0.95, 3.3, 3.48], 0.03); k.limb("#c4ccdf", [0.65, 1.4, 3.48], [0.65, 3.3, 3.48], 0.03); for (let i = 0; i < 6; i++) k.limb("#c4ccdf", [0.65, 1.5 + i * 0.33, 3.48], [0.95, 1.5 + i * 0.33, 3.48], 0.02);
      }
    },
  },
  jeep: { // mountain jeep with a roof rack
    ppm: 62, depth: 0.4,
    build: (k, front) => {
      wheels(k, 0.8, [1.25, -1.25], 0.42, 0.28);
      k.box("#7a8a3c", [1.76, 0.75, 4], [0, 1.0, 0], [0, 0, 0], 0.14); k.box("#8c9c48", [1.62, 0.8, 2.6], [0, 1.72, front ? -0.4 : 0.4], [0, 0, 0], 0.12);
      k.box("#e4e6c8", [1.68, 0.1, 2.7], [0, 2.16, front ? -0.4 : 0.4], [0, 0, 0], 0.04); for (const x of [-0.7, 0.7]) k.limb("#3a3450", [x, 2.34, 1.4], [x, 2.34, -1.4], 0.03);
      k.box("#d98b2b", [0.7, 0.34, 0.8], [-0.25, 2.4, 0.4], [0, 0.2, 0], 0.1); k.box("#3d6fb8", [0.5, 0.28, 0.6], [0.4, 2.38, 0.2], [0, -0.2, 0], 0.1);
      k.box(glass, [1.3, 0.5, 0.08], [0, 1.76, front ? 0.93 : 1.72], [0, 0, 0], 0.07); k.box("#3a3450", [1.8, 0.18, 0.2], [0, 0.6, 2]);
      if (front) { lamps(k, 0.62, 1.08, 2, "#fff4b8", 0.16); for (let i = -2; i <= 2; i++) k.box("#3a3450", [0.07, 0.34, 0.05], [i * 0.15, 1.05, 2.02]); }
      else { lamps(k, 0.76, 1.0, 2, "#ff2a2a", 0.1); k.cyl(tyre, 0.4, 0.4, 0.2, [0.1, 1.2, 2.12], [Math.PI / 2, 0, 0]); k.cyl("#c4ccdf", 0.17, 0.17, 0.24, [0.1, 1.2, 2.12], [Math.PI / 2, 0, 0]); }
    },
  },
  truck: {
    ppm: 58,
    build: (k, front) => {
      wheels(k, 0.95, [2.4, 1.6, -2.4], 0.5, 0.34);
      if (!front) {
        k.box("#e8651d", [2.4, 1.9, 5], [0, 1.75, 0.9], [0, 0, 0], 0.06);
        k.panel(2.3, 1.8, [0, 1.75, 3.46], (c, w, h) => {
          c.fillStyle = "#1d8f63"; c.fillRect(0, 0, w, h);
          c.fillStyle = "#ffc21f"; c.fillRect(14, 14, w - 28, h - 28);
          c.fillStyle = "#c81f3a"; c.fillRect(28, 28, w - 56, h - 56);
          const petals = (x: number, y: number, r: number) => { for (let i = 0; i < 8; i++) { c.save(); c.translate(x, y); c.rotate((i * Math.PI) / 4); c.fillStyle = i % 2 ? "#ff7ab8" : "#ffffff"; c.beginPath(); c.ellipse(0, -r * 0.6, r * 0.25, r * 0.5, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = "#ffc21f"; c.beginPath(); c.arc(x, y, r * 0.3, 0, 7); c.fill(); };
          petals(86, h * 0.5, 52); petals(w - 86, h * 0.5, 52);
          // Eyes, to ward off bad luck.
          for (const s of [-1, 1]) { const x = w / 2 + s * 58; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, h * 0.5, 46, 26, 0, 0, 7); c.fill(); c.fillStyle = "#1a0f2b"; c.beginPath(); c.arc(x + s * 8, h * 0.5, 18, 0, 7); c.fill(); }
        });
        k.mark(1.9, 0.34, [0, 2.22, 3.47]); k.mark(1.9, 0.3, [0, 1.25, 3.47]);
        for (let i = -4; i <= 4; i++) k.cone(i % 2 ? "#ffc21f" : "#2f7de0", 0.1, 0.24, [i * 0.27, 0.72, 3.4], [Math.PI, 0, 0]);
        for (let i = 0; i < 6; i++) k.ball(["#d8c79a", "#c9b27c"][i % 2], 0.5, [-0.8 + (i % 3) * 0.8, 2.75 + (i > 2 ? 0.3 : 0), 2.2 - (i > 2 ? 0.9 : 0)], [1, 0.6, 1]);
        lamps(k, 1.0, 0.85, 3.45, "#ff2a2a", 0.13);
      } else {
        k.box("#1d8f63", [2.4, 1.9, 4.4], [0, 1.9, -0.8], [0, 0, 0], 0.06);
        k.box("#f2701b", [2.3, 1.9, 1.5], [0, 1.6, 2.3], [0, 0, 0], 0.14);
        k.box(glass, [1.9, 0.62, 0.1], [0, 1.95, 3.03], [0, 0, 0], 0.08);
        k.sign(2.2, 0.5, [0, 2.78, 3.0], "#c81f3a", "#ffc21f");
        k.box("#3a3450", [1.3, 0.5, 0.1], [0, 1.1, 3.06]);
        for (let i = -2; i <= 2; i++) k.box("#ffc21f", [0.06, 0.42, 0.05], [i * 0.24, 1.1, 3.12]);
        k.box("#ffc21f", [2.4, 0.2, 0.2], [0, 0.65, 3.05]);
        lamps(k, 0.88, 1.05, 3.08, "#fff4b8", 0.17);
        for (let i = 0; i < 9; i++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.09, [-0.8 + i * 0.2, 1.52 - Math.sin((i / 8) * Math.PI) * 0.16, 3.1]);
      }
    },
  },
  tempo: {
    ppm: 64,
    build: (k, front) => {
      wheels(k, 0.6, front ? [-0.9] : [0.9], 0.26, 0.18);
      k.cyl(tyre, 0.24, 0.24, 0.16, [0, 0.24, front ? 1.2 : -1.2], [0, 0, Math.PI / 2]);
      k.box("#23a35c", [1.45, 0.75, 2.6], [0, 0.72, 0], [0, 0, 0], 0.16);
      k.box("#ffffff", [1.5, 0.16, 2.8], [0, 1.95, 0], [0, 0, 0], 0.07);
      for (const x of [-0.66, 0.66]) for (const z of [1.2, -1.2]) k.limb("#ffffff", [x, 1.0, z], [x, 1.9, z], 0.04);
      if (front) { k.box(glass, [1.2, 0.6, 0.06], [0, 1.45, 1.25], [0, 0, 0], 0.06); k.ball("#fff4b8", 0.15, [0, 0.95, 1.35], [1, 1, 0.5]); }
      else { for (const [x, c] of [[-0.35, "#e2333a"], [0.3, "#7a4aa8"]] as const) { k.box(c, [0.42, 0.5, 0.3], [x, 1.2, 0.8], [0, 0, 0], 0.12); k.ball(HAIR2, 0.19, [x, 1.6, 0.8]); } lamps(k, 0.6, 0.75, 1.32, "#ff2a2a", 0.08); }
      k.sign(1.2, 0.26, [0, 0.62, 1.33], "#ffffff");
    },
  },
  taxi: {
    ppm: 64,
    build: (k, front) => {
      wheels(k, 0.68, [1.15, -1.15], 0.29, 0.2);
      k.box("#ffffff", [1.62, 0.6, 3.6], [0, 0.68, 0], [0, 0, 0], 0.2);
      k.box("#ffffff", [1.4, 0.6, 1.9], [0, 1.18, -0.1], [0, 0, 0], 0.2);
      k.box(glass, [1.16, 0.4, 0.08], [0, 1.2, 0.87], [-0.12, 0, 0], 0.08);
      k.box(tyre, [1.66, 0.09, 3.64], [0, 0.72, 0]);
      k.box("#ffc21f", [0.6, 0.22, 0.22], [0, 1.6, 0], [0, 0, 0], 0.06);
      k.sign(0.52, 0.16, [0, 1.6, 0.13], "#ffc21f");
      k.box("#3a3450", [1.6, 0.14, 0.14], [0, 0.42, 1.8]);
      lamps(k, 0.6, 0.78, 1.8, front ? "#fff4b8" : "#ff2a2a", 0.12);
      k.box("#c81f2b", [0.4, 0.14, 0.04], [0, 0.55, 1.86]);
    },
  },
  tractor: {
    ppm: 60,
    build: (k, front) => {
      const z = front ? -1 : 1;
      wheels(k, 0.78, [0.8 * z], 0.68, 0.36); wheels(k, 0.55, [-1.3 * z], 0.38, 0.22);
      k.box("#e2333a", [0.75, 0.7, 2.4], [0, 1.0, -0.6 * z], [0, 0, 0], 0.14);
      k.box("#e2333a", [1.7, 0.12, 0.9], [0, 1.45, 0.8 * z], [0, 0, 0], 0.05);
      k.limb("#3a3450", [0.25, 1.3, -1.2 * z], [0.25, 2.05, -1.2 * z], 0.06);
      k.box("#3b7bd6", [0.55, 0.6, 0.36], [0, 1.8, 0.5 * z], [0, 0, 0], 0.14);
      k.ball(SKINNY, 0.24, [0, 2.32, 0.5 * z]); k.cyl("#e8d9a8", 0.2, 0.42, 0.18, [0, 2.48, 0.5 * z]);
      if (front) lamps(k, 0.25, 1.1, 0.62 * 1, "#fff4b8", 0.12); else lamps(k, 0.7, 1.55, 1.25, "#ff2a2a", 0.08);
    },
  },
};
const SKINNY = "#d29562", HAIR2 = "#1c1420";

export const COW = (k0: Kit) => {
  const k = k0.group([0, 0, 0], [0, 0.95, 0]);
  const c = "#c98a55", w = "#fff6e6";
  k.box(c, [0.78, 0.8, 1.7], [0, 1.05, 0], [0, 0, 0], 0.3);
  k.ball(w, 0.34, [0.22, 1.1, 0.3], [0.7, 0.9, 1.2]);
  for (const x of [-0.26, 0.26]) for (const z of [0.6, -0.6]) { k.limb(c, [x, 0.8, z], [x, 0.2, z], 0.1); k.box("#2a2030", [0.2, 0.14, 0.22], [x, 0.08, z]); }
  const h = k.group([0, 1.5, 1.05], [0.15, -0.5, 0.1]);
  h.box(c, [0.46, 0.5, 0.5], [0, 0, 0], [0, 0, 0], 0.18); h.box("#f2b8a0", [0.4, 0.28, 0.24], [0, -0.16, 0.3], [0, 0, 0], 0.12);
  for (const s of [-1, 1]) { h.limb("#f1e3c4", [s * 0.17, 0.24, 0], [s * 0.3, 0.52, 0.02], 0.05); h.ball(c, 0.12, [s * 0.36, 0.08, -0.04], [1.5, 0.7, 0.5]); h.ball("#ffffff", 0.09, [s * 0.14, 0.08, 0.25]); h.ball("#1a0f2b", 0.05, [s * 0.14, 0.05, 0.33]); h.box(c, [0.2, 0.06, 0.08], [s * 0.14, 0.14, 0.29]); }
  h.ball("#d8232f", 0.06, [0, 0.2, 0.28]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.09, [Math.cos(a) * 0.36, 1.25 + Math.sin(a) * 0.36, 0.86]); }
  k.limb(c, [0, 1.3, -0.85], [0.1, 0.6, -1.0], 0.035); k.ball("#2a2030", 0.08, [0.1, 0.52, -1.0]);
};

export function pedestrian(k: Kit, n: number, jump: boolean) {
  const [top, legs, hat] = [["#e2333a", "#f3e6c8", "#e8475c"], ["#23a35c", "#d14d9a", HAIR2], ["#ffb52e", "#3a4a8a", "#6b4a2a"]][n];
  const g = k.group([0, jump ? 0.45 : 0, 0], [0, 0, jump ? -0.45 : 0]);
  for (const s of [-1, 1]) g.limb(legs, [s * 0.1, 0.75, 0], jump ? [s * 0.45, 0.3, 0] : [s * 0.12, 0.1, 0], 0.09);
  g.box(top, [0.46, 0.62, 0.32], [0, 1.05, 0], [0, 0, 0], 0.14);
  for (const s of [-1, 1]) g.limb(top, [s * 0.25, 1.28, 0], jump ? [s * 0.65, 1.7, 0.1] : [s * 0.34, 0.8, 0.05], 0.065);
  g.ball(SKINNY, 0.27, [0, 1.66, 0]);
  if (n === 0) g.cyl(hat, 0.2, 0.25, 0.18, [0, 1.9, 0], [0, 0, -0.12]); else g.ball(hat, 0.28, [0, 1.74, -0.06]);
  for (const s of [-1, 1]) { g.ball("#fff", jump ? 0.09 : 0.06, [s * 0.1, 1.7, 0.23]); g.ball("#1a0f2b", 0.035, [s * 0.1, 1.7, 0.31]); }
  g.box(jump ? "#5a1420" : "#7a3a2a", [0.16, jump ? 0.14 : 0.04, 0.05], [0, 1.53, 0.25]);
  if (n === 1) { g.cyl("#c98a4a", 0.26, 0.17, 0.4, [0, 1.15, -0.32]); }
}

export const leaf = (k: Kit, colors: string[], n: number, r: number, spread: number, y: number, h: number) => {
  for (let i = 0; i < n; i++) { const a = i * 2.4; const d = spread * Math.sqrt((i + 0.5) / n); k.ball(colors[i % colors.length], r * (0.8 + ((i * 7) % 5) * 0.1), [Math.cos(a) * d, y + ((i * 5) % 7) / 7 * h, Math.sin(a) * d * 0.6]); }
};

export const PROPS: Record<string, { ppm: number; view?: [number, number, number]; build: (k: Kit) => void }> = {
  tree: { ppm: 42, build: (k) => { // chautari: a pipal on a stone resting platform
    k.box("#9a8fa8", [3.4, 0.5, 1.8], [0, 0.25, 0], [0, 0, 0], 0.08); k.box("#b7adc0", [2.6, 0.34, 1.4], [0, 0.62, 0], [0, 0, 0], 0.08);
    k.limb("#6b4630", [0, 0.7, 0], [0.1, 3, 0], 0.26); k.limb("#6b4630", [0, 2.1, 0], [1, 3.3, 0], 0.13); k.limb("#6b4630", [0, 2.2, 0], [-0.9, 3.4, 0], 0.13);
    leaf(k, ["#2f8f4a", "#3fae58", "#1f6f48"], 16, 0.72, 1.6, 3.3, 1.8);
    k.box("#e2333a", [0.6, 0.12, 0.6], [0, 1.4, 0]);
  } },
  bamboo: { ppm: 42, build: (k) => { // canes arching out under their own weight, leaves hanging in sprays
    const G = ["#7fae3c", "#94c24a", "#6f9c34"], L = ["#4f9a3a", "#6cb845", "#3f8434"];
    for (let i = 0; i < 9; i++) {
      const u = (i - 4) / 4, z = ((i * 5) % 3) * 0.16 - 0.2, tall = 4.7 - Math.abs(u) * 1.1 + (i % 2) * 0.35;
      const at = (t: number): [number, number, number] => [u * 0.55 + u * 1.7 * t * t, tall * (t - 0.12 * t * t * Math.abs(u) * 2), z];
      for (let j = 0; j < 5; j++) k.limb(G[(i + j) % 3], at(j / 5), at((j + 0.96) / 5), 0.075 - j * 0.009);
      for (let j = 0; j < 7; j++) { const [x, y] = at(0.42 + j * 0.095), side = j % 2 ? 1 : -1; for (const [a, d] of [[0.55, 0], [1.05, 0.14]]) k.ball(L[(i + j) % 3], 0.3, [x + side * 0.26, y - d, z + 0.12], [1.25, 0.24, 0.4], [0, 0, -side * a]); }
    }
    leaf(k, ["#3f7f38", "#569a42"], 9, 0.24, 1.1, 0.12, 0.2);
  } },
  boat: { ppm: 46, build: (k) => { // painted Phewa boat pulled up on the bank
    const g = k.group([0, 0.42, 0], [0, 0.25, 0.06]);
    g.box("#1f78d1", [3.2, 0.5, 0.95], [0, 0, 0], [0, 0, 0], 0.24); g.box("#ffc21f", [3.3, 0.12, 1.02], [0, 0.22, 0]); g.box("#7a4a24", [2.8, 0.1, 0.7], [0, 0.28, 0]);
    for (const x of [-0.8, 0, 0.8]) g.box("#e2333a", [0.3, 0.1, 0.96], [x, 0.36, 0]);
    g.limb("#b77a3a", [-1.4, 0.4, 0.5], [1.3, 0.75, 0.5], 0.04); g.box("#b77a3a", [0.5, 0.26, 0.06], [1.5, 0.8, 0.5], [0, 0, 0.13]);
  } },
  flags: { ppm: 42, build: (k) => { // prayer flags in their proper order: blue, white, red, green, yellow
    for (const x of [-1.9, 1.9]) k.limb("#7a5636", [x, 0, 0], [x, 3.8, 0], 0.07);
    const C = ["#2f6fe0", "#ffffff", "#e2333a", "#23a35c", "#ffc21f"];
    for (const row of [0, 1]) for (let i = 0; i < 10; i++) { const t = (i + 0.5) / 10; k.box(C[i % 5], [0.31, 0.42, 0.03], [-1.9 + t * 3.8, 3.45 - row * 0.75 - Math.sin(t * Math.PI) * 0.45, row * 0.1], [0, 0.25, (0.5 - t) * -0.4], 0.01); }
  } },
  wall: { ppm: 46, build: (k) => { const C = ["#8d84a0", "#a79db5", "#776f8c", "#b8a99f"]; for (let y = 0; y < 3; y++) for (let i = 0; i < 6; i++) k.box(C[(i * 3 + y) % 4], [0.62, 0.36, 0.5], [-1.6 + i * 0.6 + (y % 2) * 0.28, 0.2 + y * 0.35, 0], [0, 0, ((i * 7 + y) % 3 - 1) * 0.05], 0.1); leaf(k, ["#3fae58", "#2f8f4a"], 4, 0.2, 1.4, 1.1, 0.1); } },
  sign: { ppm: 60, build: (k) => { // striped post, bolted board
    for (let i = 0; i < 7; i++) k.cyl(i % 2 ? "#ffffff" : "#2a2136", 0.06, 0.06, 0.25, [0, 0.12 + i * 0.25, 0]);
    k.box("#9a8fa8", [0.5, 0.14, 0.4], [0, 0.05, 0], [0, 0, 0], 0.05);
    k.box("#1a0f2b", [1.6, 1.04, 0.07], [0, 2.1, 0], [0, 0, 0], 0.1); k.sign(1.46, 0.9, [0, 2.1, 0.07], "#ffc21f", "#c81f2b");
    for (const x of [-0.62, 0.62]) for (const y of [1.75, 2.45]) k.ball("#6b5a3a", 0.035, [x, y, 0.09]);
  } },
  shop: { ppm: 46, build: (k) => { // chiya pasal
    k.box("#b5553a", [3.6, 2.3, 1.8], [0, 1.15, -0.5], [0, 0, 0], 0.05);
    k.box("#3a2234", [2.5, 1.2, 0.1], [0, 1.25, 0.42]);
    k.box("#d98b2b", [3.0, 0.8, 0.5], [0, 0.4, 0.75], [0, 0, 0], 0.05);
    k.box("#8f97ad", [4.1, 0.12, 2.6], [0, 2.75, 0.05], [0.16, 0, 0]);
    for (let i = 0; i < 8; i++) k.box(i % 2 ? "#ffffff" : "#e2333a", [0.48, 0.34, 0.06], [-1.7 + i * 0.485, 2.12, 1.05], [0.25, 0, 0], 0.03);
    k.sign(2.9, 0.56, [0, 2.55, 1.38], "#1f55a8", "#ffc21f");
    k.cyl("#d9dde8", 0.17, 0.22, 0.28, [-0.9, 0.96, 0.75]); k.limb("#d9dde8", [-0.72, 0.95, 0.75], [-0.52, 1.1, 0.75], 0.04);
    for (let i = 0; i < 4; i++) { k.cyl("#e08a3a", 0.08, 0.06, 0.18, [0.1 + i * 0.26, 0.9, 0.85]); }
    k.ball(SKINNY, 0.25, [0.35, 1.5, 0.5]); k.cyl("#e8475c", 0.18, 0.23, 0.16, [0.35, 1.74, 0.5], [0, 0, -0.12]); k.box("#ffffff", [0.5, 0.4, 0.2], [0.35, 1.1, 0.46], [0, 0, 0], 0.1);
    for (const s of [-1, 1]) k.ball("#1a0f2b", 0.035, [0.35 + s * 0.09, 1.53, 0.74]);
    k.box(HAIR2, [0.22, 0.05, 0.05], [0.35, 1.42, 0.74]);
  } },
  barrier: { ppm: 60, build: (k) => { // a steel police barricade on its feet: no lamps, just paint
    const S = "#c4ccdf", D = "#8d95ac";
    for (const x of [-0.92, 0.92]) { k.limb(S, [x, 0.08, 0], [x, 1.22, 0], 0.05); k.limb(D, [x, 0.07, 0.42], [x, 0.07, -0.42], 0.05); k.limb(D, [x, 0.1, 0.4], [x, 0.5, 0], 0.03); k.ball(D, 0.055, [x, 1.25, 0]); }
    k.limb(S, [-0.92, 1.18, 0], [0.92, 1.18, 0], 0.045); k.limb(S, [-0.92, 0.2, 0], [0.92, 0.2, 0], 0.04);
    for (let i = 0; i < 7; i++) k.limb(D, [-0.69 + i * 0.23, 0.2, -0.02], [-0.69 + i * 0.23, 0.6, -0.02], 0.022);
    k.panel(1.78, 0.2, [0, 0.5, 0.06], (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = "#e2333a"; for (let x = -h; x < w; x += h * 1.5) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.lineTo(x + h * 1.75, 0); c.lineTo(x + h * 0.75, h); c.fill(); } c.strokeStyle = "#1a0f2b"; c.lineWidth = 8; c.strokeRect(0, 0, w, h); });
    k.box("#1a0f2b", [1.8, 0.5, 0.05], [0, 0.89, 0.02], [0, 0, 0], 0.03); k.sign(1.72, 0.42, [0, 0.89, 0.07], "#1f4fc0", "#ffffff");
  } },
  gate: { ppm: 34, build: (k) => { for (const x of [-9.4, 9.4]) { k.limb("#b77a3a", [x, 0, 0], [x, 5.4, 0], 0.16); leaf(k.group([x, 0, 0]), ["#ff8a1f", "#ffd34d"], 14, 0.17, 0.25, 0.5, 5); } k.sign(18.8, 1.5, [0, 5.2, 0.1], "#c81f3a", "#ffc21f"); for (let i = 0; i < 33; i++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.17, [-6.4 + i * 0.4, 4.3 - Math.abs(Math.sin((i / 32) * Math.PI * 4)) * 0.35, 0.1]); } },
  bush: { ppm: 40, build: (k) => { // a dark heart, lighter growth on top, lali gurans in flower
    leaf(k, ["#2f6b40", "#28603c"], 14, 0.42, 1.75, 0.3, 0.5); leaf(k, ["#4f9a50", "#5fae58", "#458a48"], 20, 0.26, 1.7, 0.45, 0.75);
    for (let i = 0; i < 9; i++) { const x = -1.5 + i * 0.37, y = 0.62 + ((i * 5) % 4) * 0.16; for (const [dx, dy] of [[-0.07, 0], [0.07, 0], [0, 0.08]]) k.ball(["#e8325a", "#ff6d92"][i % 2], 0.075, [x + dx, y + dy, 0.85]); }
  } },
  pine: { ppm: 40, build: (k) => { k.limb("#5f4030", [0, 0, 0], [0, 2, 0], 0.16); ["#1f5f48", "#28704f", "#328058", "#3f9060"].forEach((c, i) => k.cone(c, 1.35 - i * 0.27, 1.7, [0, 1.75 + i * 0.95, 0])); } },
  house: { ppm: 42, build: (k) => { // village house: whitewash, red clay band, slate roof
    k.box("#fbeedd", [3.6, 3.1, 2.4], [0, 1.55, -0.6], [0, 0, 0], 0.04); k.box("#c2562f", [3.64, 1.0, 2.44], [0, 0.5, -0.6], [0, 0, 0], 0.03);
    for (const s of [-1, 1]) k.box("#7c8296", [2.6, 0.16, 3.1], [s * 1.08, 3.62, -0.6], [0, 0, -s * 0.5], 0.03);
    k.box("#fbeedd", [1.7, 0.9, 2.2], [0, 3.3, -0.6]);
    for (const x of [-1.1, 0, 1.1]) { k.box("#5a3320", [0.68, 0.82, 0.08], [x, 2.2, 0.62]); k.box("#ffd27a", [0.44, 0.56, 0.06], [x, 2.2, 0.67]); k.box("#5a3320", [0.05, 0.6, 0.05], [x, 2.2, 0.72], [0, 0, 0], 0.01); }
    k.box("#5a3320", [0.8, 1.4, 0.08], [0, 0.7, 0.66]);
    for (let i = 0; i < 9; i++) k.ball(i % 2 ? "#ffc21f" : "#e8a020", 0.11, [-1.6 + i * 0.4, 2.85 - (i % 2) * 0.1, 0.68], [0.7, 1.5, 0.7]); // maize drying
  } },
  checkpost: { ppm: 52, build: (k) => { // roadside police post: sandbags, a striped kerb and the flag
    k.box("#f4f6ff", [1.7, 2.2, 1.5], [0, 1.1, 0], [0, 0, 0], 0.05); k.box("#1f55d6", [1.74, 0.5, 1.54], [0, 0.6, 0], [0, 0, 0], 0.04);
    k.box("#8f97ad", [2.2, 0.1, 2], [0, 2.36, 0.05], [0.12, 0, 0], 0.03); for (let i = 0; i < 9; i++) k.box("#aab2c8", [0.07, 0.05, 2], [-1 + i * 0.25, 2.43, 0.05], [0.12, 0, 0], 0.02);
    k.box("#5a3320", [1.24, 0.74, 0.06], [0, 1.42, 0.75]); k.box("#2a2340", [1.1, 0.6, 0.08], [0, 1.42, 0.77]); k.box("#5a3320", [0.05, 0.6, 0.05], [0, 1.42, 0.82]);
    k.sign(1.6, 0.42, [0, 2.02, 0.98], "#1f55d6");
    for (let y = 0; y < 2; y++) for (let i = 0; i < 4 - y; i++) k.box(i % 2 ? "#c9ab78" : "#b89a68", [0.5, 0.22, 0.34], [-0.75 + i * 0.5 + y * 0.25, 0.12 + y * 0.2, 1.05], [0, 0, 0], 0.1);
    k.limb("#c4ccdf", [1.12, 0, 0.3], [1.12, 3.7, 0.3], 0.035);
    k.panel(0.72, 0.9, [1.5, 3.2, 0.3], (c, w, h) => { c.beginPath(); c.moveTo(20, 20); c.lineTo(w * 0.92, h * 0.5); c.lineTo(w * 0.42, h * 0.5); c.lineTo(w * 0.92, h - 24); c.lineTo(20, h - 24); c.closePath(); c.fillStyle = "#dc143c"; c.fill(); c.strokeStyle = "#143d8f"; c.lineWidth = 34; c.lineJoin = "miter"; c.stroke(); c.fillStyle = "#fff"; c.beginPath(); c.arc(w * 0.26, h * 0.34, w * 0.09, 0, 7); c.fill(); c.beginPath(); c.arc(w * 0.27, h * 0.74, w * 0.11, 0, 7); c.fill(); });
  } },
  stupa: { ppm: 19, view: [26, 24, 4], build: (k) => { // World Peace Pagoda: two white terraces, dome, golden Buddha, gilt spire
    k.cyl("#c3ccc0", 10.4, 10.8, 1.2, [0, 0.6, 0]); k.cyl("#eaf4e4", 9.2, 9.5, 1.6, [0, 2, 0]); k.cyl("#c3ccc0", 9.4, 9.4, 0.25, [0, 2.9, 0]);
    k.cyl("#eaf4e4", 7.0, 7.3, 1.7, [0, 3.8, 0]); k.cyl("#c3ccc0", 7.25, 7.25, 0.25, [0, 4.75, 0]);
    for (let i = 0; i < 17; i++) { const a = (i / 16) * Math.PI; k.cyl("#eaf4e4", 0.13, 0.13, 0.7, [Math.cos(a) * 9.2, 3.3, Math.sin(a) * 9.2]); if (i % 2) k.cyl("#eaf4e4", 0.12, 0.12, 0.6, [Math.cos(a) * 7, 5.1, Math.sin(a) * 7]); }
    k.ball("#eaf4e4", 5.3, [0, 7, 0], [1, 0.98, 1]); k.cyl("#c3ccc0", 5.4, 5.4, 0.3, [0, 6.6, 0]);
    // Niche with a seated golden Buddha.
    k.box("#eaf4e4", [3.4, 4.4, 1], [0, 6.9, 4.9], [0, 0, 0], 0.3); k.cone("#ffc21f", 1.9, 1.2, [0, 9.6, 4.9]); k.box("#8a2f4a", [2.5, 3.5, 0.3], [0, 6.7, 5.3], [0, 0, 0], 0.15);
    k.ball("#ffd76a", 0.85, [0, 5.5, 5.7], [1.35, 0.5, 0.8]); k.ball("#ffc83d", 0.62, [0, 6.4, 5.7], [1, 1.25, 0.8]); k.ball("#ffd76a", 0.42, [0, 7.45, 5.7]); k.ball("#ffc83d", 0.18, [0, 7.88, 5.7]); k.torus("#fff1b8", 0.75, 0.07, [0, 7.45, 5.5]);
    for (const x of [-1, 1]) k.limb("#ffc83d", [x * 0.6, 6.7, 5.8], [x * 0.35, 5.75, 6.2], 0.16);
    k.box("#ffd34d", [2.1, 1.5, 2.1], [0, 12.7, 0], [0, 0, 0], 0.1); for (let i = 0; i < 7; i++) k.cyl(i % 2 ? "#ffe28a" : "#ffc21f", 1.15 - i * 0.15, 1.28 - i * 0.15, 0.55, [0, 13.7 + i * 0.58, 0]); k.ball("#ffe28a", 0.3, [0, 17.9, 0]);
    for (let i = 0; i < 6; i++) k.box("#d8cfe4", [3.2 - i * 0.15, 0.25, 0.6], [0, 0.15 + i * 0.45, 11.6 - i * 0.45], [0, 0, 0], 0.03); // steps
  } },
  barahi: { ppm: 24, view: [24, 14, 3], build: (k) => { // two-tier pagoda on its island
    k.cyl("#4f9a4a", 7.4, 8, 0.9, [0, 0.1, 0]); k.cyl("#9a8fa8", 5.4, 5.6, 0.4, [0, 0.7, 0]);
    leaf(k.group([-5.4, 0, 0]), ["#2f8f4a", "#3fae58", "#1f6f48"], 14, 0.8, 1.5, 1.6, 2.4); leaf(k.group([5.6, 0, -0.5]), ["#3fae58", "#2f8f4a", "#1f6f48"], 14, 0.85, 1.6, 1.8, 3);
    k.box("#a63a2e", [3.4, 2, 3], [0, 1.9, 0]); for (const x of [-1.2, 0, 1.2]) k.box("#ffc83d", [0.6, 1.2, 0.1], [x, 1.7, 1.52]);
    const roof = (w: number, h: number, y: number) => { const m = k.add(new THREE.ConeGeometry(w, h, 4), "#b5502c", [0, y, 0], [0, Math.PI / 4, 0]); void m; k.box("#ffd34d", [w * 1.42, 0.14, w * 1.42], [0, y - h / 2, 0], [0, 0, 0], 0.03); };
    roof(3.7, 1.7, 3.8); k.box("#a63a2e", [1.9, 1.1, 1.9], [0, 4.6, 0]); roof(2.3, 1.7, 5.9); k.cone("#ffd34d", 0.28, 1.1, [0, 7.2, 0]);
    for (let i = 0; i < 12; i++) k.box(["#2f6fe0", "#ffffff", "#e2333a", "#23a35c", "#ffc21f"][i % 5], [0.36, 0.42, 0.04], [-4.6 + i * 0.84, 3.4 - Math.sin((i / 11) * Math.PI) * 0.9, 3], [0, 0, 0], 0.01);
  } },
  falls: { ppm: 22, view: [24, 16, 4], build: (k) => { // Patale Chhango: white water dropping between broken cliffs
    const C = ["#7b6f7e", "#8c7f86", "#6a5f70", "#9a8c8a"];
    const rock = (x: number, y: number, z: number, r: number, n: number) => { const g = new THREE.DodecahedronGeometry(r, 0); k.add(g, C[n % 4], [x, y, z], [n * 1.3, n * 0.7, n * 0.4], [1.25, 0.95, 0.8], 0); };
    k.box("#4b4152", [9, 8, 0.6], [0, 4, -1.6], [0, 0, 0], 0.1);
    let n = 0;
    for (const s of [-1, 1]) for (let y = 0; y < 6; y++) for (let x = 0; x < 5 - Math.floor(y / 2.5); x++) rock(s * (2.6 + x * 1.7 + (y % 2) * 0.5), 0.5 + y * 1.35, -0.4 - y * 0.18 + ((n * 7) % 3) * 0.22, 1.25 + ((n * 5) % 4) * 0.13, n++);
    for (const s of [-1, 1]) { leaf(k.group([s * 5.3, 7.9, -1]), ["#4f8f4a", "#6aa552", "#3c7446"], 16, 0.8, 3.3, 0, 1.1); leaf(k.group([s * 9, 3.4, -0.4]), ["#4f8f4a", "#3c7446"], 9, 0.8, 1.7, 0, 1.8); leaf(k.group([s * 4.4, 3.9, 0.7]), ["#57a552", "#3c7446"], 5, 0.4, 0.8, 0, 0.4); }
    k.panel(4.4, 8.6, [0, 4.4, 0.4], (c, w, h) => {
      c.beginPath(); c.moveTo(w * 0.2, 0); c.lineTo(w * 0.8, 0); c.bezierCurveTo(w * 0.86, h * 0.4, w * 0.9, h * 0.7, w, h); c.lineTo(0, h); c.bezierCurveTo(w * 0.1, h * 0.7, w * 0.14, h * 0.4, w * 0.2, 0); c.clip();
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#a9cfe6"); g.addColorStop(0.5, "#d6ecf6"); g.addColorStop(1, "#ffffff"); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { const x = ((i * 97) % 100) / 100, y = ((i * 53) % 100) / 100; c.fillStyle = i % 3 ? "rgba(255,255,255,.75)" : "rgba(108,160,196,.6)"; c.fillRect(w * (0.1 + x * 0.8), h * y * 0.9, 5 + (i % 4) * 4, h * (0.1 + (i % 5) * 0.05)); }
    });
    for (let i = 0; i < 16; i++) k.add(new THREE.SphereGeometry(0.6 + (i % 3) * 0.2, 14, 10), i % 2 ? "#ffffff" : "#dcecf4", [-3 + i * 0.4, 0.35 + (i % 4) * 0.22, 1.2 + (i % 2) * 0.4], [0, 0, 0], [1, 0.8, 1], 0);
    for (let i = 0; i < 13; i++) k.limb("#b5653a", [-6 + i, 0, 3], [-6 + i, 1, 3], 0.05); for (const y of [0.55, 1]) k.limb("#d9b48a", [-6, y, 3], [6, y, 3], 0.05);
  } },
  museum: { ppm: 20, view: [28, 14, 3], build: (k) => { // International Mountain Museum: stone halls with roofs like the range behind
    for (let i = 0; i < 3; i++) k.box(["#a08f84", "#b5a496", "#8f8078"][i], [21 - i * 1.2, 0.35, 7 - i * 0.7], [0, 0.17 + i * 0.35, 0.4], [0, 0, 0], 0.03);
    k.box("#e8dac4", [18, 2.6, 5], [0, 2.3, -1], [0, 0, 0], 0.05); k.box("#9a5138", [18.3, 0.3, 5.3], [0, 3.65, -1], [0, 0, 0], 0.04);
    const peak = (x: number, z: number, w: number, h: number) => { const g = new THREE.ConeGeometry(w, h, 5), cap = new THREE.ConeGeometry(w * 0.4, h * 0.4, 5); k.add(g, "#6d7190", [x, 3.7 + h / 2, z], [0, 0.5, 0], [1, 1, 0.7]); k.add(cap, "#e6f2ea", [x, 3.72 + h * 0.8, z], [0, 0.5, 0], [1.02, 1, 0.72], 0); };
    peak(-6.4, -1.4, 3.6, 3.6); peak(6.2, -1.4, 3.8, 4.2); peak(-2.6, -1, 3.6, 4.6); peak(1.4, -0.6, 4.4, 6.4);
    for (let i = 0; i < 10; i++) { if (i === 4 || i === 5) continue; k.box("#5a3a2a", [1.12, 1.5, 0.1], [-7.65 + i * 1.7, 2.3, 1.52]); k.box("#ffd88f", [0.86, 1.22, 0.08], [-7.65 + i * 1.7, 2.3, 1.58]); }
    k.box("#4a2c26", [2.4, 1.9, 0.12], [0, 2, 1.56]); for (const x of [-1.6, 1.6]) k.cyl("#e8dac4", 0.2, 0.22, 2.5, [x, 2.3, 2.1]); k.box("#9a5138", [4.2, 0.24, 1.3], [0, 3.6, 2]);
    k.sign(6.4, 0.7, [0, 4.1, 2.6], "#3a2a3f");
    for (const s of [-1, 1]) { leaf(k.group([s * 9.6, 0.4, 2.4]), ["#4f8f4a", "#6aa552", "#3c7446"], 10, 0.7, 1.7, 0.2, 1.6); leaf(k.group([s * 5, 0.5, 3.4]), ["#6aa552", "#3c7446"], 7, 0.4, 1.9, 0, 0.3); }
  } },
  temple: { ppm: 24, view: [20, 15, 3], build: (k) => { // Bindhyabasini: white shikhara on a stepped plinth
    for (let i = 0; i < 4; i++) k.box(i % 2 ? "#c2b3a4" : "#a5968c", [13 - i * 1.6, 0.4, 7 - i], [0, 0.2 + i * 0.4, 0], [0, 0, 0], 0.03);
    k.box("#eaf4e4", [4, 2.6, 3], [0, 2.9, 0]); k.box("#8a2f2a", [1.2, 1.8, 0.1], [0, 2.5, 1.55]); k.torus("#ffc21f", 0.7, 0.1, [0, 3.45, 1.55]);
    for (let i = 0; i < 6; i++) k.box(i % 2 ? "#d3ddcf" : "#eaf4e4", [3.5 - i * 0.42, 0.9, 2.7 - i * 0.32], [0, 4.6 + i * 0.85, 0], [0, 0, 0], 0.18);
    k.ball("#ffd34d", 0.5, [0, 9.75, 0], [1.2, 0.7, 1.2]); k.cone("#ffc21f", 0.25, 1, [0, 10.4, 0]); k.limb("#7a4a24", [0.9, 9, 0], [0.9, 12, 0], 0.05); k.box("#e2333a", [1.3, 0.7, 0.04], [1.6, 11.6, 0]);
    for (const x of [-4.4, 4.4]) { k.box("#eaf4e4", [1.7, 1.6, 1.7], [x, 2, 0.6]); k.add(new THREE.ConeGeometry(1.5, 1.4, 4), "#b5502c", [x, 3.5, 0.6], [0, Math.PI / 4, 0]); k.cone("#ffd34d", 0.15, 0.6, [x, 4.4, 0.6]); }
    for (let i = 0; i < 15; i++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.16, [-2.1 + i * 0.3, 4.15 - Math.sin((i / 14) * Math.PI) * 0.45, 1.7]);
  } },
  viewpoint: { ppm: 26, view: [16, 15, 3], build: (k) => { // Sarangkot tower, with a glider ready to go
    for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) k.limb("#8a5a34", [x * 1.15, 0, z], [x, 6, z], 0.14);
    for (const y of [1.6, 3.6]) { k.limb("#b77a3a", [-1.6, y, 1], [1.6, y + 1.6, 1], 0.07); k.limb("#b77a3a", [1.6, y, 1], [-1.6, y + 1.6, 1], 0.07); }
    k.box("#b77a3a", [4.2, 0.3, 3], [0, 6, 0]); for (let i = 0; i < 8; i++) k.limb("#ffffff", [-2 + i * 0.57, 6.1, 1.45], [-2 + i * 0.57, 7, 1.45], 0.05); k.limb("#e2333a", [-2, 7, 1.45], [2, 7, 1.45], 0.07);
    for (const x of [-1.8, 1.8]) k.limb("#8a5a34", [x, 6, 0], [x, 8.4, 0], 0.09); k.add(new THREE.ConeGeometry(3.4, 1.6, 4), "#c2562f", [0, 9.1, 0], [0, Math.PI / 4, 0]);
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.18 + (i / 8) * 0.64); k.ball(["#e2333a", "#ffc21f"][i % 2], 0.62, [4.6 + Math.cos(a) * 3, 8.6 + Math.sin(a) * 2.2, 0.5], [1, 0.45, 0.8], [0, 0, a - Math.PI / 2]); k.limb("#fff4e2", [4.6 + Math.cos(a) * 3, 8.6 + Math.sin(a) * 2.2, 0.5], [4.6, 6.4, 0.5], 0.012); }
    k.ball("#e02435", 0.26, [4.6, 6.4, 0.5]); k.box("#2456c9", [0.5, 0.7, 0.4], [4.6, 5.85, 0.5], [0, 0, 0], 0.15); for (const x of [-1, 1]) k.limb("#2b2f4a", [4.6 + x * 0.14, 5.5, 0.5], [4.6 + x * 0.2, 4.9, 0.9], 0.1);
  } },
  cafe: { ppm: 40, build: (k) => { // Lakeside café
    k.box("#1f8f9a", [3.8, 3, 2], [0, 1.5, -0.5]); k.box("#ffd98a", [2.5, 1.5, 0.1], [-0.4, 1.1, 0.52]); k.box("#5a3320", [0.8, 1.9, 0.1], [1.35, 0.95, 0.54]);
    for (let i = 0; i < 9; i++) k.box(i % 2 ? "#fff4e2" : "#ff8a3d", [0.45, 0.1, 1], [-1.8 + i * 0.45, 2.15, 1], [0.4, 0, 0], 0.02);
    k.sign(3.4, 0.62, [0, 2.75, 0.56], "#2a1540");
    for (const x of [-1.2, 0.3]) { k.cyl("#ffffff", 0.36, 0.36, 0.06, [x, 0.75, 1.7]); k.limb("#5a3320", [x, 0, 1.7], [x, 0.75, 1.7], 0.05); k.cone(x < 0 ? "#e2333a" : "#ffc21f", 0.85, 0.45, [x, 2, 1.7]); k.limb("#fff4e2", [x, 0.8, 1.7], [x, 1.9, 1.7], 0.03); }
    for (let i = 0; i < 12; i++) k.ball(["#ffe27a", "#ff7ab8", "#7fe3ff"][i % 3], 0.07, [-1.9 + i * 0.345, 3.1 - (i % 3) * 0.06, 0.6]);
  } },
  hotel: { ppm: 36, view: [7, 9, 1.4], build: (k) => {
    k.box("#f2c3a0", [4.2, 6, 2.4], [0, 3, -0.6]); k.box("#b5553a", [4.4, 0.35, 2.6], [0, 6.1, -0.6]);
    for (const y of [2.6, 4.5]) { for (const x of [-1.3, 0, 1.3]) { k.box("#5a3320", [0.85, 1.05, 0.08], [x, y, 0.62]); k.box("#ffe08a", [0.62, 0.82, 0.06], [x, y, 0.67]); } k.box("#ffffff", [4.1, 0.12, 0.5], [0, y - 0.68, 0.8]); for (let i = 0; i < 11; i++) k.limb("#ffffff", [-1.95 + i * 0.39, y - 0.65, 1], [-1.95 + i * 0.39, y - 0.3, 1], 0.025); }
    k.box("#5a3320", [1.56, 1.52, 0.08], [0, 0.76, 0.6]); k.box("#ffe08a", [1.3, 1.3, 0.06], [0, 0.68, 0.64]); k.box("#5a3320", [0.07, 1.3, 0.06], [0, 0.68, 0.69]);
    for (let i = 0; i < 6; i++) k.box(i % 2 ? "#ffffff" : "#e2333a", [0.34, 0.26, 0.5], [-0.85 + i * 0.34, 1.62, 0.9], [0.35, 0, 0], 0.03); // awning
    for (const x of [-1.5, 1.5]) { k.box("#5a3320", [0.9, 0.9, 0.08], [x, 0.95, 0.62]); k.box("#ffe08a", [0.72, 0.72, 0.06], [x, 0.95, 0.67]); k.cyl("#b5553a", 0.2, 0.14, 0.3, [x, 0.15, 0.95]); leaf(k.group([x, 0.3, 0.95]), ["#3f9a4a", "#58b552"], 6, 0.16, 0.18, 0.05, 0.3); }
    for (const y of [2.6, 4.5]) for (const x of [-1.6, 0.7, 1.7]) leaf(k.group([x, y - 0.35, 1.05]), ["#3f9a4a", "#ff6d92", "#58b552"], 5, 0.1, 0.16, 0, 0.16); // flower pots on the rail
    k.cyl("#2a2136", 0.45, 0.45, 0.8, [1.2, 6.6, -0.8]); k.limb("#c4ccdf", [-1.4, 6.2, -0.5], [-1.4, 7.1, -0.5], 0.03); k.box("#5f7fae", [1.1, 0.08, 0.6], [-0.4, 6.5, -0.6], [0.5, 0, 0]); // water tank, aerial, solar panel
    k.sign(3.3, 0.6, [0, 5.65, 0.66], "#1f55a8");
  } },
};

/** The brown tourist sign announcing each famous place. */
PROPS.board = { ppm: 46, build: (k) => {
  for (const x of [-1.1, 1.1]) k.limb("#c4ccdf", [x, 0, 0], [x, 3, 0], 0.07);
  k.box("#1a0f2b", [3.5, 1.5, 0.08], [0, 3.1, 0], [0, 0, 0], 0.08);
  k.sign(3.36, 1.36, [0, 3.1, 0.07], "#7a3f1c", "#fff4e2");
} };
