import { Kit, text } from "./kit";

const glass = "#5fb4e6", tyre = "#241c33";
const wheels = (k: Kit, x: number, z: number[], r: number, w = 0.24) => {
  for (const s of [-1, 1]) for (const d of z) { k.cyl(tyre, r, r, w, [s * x, r, d], [0, 0, Math.PI / 2]); k.cyl("#c4ccdf", r * 0.45, r * 0.45, w + 0.04, [s * x, r, d], [0, 0, Math.PI / 2]); }
};
const lamps = (k: Kit, x: number, y: number, z: number, color: string, r = 0.11) => { for (const s of [-1, 1]) k.ball(color, r, [s * x, y, z], [1, 1, 0.5]); };

/** Each builder faces the camera at +z; `front` shows oncoming vehicles. */
export const VEHICLES: Record<string, { ppm: number; build: (k: Kit, front: boolean) => void }> = {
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
        k.panel(1.1, 0.24, [0, 2.0, 2.36], (c, w, h) => { c.fillStyle = "#e2333a"; c.fillRect(0, 0, w, h); text(c, "लेकसाइड", w / 2, h * 0.55, h * 0.72, "#fff"); });
      } else {
        lamps(k, 0.82, 1.0, 2.31, "#ff2a2a", 0.1);
        k.limb("#3a3450", [0, 1.3, 2.33], [0, 0.6, 2.33], 0.02);
        k.box(SKINNY, [0.24, 0.24, 0.2], [1.02, 1.95, 1.2]); // the conductor, leaning out
        k.box("#2fa36b", [0.26, 0.5, 0.26], [1.08, 1.55, 1.2], [0, 0, -0.2], 0.08);
      }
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
          text(c, "फेरि भेटौंला", w / 2, h * 0.24, 62, "#ffe28a", w - 90);
          // Eyes, to ward off bad luck.
          for (const s of [-1, 1]) { const x = w / 2 + s * 58; c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, h * 0.5, 46, 26, 0, 0, 7); c.fill(); c.fillStyle = "#1a0f2b"; c.beginPath(); c.arc(x + s * 8, h * 0.5, 18, 0, 7); c.fill(); }
          text(c, "HORN PLEASE", w / 2, h * 0.78, 50, "#fff", w - 90);
        });
        for (let i = -4; i <= 4; i++) k.cone(i % 2 ? "#ffc21f" : "#2f7de0", 0.1, 0.24, [i * 0.27, 0.72, 3.4], [Math.PI, 0, 0]);
        for (let i = 0; i < 6; i++) k.ball(["#d8c79a", "#c9b27c"][i % 2], 0.5, [-0.8 + (i % 3) * 0.8, 2.75 + (i > 2 ? 0.3 : 0), 2.2 - (i > 2 ? 0.9 : 0)], [1, 0.6, 1]);
        lamps(k, 1.0, 0.85, 3.45, "#ff2a2a", 0.13);
      } else {
        k.box("#1d8f63", [2.4, 1.9, 4.4], [0, 1.9, -0.8], [0, 0, 0], 0.06);
        k.box("#f2701b", [2.3, 1.9, 1.5], [0, 1.6, 2.3], [0, 0, 0], 0.14);
        k.box(glass, [1.9, 0.62, 0.1], [0, 1.95, 3.03], [0, 0, 0], 0.08);
        k.panel(2.2, 0.5, [0, 2.78, 3.0], (c, w, h) => { c.fillStyle = "#c81f3a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#ffc21f"; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); text(c, "सडकको राजा", w / 2, h * 0.55, 66, "#ffe28a"); });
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
      k.panel(1.2, 0.26, [0, 0.62, 1.33], (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); text(c, "सफा टेम्पो", w / 2, h * 0.55, h * 0.72, "#1d7a45"); });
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
      k.panel(0.52, 0.16, [0, 1.6, 0.13], (c, w, h) => { c.fillStyle = "#ffc21f"; c.fillRect(0, 0, w, h); text(c, "TAXI", w / 2, h * 0.56, h * 0.9, "#1a0f2b"); });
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

const leaf = (k: Kit, colors: string[], n: number, r: number, spread: number, y: number, h: number) => {
  for (let i = 0; i < n; i++) { const a = i * 2.4; const d = spread * Math.sqrt((i + 0.5) / n); k.ball(colors[i % colors.length], r * (0.8 + ((i * 7) % 5) * 0.1), [Math.cos(a) * d, y + ((i * 5) % 7) / 7 * h, Math.sin(a) * d * 0.6]); }
};

export const PROPS: Record<string, { ppm: number; build: (k: Kit) => void }> = {
  tree: { ppm: 42, build: (k) => { // chautari: a pipal on a stone resting platform
    k.box("#9a8fa8", [3.4, 0.5, 1.8], [0, 0.25, 0], [0, 0, 0], 0.08); k.box("#b7adc0", [2.6, 0.34, 1.4], [0, 0.62, 0], [0, 0, 0], 0.08);
    k.limb("#6b4630", [0, 0.7, 0], [0.1, 3, 0], 0.26); k.limb("#6b4630", [0, 2.1, 0], [1, 3.3, 0], 0.13); k.limb("#6b4630", [0, 2.2, 0], [-0.9, 3.4, 0], 0.13);
    leaf(k, ["#2f8f4a", "#3fae58", "#1f6f48"], 16, 0.72, 1.6, 3.3, 1.8);
    k.box("#e2333a", [0.6, 0.12, 0.6], [0, 1.4, 0]);
  } },
  bamboo: { ppm: 42, build: (k) => { for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.2, t = (i - 4) * 0.28; k.limb(i % 2 ? "#7fae3c" : "#94c24a", [x, 0, (i % 3) * 0.15], [x + t, 4.2 - Math.abs(i - 4) * 0.25, 0], 0.06); for (let j = 0; j < 4; j++) k.ball(["#4f9a3a", "#6cb845"][j % 2], 0.26, [x + t * (0.55 + j * 0.16), 2.4 + j * 0.55 - Math.abs(i - 4) * 0.15, 0.1], [1.6, 0.4, 0.7], [0, 0, (i % 2 ? 1 : -1) * 0.7]); } } },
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
  sign: { ppm: 60, build: (k) => { k.limb("#c4ccdf", [0, 0, 0], [0, 1.9, 0], 0.05); k.box("#1a0f2b", [1.5, 0.95, 0.06], [0, 2.1, 0], [0, 0, 0.03], 0.05); k.panel(1.4, 0.86, [0, 2.1, 0.06], (c, w, h) => { c.fillStyle = "#ffc21f"; c.fillRect(0, 0, w, h); c.strokeStyle = "#1a0f2b"; c.lineWidth = 12; c.strokeRect(16, 16, w - 32, h - 32); text(c, "बिस्तारै", w / 2, h * 0.36, 120, "#1a0f2b"); text(c, "जानुहोस्", w / 2, h * 0.72, 88, "#c81f2b"); }, [0, 0, 0.03]); } },
  shop: { ppm: 46, build: (k) => { // chiya pasal
    k.box("#b5553a", [3.6, 2.3, 1.8], [0, 1.15, -0.5], [0, 0, 0], 0.05);
    k.box("#3a2234", [2.5, 1.2, 0.1], [0, 1.25, 0.42]);
    k.box("#d98b2b", [3.0, 0.8, 0.5], [0, 0.4, 0.75], [0, 0, 0], 0.05);
    k.box("#8f97ad", [4.1, 0.12, 2.6], [0, 2.75, 0.05], [0.16, 0, 0]);
    for (let i = 0; i < 8; i++) k.box(i % 2 ? "#ffffff" : "#e2333a", [0.48, 0.34, 0.06], [-1.7 + i * 0.485, 2.12, 1.05], [0.25, 0, 0], 0.03);
    k.panel(2.9, 0.56, [0, 2.55, 1.38], (c, w, h) => { c.fillStyle = "#1f55a8"; c.fillRect(0, 0, w, h); c.strokeStyle = "#ffc21f"; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); text(c, "चिया पसल", w / 2, h * 0.55, 72, "#fff"); });
    k.cyl("#d9dde8", 0.17, 0.22, 0.28, [-0.9, 0.96, 0.75]); k.limb("#d9dde8", [-0.72, 0.95, 0.75], [-0.52, 1.1, 0.75], 0.04);
    for (let i = 0; i < 4; i++) { k.cyl("#e08a3a", 0.08, 0.06, 0.18, [0.1 + i * 0.26, 0.9, 0.85]); }
    k.ball(SKINNY, 0.25, [0.35, 1.5, 0.5]); k.cyl("#e8475c", 0.18, 0.23, 0.16, [0.35, 1.74, 0.5], [0, 0, -0.12]); k.box("#ffffff", [0.5, 0.4, 0.2], [0.35, 1.1, 0.46], [0, 0, 0], 0.1);
    for (const s of [-1, 1]) k.ball("#1a0f2b", 0.035, [0.35 + s * 0.09, 1.53, 0.74]);
    k.box(HAIR2, [0.22, 0.05, 0.05], [0.35, 1.42, 0.74]);
  } },
  barrier: { ppm: 60, build: (k) => { for (const x of [-0.75, 0.75]) { k.limb("#c4ccdf", [x, 0, 0.25], [x, 1, 0], 0.045); k.limb("#c4ccdf", [x, 0, -0.25], [x, 1, 0], 0.045); } for (const y of [0.85, 0.5]) for (let i = 0; i < 6; i++) k.box(i % 2 ? "#ffffff" : "#e2333a", [0.33, 0.24, 0.08], [-0.82 + i * 0.328, y, 0.08], [0, 0, 0], 0.02); k.ball("#2f7bff", 0.12, [-0.7, 1.12, 0]); k.ball("#ff2338", 0.12, [0.7, 1.12, 0]); } },
  gate: { ppm: 34, build: (k) => { for (const x of [-6.4, 6.4]) { k.limb("#b77a3a", [x, 0, 0], [x, 5.4, 0], 0.16); leaf(k.group([x, 0, 0]), ["#ff8a1f", "#ffd34d"], 14, 0.17, 0.25, 0.5, 5); } k.panel(12.8, 1.5, [0, 5.2, 0.1], (c, w, h) => { c.fillStyle = "#c81f3a"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffc21f"; c.fillRect(0, 0, w, 5); c.fillRect(0, h - 5, w, 5); text(c, "समाप्त  ·  FINISH", w / 2, h * 0.55, h * 0.66, "#fff"); }); for (let i = 0; i < 33; i++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.17, [-6.4 + i * 0.4, 4.3 - Math.abs(Math.sin((i / 32) * Math.PI * 4)) * 0.35, 0.1]); } },
  pine: { ppm: 40, build: (k) => { k.limb("#5f4030", [0, 0, 0], [0, 2, 0], 0.16); ["#1f5f48", "#28704f", "#328058", "#3f9060"].forEach((c, i) => k.cone(c, 1.35 - i * 0.27, 1.7, [0, 1.75 + i * 0.95, 0])); } },
  house: { ppm: 42, build: (k) => { // village house: whitewash, red clay band, slate roof
    k.box("#fbeedd", [3.6, 3.1, 2.4], [0, 1.55, -0.6], [0, 0, 0], 0.04); k.box("#c2562f", [3.64, 1.0, 2.44], [0, 0.5, -0.6], [0, 0, 0], 0.03);
    for (const s of [-1, 1]) k.box("#7c8296", [2.6, 0.16, 3.1], [s * 1.08, 3.62, -0.6], [0, 0, -s * 0.5], 0.03);
    k.box("#fbeedd", [1.7, 0.9, 2.2], [0, 3.3, -0.6]);
    for (const x of [-1.1, 0, 1.1]) { k.box("#5a3320", [0.68, 0.82, 0.08], [x, 2.2, 0.62]); k.box("#ffd27a", [0.44, 0.56, 0.06], [x, 2.2, 0.67]); k.box("#5a3320", [0.05, 0.6, 0.05], [x, 2.2, 0.72], [0, 0, 0], 0.01); }
    k.box("#5a3320", [0.8, 1.4, 0.08], [0, 0.7, 0.66]);
    for (let i = 0; i < 9; i++) k.ball(i % 2 ? "#ffc21f" : "#e8a020", 0.11, [-1.6 + i * 0.4, 2.85 - (i % 2) * 0.1, 0.68], [0.7, 1.5, 0.7]); // maize drying
  } },
  checkpost: { ppm: 52, build: (k) => {
    k.box("#f4f6ff", [1.7, 2.2, 1.5], [0, 1.1, 0], [0, 0, 0], 0.05); k.box("#1f55d6", [1.74, 0.5, 1.54], [0, 0.6, 0], [0, 0, 0], 0.04); k.box("#1f55d6", [2.1, 0.16, 1.9], [0, 2.3, 0.05]);
    k.box("#2a2340", [1.1, 0.6, 0.08], [0, 1.45, 0.76]); k.ball("#ff2338", 0.14, [-0.35, 2.5, 0.3]); k.ball("#2f7bff", 0.14, [0.35, 2.5, 0.3]);
    k.panel(1.6, 0.42, [0, 2.02, 0.98], (c, w, h) => { c.fillStyle = "#1f55d6"; c.fillRect(0, 0, w, h); text(c, "प्रहरी चौकी", w / 2, h * 0.55, 80, "#fff"); });
  } },
  stupa: { ppm: 11, build: (k) => { // the hilltop peace pagoda above the lake
    k.cyl("#f6eee6", 9, 9.6, 2, [0, 1, 0]); k.cyl("#ffffff", 7, 7.4, 2.4, [0, 3, 0]); k.ball("#ffffff", 5.2, [0, 5.4, 0], [1, 0.95, 1]);
    k.box("#ffd34d", [2, 1.6, 2], [0, 10.6, 0]); for (let i = 0; i < 5; i++) k.cyl("#ffc21f", 1 - i * 0.16, 1.15 - i * 0.16, 0.8, [0, 11.8 + i * 0.85, 0]); k.box("#ffb52e", [1.6, 2.6, 0.5], [0, 5.6, 5]);
  } },
};
