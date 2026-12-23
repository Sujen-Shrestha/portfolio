/** Scenery that belongs to one map only. Each set becomes its own sheet, downloaded with that map. */
import * as THREE from "three";
import type { Kit, V3 } from "./kit";
import { leaf } from "./things";

type Prop = { ppm: number; view?: [number, number, number]; build: (k: Kit) => void };
const FLAG = ["#2f6fe0", "#ffffff", "#e2333a", "#23a35c", "#ffc21f"], GREEN = ["#2f8f4a", "#3fae58", "#1f6f48"], SKIN = "#d29562";
const turn = Math.PI / 4;
/** A four-sided pagoda roof with a gilt edge. */
const roof = (k: Kit, w: number, h: number, x: number, y: number, z = 0, color = "#a5482c", trim = "#ffd34d") => { k.add(new THREE.ConeGeometry(w, h, 4), color, [x, y, z], [0, turn, 0]); k.box(trim, [w * 1.42, 0.14, w * 1.42], [x, y - h / 2, z], [0, 0, 0], 0.03); };
/** Prayer flags on a sagging line. */
const line = (k: Kit, a: V3, b: V3, n: number, sag: number, size = 0.4) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.box(FLAG[i % 5], [size * 0.8, size, 0.04], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t], [0, 0, 0], 0.01); } };
const boulder = (k: Kit, color: string, r: number, p: V3, n: number, s: V3 = [1.2, 0.9, 0.9]) => k.add(new THREE.DodecahedronGeometry(r, 0), color, p, [n * 1.3, n * 0.7, n * 0.4], s);
const windows = (k: Kit, xs: number[], ys: number[], z: number, w: number, h: number, frame: string, lit = "#ffd98a") => { for (const y of ys) for (const x of xs) { k.box(frame, [w, h, 0.08], [x, y, z]); k.box(lit, [w * 0.66, h * 0.72, 0.06], [x, y, z + 0.05]); k.box(frame, [0.05, h * 0.8, 0.05], [x, y, z + 0.1], [0, 0, 0], 0.01); } };

/** The watching eyes above a stupa's dome. */
const eyes = (k: Kit, w: number, h: number, p: V3) => k.panel(w, h, p, (c, cw, ch) => {
  c.fillStyle = "#ffcf4a"; c.fillRect(0, 0, cw, ch); c.lineCap = "round";
  for (const s of [-1, 1]) {
    const x = cw / 2 + s * cw * 0.23, y = ch * 0.45;
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x, y, cw * 0.17, ch * 0.12, 0, 0, 7); c.fill();
    c.fillStyle = "#2456c9"; c.beginPath(); c.arc(x, y, ch * 0.1, 0, 7); c.fill(); c.fillStyle = "#1a0f2b"; c.beginPath(); c.arc(x, y, ch * 0.05, 0, 7); c.fill();
    c.strokeStyle = "#1a0f2b"; c.lineWidth = ch * 0.045; c.beginPath(); c.ellipse(x, y, cw * 0.18, ch * 0.13, 0, Math.PI, 0); c.stroke();
    c.strokeStyle = "#c81f3a"; c.beginPath(); c.ellipse(x, y - ch * 0.06, cw * 0.2, ch * 0.2, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
  }
  c.strokeStyle = "#c81f3a"; c.lineWidth = ch * 0.05; c.beginPath(); c.arc(cw / 2, ch * 0.72, ch * 0.08, Math.PI, 0.6); c.quadraticCurveTo(cw / 2 - 4, ch * 0.92, cw / 2 + cw * 0.06, ch * 0.92); c.stroke(); // the numeral one, for unity
  c.beginPath(); c.arc(cw / 2, ch * 0.2, ch * 0.03, 0, 7); c.stroke();
});
/** Dome, eyes and thirteen gilt steps; y is the foot of the dome. */
const stupa = (k: Kit, r: number, y: number, round: boolean) => {
  k.ball("#e4f6e0", r, [0, y, 0], [1, 0.86, 1]);
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + i * 0.095); k.ball("#e8a83a", r * 0.055, [Math.cos(a) * r * 0.72, y + r * 0.52, Math.sin(a) * r * 0.75], [1, 1.8, 0.6]); } // saffron arcs
  const top = y + r * 0.86, w = r * 0.62;
  k.box("#ffcf4a", [w, w * 0.8, w], [0, top + w * 0.3, 0], [0, 0, 0], 0.06); eyes(k, w * 0.98, w * 0.78, [0, top + w * 0.3, w * 0.53]);
  k.box("#c81f3a", [w * 1.16, w * 0.12, w * 1.16], [0, top + w * 0.74, 0], [0, 0, 0], 0.03);
  for (let i = 0; i < 13; i++) { const s = w * (0.98 - i * 0.062), h = w * 0.13, at: V3 = [0, top + w * 0.86 + i * h, 0]; if (round) k.cyl(i % 2 ? "#ffe28a" : "#e8a520", s * 0.44, s * 0.5, h, at); else k.box(i % 2 ? "#ffe28a" : "#e8a520", [s, h, s], at, [0, 0, 0], 0.02); }
  const tip = top + w * 2.6;
  k.cyl("#ffd34d", w * 0.34, w * 0.42, w * 0.14, [0, tip, 0]); k.cone("#ffe28a", w * 0.13, w * 0.5, [0, tip + w * 0.3, 0]);
  return tip;
};

const rock: Prop = { ppm: 40, build: (k) => { ["#8d8478", "#a39a88", "#766e68", "#b0a692"].forEach((c, i) => boulder(k, c, 0.95 - i * 0.14, [-1.1 + i * 0.85, 0.55 + (i % 2) * 0.25, (i % 2) * 0.4], i + 1)); leaf(k, GREEN, 6, 0.25, 1.6, 0.25, 0.5); } };
/** Tells which way each arm of a fork goes. */
const splitboard: Prop = { ppm: 50, view: [9, 6, 1.2], build: (k) => {
  for (const x of [-2.6, 2.6]) k.limb("#8f97ad", [x, 0, 0], [x, 4.3, 0], 0.11);
  k.box("#fff4e2", [6.6, 2.1, 0.12], [0, 3.4, 0], [0, 0, 0], 0.1);
  for (const [s, c] of [[-1, "#b5452f"], [1, "#1d6b46"]] as const) {
    k.box(c, [3.1, 1.86, 0.1], [s * 1.6, 3.4, 0.06], [0, 0, 0], 0.08); k.mark(2.8, 0.8, [s * 1.6, 3.86, 0.14]);
    k.limb("#ffd34d", [s * 1, 3, 0.18], [s * 2.3, 3, 0.18], 0.09); k.limb("#ffd34d", [s * 2.3, 3, 0.18], [s * 1.9, 3.3, 0.18], 0.09); k.limb("#ffd34d", [s * 2.3, 3, 0.18], [s * 1.9, 2.7, 0.18], 0.09);
  }
} };
/** One rock from a landslide. */
const boulderProp: Prop = { ppm: 60, build: (k) => { boulder(k, "#9a8a78", 0.85, [0, 0.62, 0], 2, [1.15, 0.95, 0.9]); boulder(k, "#b3a18a", 0.42, [0.75, 0.3, 0.45], 3); boulder(k, "#7d6e60", 0.34, [-0.8, 0.24, 0.5], 4); for (let i = 0; i < 5; i++) k.ball("#a87a58", 0.12, [-0.9 + i * 0.45, 0.08, 0.75], [1.6, 0.6, 1]); } };

const KATHMANDU: Record<string, Prop> = {
  splitboard,
  monkey: { ppm: 74, build: (k0) => { // the hill's own residents
    const k = k0.group([0, 0, 0], [0, 0.35, 0]), c = "#a8794a", f = "#e0a583";
    k.box("#b8ab9c", [1.7, 0.6, 0.9], [0, 0.3, 0], [0, 0, 0], 0.08);
    for (const [x, s] of [[-0.35, 1], [0.5, 0.62]] as const) { const m = k.group([x, 0.6, 0], [0, 0, 0], s); m.ball(c, 0.34, [0, 0.34, 0], [0.9, 1.1, 0.85]); m.ball("#d9b48a", 0.22, [0, 0.32, 0.2], [0.9, 1.1, 0.6]); m.ball(c, 0.25, [0, 0.86, 0.06]); m.ball(f, 0.17, [0, 0.83, 0.2], [1, 1, 0.6]); for (const d of [-1, 1]) { m.ball(f, 0.08, [d * 0.25, 0.88, 0.04]); m.ball("#1a0f2b", 0.032, [d * 0.07, 0.88, 0.31]); m.limb(c, [d * 0.27, 0.5, 0.1], [d * 0.2, 0.2, 0.36], 0.075); m.limb(c, [d * 0.2, 0.14, 0.1], [d * 0.3, 0.06, 0.4], 0.09); } }
    k.limb(c, [-0.68, 0.7, -0.1], [-1.05, 0.35, 0], 0.05); k.limb(c, [-1.05, 0.35, 0], [-1.0, 0.02, 0.1], 0.045); k.limb("#ffd34d", [-0.42, 0.92, 0.42], [-0.22, 0.98, 0.42], 0.06);
  } },
  stall: { ppm: 46, build: (k) => { // marigold garlands, butter lamps
    for (const x of [-1.6, 1.6]) for (const z of [-0.7, 0.8]) k.limb("#8a5a34", [x, 0, z], [x, 2.5, z], 0.07); for (let i = 0; i < 7; i++) k.box(i % 2 ? "#e2333a" : "#fff4e2", [0.52, 0.08, 2], [-1.56 + i * 0.52, 2.62, 0.05], [0.16, 0, 0], 0.02);
    k.box("#8a4a2a", [3.4, 0.9, 1], [0, 0.45, 0.35], [0, 0, 0], 0.05); for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) k.ball(i % 2 ? "#ff8a1f" : "#ffd34d", 0.1, [-1.4 + i * 0.47, 2.25 - j * 0.17, 0.85]);
    for (let i = 0; i < 8; i++) { k.cyl("#e8a520", 0.08, 0.05, 0.12, [-1.4 + i * 0.4, 0.97, 0.65]); k.cone("#ffe28a", 0.05, 0.16, [-1.4 + i * 0.4, 1.1, 0.65]); } k.ball(SKIN, 0.23, [0.3, 1.5, -0.1]); k.box("#c81f3a", [0.5, 0.5, 0.3], [0.3, 1.08, -0.1], [0, 0, 0], 0.12); k.ball("#1c1420", 0.22, [0.3, 1.58, -0.16]);
  } },
  gumba: { ppm: 36, view: [8, 10, 1.4], build: (k) => { // monastery gatehouse
    k.box("#a83a2a", [5, 3.2, 2.4], [0, 1.6, -0.6], [0, 0, 0], 0.04); k.box("#f0e0c0", [5.04, 0.3, 2.44], [0, 3.1, -0.6]); k.box("#e8a520", [1.8, 2.3, 0.1], [0, 1.15, 0.64]); k.box("#6b1f18", [1.4, 2, 0.1], [0, 1, 0.7]); windows(k, [-1.7, 1.7], [1.7], 0.66, 0.9, 1.1, "#2f5a9a");
    k.sign(3.2, 0.5, [0, 2.72, 0.72], "#8a1f3a", "#ffd34d"); roof(k, 4, 1.4, 0, 4, -0.6, "#e0a02a", "#ffe28a"); k.box("#a83a2a", [2.4, 1.1, 1.6], [0, 4.9, -0.6]); windows(k, [-0.6, 0.6], [4.95], 0.22, 0.5, 0.6, "#2f5a9a"); roof(k, 2.4, 1.3, 0, 6, -0.6, "#e0a02a", "#ffe28a"); k.cone("#ffe28a", 0.2, 0.9, [0, 7, -0.6]); k.torus("#ffd34d", 0.34, 0.06, [0, 3.65, 1]);
  } },
  newar: { ppm: 38, view: [7, 10, 1.4], build: (k) => { // brick, carved windows, tiled eaves on struts
    k.box("#a8482f", [4.3, 5.8, 2.4], [0, 2.9, -0.6], [0, 0, 0], 0.03); for (const y of [2.05, 4.0]) k.box("#5a3320", [4.4, 0.18, 2.5], [0, y, -0.6], [0, 0, 0], 0.02);
    k.box("#3a2018", [1.5, 1.5, 0.1], [-0.9, 0.85, 0.62]); for (const x of [-1.6, -0.9, -0.2]) k.limb("#6b3a20", [x, 0, 0.72], [x, 1.6, 0.72], 0.08); k.box("#2f7a4a", [1, 1.5, 0.1], [1.2, 0.8, 0.62]);
    windows(k, [-1.4, 0, 1.4], [3.05], 0.62, 0.86, 1, "#4a2614"); k.box("#4a2614", [3, 1.15, 0.5], [0, 4.85, 0.7], [-0.12, 0, 0], 0.04); for (let i = 0; i < 5; i++) k.box("#ffcf7a", [0.36, 0.7, 0.06], [-1.12 + i * 0.56, 4.88, 0.98], [-0.12, 0, 0], 0.02);
    for (const x of [-2, -0.7, 0.7, 2]) k.limb("#6b3a20", [x, 5.2, 0.6], [x, 5.8, 1.2], 0.07);
    k.box("#8f3f28", [5.2, 0.2, 2.3], [0, 6.3, 0.35], [0.5, 0, 0], 0.03); for (let i = 0; i < 9; i++) k.limb("#b5553a", [-2.3 + i * 0.575, 5.85, 1.35], [-2.3 + i * 0.575, 6.8, -0.4], 0.07);
    for (let i = 0; i < 5; i++) k.ball(["#e2333a", "#ffc21f"][i % 2], 0.13, [-1.6 + i * 0.8, 3.75, 0.8], [0.8, 1.5, 0.8]);
  } },
  block: { ppm: 36, view: [7, 11.5, 1.4], build: (k) => { // concrete home, shop below, tanks and stray rods on top
    k.box("#e9b98a", [4.2, 8, 2.4], [0, 4, -0.6], [0, 0, 0], 0.03); k.box("#c96f5a", [1.2, 8, 2.44], [1.5, 4, -0.6], [0, 0, 0], 0.02);
    for (const y of [2.3, 4.3, 6.3]) { k.box("#f7e6cf", [4.6, 0.16, 3], [0, y, -0.3], [0, 0, 0], 0.02); for (let i = 0; i < 9; i++) k.limb("#5a4a5a", [-2.1 + i * 0.4, y, 1.1], [-2.1 + i * 0.4, y + 0.55, 1.1], 0.025); k.limb("#5a4a5a", [-2.1, y + 0.55, 1.1], [1.1, y + 0.55, 1.1], 0.04); }
    windows(k, [-1.2, 0.1], [3.4, 5.4, 7.2], 0.62, 0.9, 1.1, "#5a3a30");
    k.box("#3a2a44", [3.2, 1.5, 0.1], [-0.2, 0.85, 0.62]); for (let i = 0; i < 6; i++) k.box(["#e2333a", "#ffc21f", "#2f7de0"][i % 3], [0.34, 0.5, 0.1], [-1.4 + i * 0.48, 0.5 + (i % 2) * 0.5, 0.72]);
    k.sign(3.8, 0.56, [0, 1.92, 1.25], "#8a1f3a", "#ffc21f");
    for (const x of [-1.3, 0.2]) k.cyl("#23202e", 0.42, 0.42, 0.9, [x, 8.6, -0.4]); for (const x of [1.2, 1.5, 1.9]) k.limb("#9a5a3a", [x, 8, -0.4], [x + 0.06, 9.1, -0.4], 0.03); line(k, [-2, 8.7, 0.6], [2, 9, 0.6], 11, 0.35, 0.3);
  } },
  pole: { ppm: 38, view: [7, 10, 1.2], build: (k) => { // the wires themselves are strung by the game: see src/game/render/wires.ts
    k.limb("#8f8a90", [0, 0, 0], [0, 8.4, 0], 0.13); for (const y of [6.7, 7.4]) { k.box("#5a4a44", [2.1, 0.13, 0.13], [0, y, 0.1]); for (const x of [-0.92, -0.45, 0.5, 0.92]) k.cyl("#dfe6f2", 0.06, 0.08, 0.16, [x, y + 0.13, 0.1]); } k.box("#6f7480", [0.7, 0.9, 0.5], [0.05, 5.4, 0.25], [0, 0, 0], 0.08);
    for (let i = 0; i < 3; i++) k.torus("#1a1422", 0.3 + i * 0.06, 0.025, [0.1 - i * 0.07, 6.1 - i * 0.12, 0.35], [0, 0.2 * i, 0]);
    k.limb("#8f8a90", [0, 8.1, 0], [-1.5, 8.4, 0], 0.06); k.box("#5a5f70", [0.8, 0.14, 0.34], [-1.7, 8.36, 0], [0, 0, 0.06], 0.06); k.box("#ffdf9a", [0.62, 0.08, 0.28], [-1.7, 8.25, 0.03], [0, 0, 0.06], 0.03);
  } },
  swayambhu: { ppm: 21, view: [30, 28, 3], build: (k) => { // stupa on a wooded hilltop, long stair up the front
    k.ball("#5f8a4a", 12, [0, -1.2, -1], [1.05, 0.62, 0.7]); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) leaf(k.group([s * (4 + i * 1.7), 5 - i * 1.15, 1.5 + (i % 2)]), GREEN, 8, 0.85, 1.3, 0, 1.8);
    for (let i = 0; i < 13; i++) k.box(i % 2 ? "#d9cdbb" : "#b8ab9c", [2.4 - i * 0.05, 0.55, 0.7], [0, 0.2 + i * 0.5, 9.4 - i * 0.55], [0, 0, 0], 0.02);
    k.cyl("#e4dccb", 5.6, 6, 1, [0, 6.6, -0.6]); const g = k.group([0, 0, -0.6]); const tip = stupa(g, 4.3, 7.4, true);
    for (const x of [-6.2, 6.2]) { k.box("#e4f6e0", [1.5, 3, 1.5], [x, 7.2, 0]); k.cone("#e8dfcc", 0.95, 2.6, [x, 10, 0]); k.cone("#ffd34d", 0.22, 0.8, [x, 11.6, 0]); }
    line(k, [0, tip, 0.4], [-11, 5, 2.5], 20, 1.2, 0.5); line(k, [0, tip, 0.4], [11, 5, 2.5], 20, 1.2, 0.5);
  } },
  boudha: { ppm: 19, view: [36, 31, 4], build: (k) => { // the great mandala: three stepped terraces under a broad dome
    k.box("#e9e2d0", [31, 1.7, 15], [0, 0.85, 0], [0, 0, 0], 0.05); k.box("#f7f3e6", [26, 1.8, 12.6], [0, 2.5, 0], [0, 0, 0], 0.05); k.box("#e9e2d0", [21, 1.7, 10.4], [0, 4.2, 0], [0, 0, 0], 0.05); for (const [w, y, z] of [[31.3, 1.7, 15.2], [26.3, 3.4, 12.8], [21.3, 5.05, 10.6]]) k.box("#c9653a", [w, 0.2, z], [0, y, 0], [0, 0, 0], 0.02);
    for (let i = 0; i < 19; i++) if (Math.abs(i - 9) > 1) { k.box("#4a2614", [0.9, 1, 0.1], [-13.5 + i * 1.5, 0.85, 7.52]); k.cyl("#e8a520", 0.27, 0.27, 0.66, [-13.5 + i * 1.5, 0.85, 7.6]); } // prayer wheels
    for (let i = 0; i < 8; i++) k.box(i % 2 ? "#d9cdbb" : "#b8ab9c", [3, 0.6, 0.8], [0, 0.3 + i * 0.62, 10 - i * 0.6], [0, 0, 0], 0.02);
    k.cyl("#e4f6e0", 7.8, 8.1, 1, [0, 5.4, 0]); const tip = stupa(k, 7.2, 5.9, false);
    for (const s of [-1, 1]) { line(k, [0, tip, 1], [s * 15.5, 2.4, 7], 27, 1.6, 0.6); line(k, [0, tip - 1, 0], [s * 11, 5.4, 5], 20, 1.2, 0.5); }
  } },
  pashupati: { ppm: 24, view: [24, 19, 3], build: (k) => { // two gilt roofs, silver doors, ghats to the river
    for (let i = 0; i < 5; i++) k.box(i % 2 ? "#c9b8a4" : "#a8988a", [18 - i * 1.4, 0.42, 9 - i * 0.9], [0, 0.2 + i * 0.42, 0.6 - i * 0.2], [0, 0, 0], 0.03);
    k.box("#8f3528", [7.4, 3, 5], [0, 3.6, 0]); for (const x of [-2.4, 0, 2.4]) { k.box("#e8a520", [1.7, 2.4, 0.1], [x, 3.4, 2.55]); k.box("#dfe3ee", [1.1, 1.9, 0.1], [x, 3.25, 2.62]); }
    for (let i = 0; i < 8; i++) k.limb("#6b3a20", [-3.5 + i, 4.7, 2.5], [-3.9 + i * 1.12, 5.5, 3.4], 0.09);
    roof(k, 6.6, 2.7, 0, 6.7, 0, "#e0a02a", "#ffe28a"); k.box("#8f3528", [4, 1.5, 3], [0, 7.8, 0]); windows(k, [-1.2, 0, 1.2], [7.9], 1.55, 0.7, 0.8, "#4a2614"); roof(k, 4.1, 2.6, 0, 9.8, 0, "#e0a02a", "#ffe28a"); k.cone("#ffe28a", 0.45, 1.9, [0, 11.8, 0]);
    for (const s of [-1, 1]) { k.box("#f0e6d6", [1.9, 2, 1.9], [s * 7.2, 2.2, 1.4]); k.cone("#e4d6c2", 1.15, 1.9, [s * 7.2, 4.1, 1.4]); k.cone("#ffd34d", 0.16, 0.6, [s * 7.2, 5.3, 1.4]); leaf(k.group([s * 9.4, 0, -0.8]), GREEN, 13, 0.95, 1.5, 2, 3.2); }
    k.ball("#e0a02a", 0.7, [0, 2.7, 4], [1.4, 0.8, 0.8]); k.ball("#e0a02a", 0.4, [0.8, 3.2, 4.2]); // the golden bull
  } },
  buspark: { ppm: 24, view: [24, 11, 2.5], build: (k) => {
    k.box("#d9cdbb", [20, 4.6, 4], [0, 2.3, -2.4], [0, 0, 0], 0.03); k.box("#5a6a8a", [21, 0.4, 6.4], [0, 4.9, -1], [0.06, 0, 0], 0.03); windows(k, [-8, -5.4, -2.8, 0, 2.8, 5.4, 8], [3.4], -0.35, 1.7, 1.1, "#4a4258");
    for (const x of [-9.6, -4.8, 0, 4.8, 9.6]) k.limb("#c4ccdf", [x, 0, 1.6], [x, 4.8, 1.6], 0.13);
    k.sign(9.5, 1.1, [0, 5.6, 1.9], "#1f55a8", "#ffc21f");
    [["#2aa35a", -7.3], ["#2456c9", -2.6], ["#e2333a", 2.4], ["#eef6e2", 7.2]].forEach(([c, x], i) => { const g = k.group([x as number, 0, 2.4]); g.box(c as string, [2.7, 2.9, 2], [0, 1.95, 0], [0, 0, 0], 0.2); g.box("#5fb4e6", [2.2, 1.1, 0.1], [0, 2.4, 1.03], [0, 0, 0], 0.1); g.box("#3a3450", [2.6, 0.26, 0.2], [0, 0.6, 1]); for (const s of [-1, 1]) { g.ball("#fff4b8", 0.2, [s, 1.1, 1.05], [1, 1, 0.5]); g.cyl("#241c33", 0.42, 0.42, 0.3, [s, 0.42, 0.6], [0, 0, Math.PI / 2]); } g.box(["#d98b2b", "#7a4aa8"][i % 2], [1.5, 0.5, 1], [0, 3.6, 0], [0, 0, 0], 0.15); });
  } },
};

const PRITHVI: Record<string, Prop> = {
  rock, boulder: boulderProp,
  jhulunge: { ppm: 20, view: [46, 14, 6], build: (k) => { // footbridge slung across the gorge
    const y = (x: number) => 0.4 + (x / 20) ** 2 * 3.2 - 1.6, top = (x: number) => 0.4 + (x / 20) ** 2 * 5.6;
    for (const s of [-1, 1]) { for (const z of [-1, 1]) k.box("#d9cdbb", [0.9, 9, 0.9], [s * 20, 2, z * 1.1], [0, 0, 0], 0.08); k.box("#c9653a", [1.5, 0.7, 4], [s * 20, 6.6, 0], [0, 0, 0], 0.05); boulder(k, "#8d8478", 2.6, [s * 21, -2.8, 0], 3); }
    for (let i = 0; i < 40; i++) { const a = -20 + i, b = a + 1; k.box(i % 2 ? "#a8743c" : "#8a5a34", [0.95, 0.16, 1.6], [a + 0.5, y(a + 0.5), 0], [0, 0, Math.atan2(y(b) - y(a), 1)], 0.02); for (const z of [-0.9, 0.9]) { k.limb("#d9dde8", [a, top(a), z], [b, top(b), z], 0.07); k.limb("#c4ccdf", [a, top(a), z], [a, y(a), z], 0.035); } }
    line(k, [-20, 5.4, 1.1], [20, 5.4, 1.1], 50, 4.8, 0.62);
    for (const [x, c] of [[-6, "#e2333a"], [3, "#23a35c"]] as const) { k.box(c, [0.55, 0.9, 0.4], [x, y(x) + 1.1, 0.2], [0, 0, 0], 0.15); k.ball(SKIN, 0.28, [x, y(x) + 1.85, 0.2]); }
  } },
  cablecar: { ppm: 24, view: [22, 20, 2.5], build: (k) => { // the lower station, cabins climbing to the goddess
    k.box("#f0e2cc", [13, 4.4, 4.5], [0, 2.2, -1], [0, 0, 0], 0.05); k.box("#a5482c", [13.8, 0.3, 5.4], [0, 4.5, -0.8]); roof(k, 5.2, 2.4, -3, 5.9, -1); windows(k, [-5, -3, 3, 5], [2.4], 1.3, 1.3, 1.6, "#5a3320"); k.box("#3a2234", [2.8, 2.8, 0.1], [0, 1.4, 1.3]);
    k.sign(8, 0.9, [0, 3.75, 1.5], "#8a1f3a", "#ffc21f");
    for (const [x, h] of [[6.6, 12], [9, 15.5]]) { k.limb("#8f97ad", [x, 0, -2], [x, h, -2], 0.22); k.box("#c4ccdf", [2.6, 0.24, 0.4], [x, h, -2]); }
    for (const z of [-2.6, -1.4]) { k.limb("#3a3450", [2, 5.4, z], [6.6, 12, z], 0.05); k.limb("#3a3450", [6.6, 12, z], [9, 15.5, z], 0.05); }
    for (const [x, y, c] of [[4.2, 8.6, "#e2333a"], [7.9, 14, "#ffc21f"]] as const) { k.limb("#3a3450", [x, y, -1.4], [x, y - 1, -1.2], 0.06); k.box(c, [1.7, 1.6, 1.3], [x, y - 1.8, -1.2], [0, 0, 0], 0.3); k.box("#5fb4e6", [1.35, 0.7, 0.1], [x, y - 1.6, -0.52], [0, 0, 0], 0.1); }
    for (const s of [-1, 1]) leaf(k.group([s * 8, 0, 1]), GREEN, 10, 0.75, 1.5, 0.4, 2);
  } },
  bandipur: { ppm: 22, view: [28, 17, 3], build: (k) => { // old trading town along a ridge
    k.ball("#6a9a4c", 13, [0, -3.2, -1], [1, 0.4, 0.5]);
    [-9.4, -5.7, -2, 1.8, 5.5, 9.2].forEach((x, i) => { const h = 4 + (i % 3) * 0.8, y = 2 - Math.abs(x) * 0.14; k.box(["#b5553a", "#f0dcc0", "#a8482f"][i % 3], [3.5, h, 3], [x, y + h / 2, 0], [0, 0, 0], 0.03); k.box("#6b3a20", [3.7, 0.2, 3.8], [x, y + h * 0.48, 0.3], [0, 0, 0], 0.02); windows(k, [x - 1, x, x + 1], [y + h * 0.74], 1.55, 0.6, 0.85, "#4a2614"); k.box("#3a2018", [2.4, h * 0.36, 0.1], [x, y + h * 0.2, 1.55]); for (const d of [-1.5, 0, 1.5]) k.limb("#6b3a20", [x + d, y, 2], [x + d, y + h * 0.48, 2], 0.07); k.box("#7c8296", [3.9, 0.2, 2.6], [x, y + h + 0.45, 0.9], [0.5, 0, 0], 0.03); k.box("#6d7288", [3.9, 0.2, 2.4], [x, y + h + 0.45, -1.1], [-0.5, 0, 0], 0.03); });
    k.box("#8f3528", [2.6, 2.6, 2.4], [0, 8.6, -2]); roof(k, 2.9, 1.6, 0, 10.6, -2); k.box("#8f3528", [1.4, 0.9, 1.4], [0, 11.5, -2]); roof(k, 1.8, 1.4, 0, 12.6, -2); k.cone("#ffd34d", 0.2, 0.9, [0, 13.7, -2]);
    for (const s of [-1, 1]) leaf(k.group([s * 11.6, 0.6, 1]), GREEN, 12, 0.8, 1.5, 0, 2.6);
  } },
  fishstall: { ppm: 42, build: (k) => { // Malekhu's fried river fish, strung up by the road
    for (const x of [-1.8, 1.8]) for (const z of [-1, 1]) k.limb("#8a5a34", [x, 0, z], [x, 2.5, z], 0.08);
    k.box("#d9b45a", [4.4, 0.2, 3], [0, 2.7, 0], [0.14, 0, 0], 0.05); for (let i = 0; i < 9; i++) k.box(i % 2 ? "#c9a04a" : "#e8c878", [0.46, 0.3, 0.1], [-1.85 + i * 0.46, 2.4, 1.5], [0, 0, 0], 0.03);
    k.box("#2f7de0", [3.7, 0.95, 0.9], [0, 0.48, 0.6], [0, 0, 0], 0.05); k.sign(3.4, 0.6, [0, 0.55, 1.1], "#1f55a8", "#ffc21f");
    k.limb("#5a3320", [-1.7, 1.95, 1], [1.7, 1.95, 1], 0.03); for (let i = 0; i < 8; i++) { const x = -1.5 + i * 0.43; k.ball(i % 2 ? "#d98b3a" : "#c06a2a", 0.13, [x, 1.62, 1.05], [0.8, 2, 0.5]); k.cone("#a8541f", 0.12, 0.2, [x, 1.32, 1.05]); }
    k.ball(SKIN, 0.24, [0.2, 1.62, 0]); k.box("#e2333a", [0.5, 0.6, 0.3], [0.2, 1.15, 0], [0, 0, 0], 0.12); k.cyl("#3a3450", 0.42, 0.3, 0.16, [-1.1, 1.06, 0.6]);
  } },
};

const OCHRE = ["#c97a45", "#b5633a", "#d99a5e", "#a5532f"], WASH = "#e6f2d8";
const chorten = (k: Kit, x: number, s: number, z = 0) => { const g = k.group([x, 0, z], [0, 0, 0], s); g.box("#b5452f", [2, 0.7, 2], [0, 0.35, 0]); g.box(WASH, [1.6, 0.7, 1.6], [0, 1, 0]); for (const d of [-0.55, 0, 0.55]) g.box(["#e8a520", "#7a828f", "#b5452f"][Math.round(d * 2) + 1], [0.4, 0.62, 0.06], [d, 1, 0.82]); g.ball(WASH, 0.75, [0, 1.75, 0], [1, 0.9, 1]); g.box("#e8a520", [0.5, 0.4, 0.5], [0, 2.5, 0]); g.cone("#c9653a", 0.27, 1.2, [0, 3.2, 0]); g.ball("#ffd34d", 0.14, [0, 3.9, 0]); };
/** Flat-roofed mud wall, firewood stacked along the top. */
const mud = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, color = WASH) => { k.box(color, [w, h, d], [x, y + h / 2, z], [0, 0, 0], 0.08); k.box("#7a4a2a", [w + 0.16, 0.3, d + 0.16], [x, y + h + 0.1, z], [0, 0, 0], 0.06); };
const MUSTANG: Record<string, Prop> = {
  splitboard,
  apple: { ppm: 42, build: (k) => { k.limb("#7a5a44", [0, 0, 0], [0.05, 1.5, 0], 0.17); for (const x of [-0.8, 0.8]) k.limb("#7a5a44", [0, 1.2, 0], [x, 2.2, 0], 0.1); leaf(k, ["#4f9a44", "#6cb352", "#3a7a3c"], 17, 0.6, 1.5, 1.9, 1.3); for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 1.55 * Math.sqrt((i + 0.5) / 17); k.ball(i % 4 ? "#e8202a" : "#ffb03a", 0.15, [Math.cos(a) * d, 1.75 + ((i * 5) % 9) * 0.17, 0.75 + Math.abs(Math.sin(a)) * 0.4]); } k.cyl("#b5803f", 0.42, 0.32, 0.4, [1.4, 0.2, 0.6]); for (let i = 0; i < 6; i++) k.ball("#e8202a", 0.14, [1.2 + (i % 3) * 0.2, 0.46 + (i > 2 ? 0.1 : 0), 0.6 + (i % 2) * 0.2]); } },
  ochre: { ppm: 40, build: (k) => { OCHRE.forEach((c, i) => boulder(k, c, 1.05 - i * 0.15, [-1.2 + i * 0.85, 0.55 + (i % 2) * 0.3, (i % 2) * 0.4], i + 2, [1.2, 1, 0.9])); for (let i = 0; i < 5; i++) k.cone(["#a8965a", "#c4b06a"][i % 2], 0.16, 0.5, [-1.7 + i * 0.85, 0.2, 1.1]); } },
  chorten: { ppm: 46, build: (k) => chorten(k, 0, 1) },
  maniwall: { ppm: 42, build: (k) => { // carved prayer stones and a row of wheels
    k.box("#b08a68", [5, 1.1, 0.9], [0, 0.55, 0], [0, 0, 0], 0.06); k.box("#8a5a3c", [5.3, 0.16, 1.2], [0, 1.95, 0], [0, 0, 0], 0.03); for (let i = 0; i < 7; i++) { const x = -2.1 + i * 0.7; k.cyl(["#c81f3a", "#e8a520"][i % 2], 0.24, 0.24, 0.6, [x, 1.5, 0.1]); k.cyl("#ffd34d", 0.26, 0.26, 0.08, [x, 1.5, 0.1]); }
    for (let i = 0; i < 8; i++) k.box(["#8d8478", "#a39a88", "#c9a27a"][i % 3], [0.5, 0.4, 0.12], [-2.1 + i * 0.6, 0.35 + (i % 2) * 0.35, 0.5], [0, 0, ((i % 3) - 1) * 0.12], 0.08);
  } },
  mudhouse: { ppm: 40, build: (k) => { mud(k, 0, 0, -0.5, 4.2, 2.6, 2.4); mud(k, -0.9, 2.7, -0.7, 2.2, 1.5, 1.8, "#e2b48a"); k.box("#b5452f", [4.24, 0.22, 2.44], [0, 2.3, -0.5]); windows(k, [-1.4, 1.4], [1.5], 0.74, 0.7, 0.85, "#3a2018"); windows(k, [-0.9], [3.5], 0.24, 0.8, 0.8, "#3a2018"); k.box("#7a3a24", [0.9, 1.5, 0.1], [0, 0.75, 0.74]); for (let i = 0; i < 11; i++) k.ball("#8a5a34", 0.13, [-2 + i * 0.4, 2.95, 0.6], [1, 1, 1.4]); k.limb("#7a5636", [1.7, 2.7, -0.3], [1.7, 5.2, -0.3], 0.05); FLAG.forEach((c, i) => k.box(c, [0.55, 0.34, 0.03], [1.38, 4.95 - i * 0.36, -0.3], [0, 0, 0], 0.01)); } },
  poplar: { ppm: 38, view: [7, 9, 1.2], build: (k) => { for (const [x, h] of [[-1.1, 6], [0.1, 7.2], [1.2, 5.4]]) { k.limb("#b8a88f", [x, 0, 0], [x, h * 0.6, 0], 0.1); for (let i = 0; i < 9; i++) k.ball(["#a9b84a", "#c4c455", "#8a9f3e"][i % 3], 0.62 - Math.abs(i - 3) * 0.07, [x + ((i % 3) - 1) * 0.14, 1.3 + i * (h / 11), (i % 2) * 0.2], [0.8, 1.3, 0.8]); } } },
  gompa: { ppm: 25, view: [22, 18, 3], build: (k) => { // red monastery on its rock
    OCHRE.forEach((c, i) => boulder(k, c, 3.6, [-6 + i * 4, 0.4, 0], i + 1, [1.2, 0.8, 0.8]));
    mud(k, 0, 2.4, -0.5, 9, 5, 4, "#a83a2a"); mud(k, -5.6, 1.8, 0, 3.6, 3, 3.4); mud(k, 5.6, 1.8, 0, 3.8, 3.6, 3.4); mud(k, 0, 7.8, -0.9, 5, 2.2, 3, "#a83a2a"); k.box(WASH, [9.1, 0.4, 4.1], [0, 6.6, -0.5]);
    windows(k, [-3.2, -1.1, 1.1, 3.2], [5.3], 1.55, 1.1, 1.3, "#2a1a14"); windows(k, [-1.2, 1.2], [8.9], 0.65, 0.9, 1, "#2a1a14"); windows(k, [-5.6, 5.6], [3.6], 1.75, 0.9, 1, "#2a1a14"); k.box("#e8a520", [1.8, 2.2, 0.1], [0, 3.6, 1.6]); k.box("#5a2018", [1.3, 1.8, 0.1], [0, 3.5, 1.68]);
    roof(k, 2.3, 1.3, 0, 11.1, -0.9, "#e0a02a", "#ffe28a"); k.cone("#ffe28a", 0.2, 0.9, [0, 12.1, -0.9]); line(k, [0, 12, 0], [-9.6, 3, 2], 20, 1, 0.45); line(k, [0, 12, 0], [9.6, 3, 2], 20, 1, 0.45);
  } },
  caves: { ppm: 19, view: [38, 20, 3], build: (k) => { // sky caves cut high in an organ-pipe cliff
    k.box("#a85a38", [31, 8.4, 2], [0, 4.2, -2], [0, 0, 0], 0.9); k.box("#c97a45", [22, 10, 2], [1, 5, -2.4], [0, 0, 0], 1);
    for (let i = 0; i < 17; i++) { const x = -16 + i * 2, h = 11 + Math.sin(i * 1.3) * 2.4 - Math.abs(i - 8) * 0.55; k.cone(OCHRE[i % 4], 2.5, h * 1.08, [x, h * 0.53, (i % 3) * 0.6 - 1]); k.box(OCHRE[(i + 1) % 4], [2.2, h * 0.8, 3], [x, h * 0.4, -0.6 + (i % 2) * 0.5], [0, 0, 0], 0.7); }
    for (const [y, c] of [[2.4, "#e8b880"], [4.8, "#99482a"], [6.6, "#e2a468"]] as const) k.box(c, [31, 0.28, 3.4], [0, y, -0.3], [0, 0, 0], 0.1);
    for (let i = 0; i < 24; i++) { const x = -13 + ((i * 47) % 100) * 0.26, y = 3.2 + (i % 4) * 1.5; k.ball("#3a1c18", 0.52, [x, y, 1.6], [0.8, 1.1, 0.4]); }
    k.limb("#8a5a34", [-4, 0, 3], [-3.2, 5.8, 1.7], 0.07); k.limb("#8a5a34", [-3.3, 0, 3], [-2.5, 5.8, 1.7], 0.07); for (let i = 0; i < 9; i++) k.limb("#8a5a34", [-3.95 + i * 0.09, 0.5 + i * 0.6, 2.95 - i * 0.13], [-3.25 + i * 0.09, 0.5 + i * 0.6, 2.95 - i * 0.13], 0.05);
    for (let i = 0; i < 9; i++) boulder(k, OCHRE[i % 4], 0.8 + (i % 3) * 0.3, [-14 + i * 3.4, 0.4, 3], i);
  } },
  chortens: { ppm: 27, view: [22, 11, 2], build: (k) => { k.box("#b08a68", [18, 0.7, 4], [0, 0.35, 0], [0, 0, 0], 0.1); const g = k.group([0, 0.6, 0]); chorten(g, 0, 2.1); for (const s of [-1, 1]) { chorten(g, s * 4.6, 1.5); chorten(g, s * 7.8, 1.1); } line(k, [-8, 5.4, 1.6], [0, 8.8, 0.8], 16, 0.8, 0.4); line(k, [0, 8.8, 0.8], [8, 5.4, 1.6], 16, 0.8, 0.4); } },
  walledcity: { ppm: 20, view: [36, 17, 3], build: (k) => { // Lo Manthang, the palace above its white wall
    for (let i = 0; i < 9; i++) mud(k, -12 + i * 3, 2, -2, 2.8, 3.6 + (i % 3) * 0.9, 3, i % 4 === 2 ? "#a83a2a" : WASH); mud(k, 0, 4, -2.4, 7, 6, 3.4); windows(k, [-2.4, -0.8, 0.8, 2.4], [7, 9], -0.65, 0.9, 1.1, "#2a1a14"); mud(k, -8, 5.5, -2.4, 3.4, 4, 3, "#a83a2a"); windows(k, [-8], [8.2], -0.85, 1.2, 1.2, "#2a1a14"); windows(k, [-12, -3, 6, 9, 12], [5.6], -0.45, 0.7, 0.8, "#2a1a14");
    k.box("#efe0c4", [32, 4, 1.6], [0, 2, 1.4], [0, 0, 0], 0.1); k.box("#b5452f", [32.2, 0.34, 1.8], [0, 3.9, 1.4]); for (const x of [-15, -7.5, 7.5, 15]) { k.box("#e4d0ae", [2.6, 5.4, 2.4], [x, 2.7, 1.8], [0, 0, 0], 0.12); k.box("#b5452f", [2.8, 0.34, 2.6], [x, 5.3, 1.8]); }
    k.box("#b5452f", [4.4, 4.8, 2], [0, 2.4, 1.8]); k.box("#2a1a14", [2.4, 3.2, 0.1], [0, 1.6, 2.85]); k.box("#ffd34d", [3, 0.3, 0.2], [0, 3.5, 2.85]);
    line(k, [-15, 6.4, 2.6], [0, 11.6, 0], 24, 1.3, 0.5); line(k, [0, 11.6, 0], [15, 6.4, 2.6], 24, 1.3, 0.5);
  } },
  yak: { ppm: 72, build: (k0) => { const k = k0.group([0, 0, 0], [0, 0.95, 0]), c = "#3a2a2c", s = "#54403c"; k.box(c, [0.95, 0.95, 1.8], [0, 1.15, 0], [0, 0, 0], 0.36); k.ball(c, 0.5, [0, 1.6, 0.45], [0.9, 0.8, 1]); for (let i = 0; i < 9; i++) for (const x of [-0.46, 0.46]) k.cone(i % 2 ? c : s, 0.16, 0.75, [x, 0.6, -0.8 + i * 0.2], [Math.PI, 0, 0]); for (const x of [-0.28, 0.28]) for (const z of [0.6, -0.6]) k.limb(c, [x, 0.6, z], [x, 0.12, z], 0.12); const h = k.group([0, 1.35, 1.1], [0.2, -0.5, 0]); h.box(c, [0.5, 0.55, 0.5], [0, 0, 0], [0, 0, 0], 0.2); h.box("#cbb8a8", [0.36, 0.24, 0.2], [0, -0.18, 0.3], [0, 0, 0], 0.1); for (const x of [-1, 1]) { h.limb("#f1e3c4", [x * 0.2, 0.2, 0], [x * 0.55, 0.3, 0], 0.06); h.limb("#f1e3c4", [x * 0.55, 0.3, 0], [x * 0.6, 0.62, 0.05], 0.045); h.ball("#fff", 0.08, [x * 0.15, 0.06, 0.26]); h.ball("#1a0f2b", 0.045, [x * 0.15, 0.04, 0.33]); } for (let i = 0; i < 5; i++) h.ball(FLAG[(i + 2) % 5], 0.09, [-0.24 + i * 0.12, 0.3, 0.2]); k.box("#c81f3a", [1, 0.1, 0.7], [0, 1.66, -0.35], [0, 0, 0], 0.05); k.ball(c, 0.24, [0, 0.9, -1.05], [0.8, 2, 0.8]); } },
};

const thatch = (k: Kit, x: number, y: number, z: number, w: number, d: number, h: number) => { for (const s of [-1, 1]) k.box(s > 0 ? "#d9b45a" : "#c49a45", [w, 0.36, d * 0.68], [x, y + h / 2, z + s * d * 0.26], [s * 0.62, 0, 0], 0.12); k.limb("#a8803a", [x - w / 2, y + h * 0.95, z], [x + w / 2, y + h * 0.95, z], 0.18); };
const elephant = (k0: Kit) => { const k = k0.group([0, 0, 0], [0, 0.7, 0]), c = "#8d8796"; k.box(c, [1.7, 1.75, 2.9], [0, 2.1, 0], [0, 0, 0], 0.7); for (const x of [-0.5, 0.5]) for (const z of [0.95, -0.95]) k.limb(c, [x, 1.6, z], [x, 0.3, z], 0.3); const h = k.group([0, 2.6, 1.8], [0, -0.3, 0]); h.ball(c, 0.75, [0, 0, 0], [0.95, 1.05, 0.9]); for (const x of [-1, 1]) { h.ball("#a39cab", 0.62, [x * 0.82, 0.05, -0.2], [0.75, 1.1, 0.25], [0, x * 0.4, 0]); h.limb("#fff6e0", [x * 0.32, -0.5, 0.5], [x * 0.38, -0.85, 0.95], 0.08); h.ball("#1a0f2b", 0.07, [x * 0.36, 0.12, 0.6]); } h.limb(c, [0, -0.3, 0.6], [0, -1.3, 0.85], 0.22); h.limb(c, [0, -1.3, 0.85], [0.1, -2, 0.75], 0.16); h.ball("#ffc21f", 0.2, [0, 0.45, 0.55]); k.box("#c81f3a", [1.75, 0.16, 1.5], [0, 2.98, -0.2], [0, 0, 0], 0.05); k.box("#ffc21f", [1.2, 0.5, 1], [0, 3.25, -0.2], [0, 0, 0], 0.1); };
const CHITWAN: Record<string, Prop> = {
  splitboard,
  tiger: { ppm: 78, build: (k0) => { // on its way somewhere else
    const k = k0.group([0, 0, 0], [0, 1.0, 0]), c = "#f08a24", b = "#1f1418", w = "#fff4e2"; k.box(c, [0.62, 0.68, 1.75], [0, 0.95, 0], [0, 0, 0], 0.3); k.box(w, [0.5, 0.2, 1.5], [0, 0.66, 0], [0, 0, 0], 0.09);
    for (let i = 0; i < 7; i++) k.box(b, [0.65, 0.4 + (i % 2) * 0.12, 0.055], [0, 1.08, -0.72 + i * 0.23], [0.12, 0, 0], 0.02);
    for (const x of [-0.2, 0.2]) for (const z of [0.62, -0.62]) { const q = z + (x > 0 ? 0.14 : -0.1); k.limb(c, [x, 0.8, z], [x, 0.14, q], 0.12); k.torus(b, 0.12, 0.022, [x, 0.48, (z + q) / 2], [Math.PI / 2, 0, 0]); k.ball(w, 0.13, [x, 0.08, q + 0.05], [1, 0.6, 1.2]); }
    const h = k.group([0, 1.25, 1.05], [0.1, -0.55, 0]); h.ball(c, 0.38, [0, 0, 0], [1.05, 0.95, 0.9]); h.ball(w, 0.2, [0, -0.13, 0.27], [1.3, 0.8, 0.8]); h.ball("#d9697a", 0.06, [0, -0.04, 0.44]); for (const x of [-1, 1]) { h.ball(c, 0.13, [x * 0.29, 0.31, -0.05], [1, 1, 0.5]); h.ball("#ffe14a", 0.07, [x * 0.15, 0.07, 0.32]); h.ball(b, 0.035, [x * 0.15, 0.07, 0.38]); for (const y of [0, 0.12]) h.box(b, [0.17, 0.045, 0.05], [x * 0.33, y - 0.06, 0.18], [0, x * 0.7, x * 0.2], 0.01); } for (const y of [0.2, 0.29]) h.box(b, [0.2, 0.04, 0.05], [0, y, 0.3 - (y - 0.2) * 0.6], [0, 0, 0], 0.01);
    k.limb(c, [0, 1.05, -0.9], [0.06, 0.9, -1.4], 0.07); k.limb(c, [0.06, 0.9, -1.4], [0.1, 1.35, -1.7], 0.065); k.ball(b, 0.09, [0.1, 1.38, -1.71]);
  } },
  croc: { ppm: 56, build: (k0) => { // a mugger, sunning itself
    const k = k0.group([0.3, 0, 0], [0, 1.15, 0]), c = "#6f7d4a", d = "#55633a", w = "#d9d9a4"; k.box(c, [0.85, 0.42, 1.9], [0, 0.32, 0], [0, 0, 0], 0.2); k.box(w, [0.8, 0.14, 1.8], [0, 0.14, 0], [0, 0, 0], 0.06); for (let i = 0; i < 9; i++) for (const x of [-0.2, 0.2]) k.cone(d, 0.09, 0.18, [x, 0.58 - Math.max(0, i - 6) * 0.03, 0.8 - i * 0.22]);
    for (let i = 0; i < 6; i++) k.ball(c, 0.3 - i * 0.042, [Math.sin(i * 0.5) * 0.25, 0.27 - i * 0.02, -1.05 - i * 0.3], [1, 0.8, 1.2]); for (const x of [-0.5, 0.5]) for (const z of [0.6, -0.55]) k.limb(c, [x * 0.8, 0.3, z], [x * 1.25, 0.08, z + 0.15], 0.1);
    k.box(c, [0.62, 0.3, 0.6], [0, 0.36, 1.2], [0, 0, 0], 0.12); k.box(c, [0.4, 0.14, 1], [0, 0.42, 1.85], [-0.18, 0, 0], 0.06); k.box(w, [0.38, 0.1, 1], [0, 0.2, 1.85], [0.04, 0, 0], 0.04); for (let i = 0; i < 7; i++) for (const x of [-0.18, 0.18]) k.cone("#ffffff", 0.035, 0.11, [x, 0.33, 1.45 + i * 0.13], [Math.PI, 0, 0]); for (const x of [-0.18, 0.18]) { k.ball(c, 0.11, [x, 0.56, 1.2]); k.ball("#ffe14a", 0.06, [x * 1.3, 0.58, 1.27]); }
  } },
  deer: { ppm: 66, build: (k0) => { // chital, ears up
    const k = k0.group([0, 0, 0], [0, 0.9, 0]), c = "#c9803f"; k.box(c, [0.46, 0.5, 1.15], [0, 1.02, 0], [0, 0, 0], 0.2); k.box("#fff0dc", [0.36, 0.14, 1], [0, 0.8, 0], [0, 0, 0], 0.06); for (let i = 0; i < 14; i++) for (const x of [-0.23, 0.23]) k.ball("#fff4e2", 0.04, [x, 1 + (i % 3) * 0.12, -0.48 + i * 0.07]);
    for (const x of [-0.14, 0.14]) for (const z of [0.42, -0.42]) k.limb(c, [x, 0.8, z], [x, 0.08, z], 0.05); k.limb(c, [0, 1.15, 0.5], [0, 1.65, 0.75], 0.12); const h = k.group([0, 1.75, 0.85], [0.15, -0.5, 0]); h.box(c, [0.26, 0.26, 0.42], [0, 0, 0], [0, 0, 0], 0.11); h.ball("#1a0f2b", 0.05, [0, -0.03, 0.22]); for (const x of [-1, 1]) { h.ball(c, 0.11, [x * 0.2, 0.1, -0.1], [1.2, 0.6, 0.4]); h.ball("#1a0f2b", 0.035, [x * 0.12, 0.06, 0.12]); h.limb("#8a5a34", [x * 0.07, 0.15, -0.05], [x * 0.24, 0.55, -0.1], 0.03); h.limb("#8a5a34", [x * 0.24, 0.55, -0.1], [x * 0.16, 0.85, 0], 0.025); h.limb("#8a5a34", [x * 0.17, 0.4, -0.08], [x * 0.3, 0.6, 0.1], 0.02); }
  } },
  mustard: { ppm: 38, view: [9, 4, 1.4], build: (k) => { for (let i = 0; i < 40; i++) { const x = -3.4 + ((i * 37) % 100) * 0.068, z = ((i * 61) % 100) * 0.015 - 0.6, h = 0.8 + ((i * 7) % 5) * 0.09; k.limb("#6f9a3a", [x, 0, z], [x, h, z], 0.04); k.ball(["#e6ff1e", "#d6f01a", "#f0ff4a"][i % 3], 0.24, [x, h + 0.08, z], [1, 0.75, 1]); } } },
  sal: { ppm: 32, view: [8, 13, 1.4], build: (k) => { k.limb("#8a7360", [0, 0, 0], [0.1, 7, 0], 0.22); for (const [x, y] of [[1.1, 7.6], [-1.1, 7.2], [0.7, 6]]) k.limb("#8a7360", [0.05, y - 1.4, 0], [x, y, 0], 0.09); leaf(k, ["#4f8a44", "#6aa552", "#3a7040"], 26, 0.85, 1.9, 6.6, 3.6); leaf(k, ["#5a8f48", "#3a7040"], 6, 0.3, 1, 0.2, 0.4); } },
  haystack: { ppm: 42, build: (k) => { k.cyl("#e0bd62", 1.3, 1.15, 1.7, [0, 0.95, 0]); k.cone("#d1a94c", 1.65, 1.9, [0, 2.6, 0]); k.limb("#8a5a34", [0, 3.2, 0], [0, 4, 0], 0.07); for (let i = 0; i < 12; i++) k.limb("#c49a3f", [Math.cos(i * 0.28) * 1.3, 1.6, Math.sin(i * 0.28) * 1.2], [Math.cos(i * 0.28) * 1.25, 0.4 + (i % 3) * 0.2, Math.sin(i * 0.28) * 1.2], 0.05); } },
  hut: { ppm: 42, build: (k) => { k.box("#d9a878", [3.8, 1.9, 2], [0, 0.95, -0.4], [0, 0, 0], 0.08); k.box("#8a4a2a", [3.84, 0.5, 2.04], [0, 0.25, -0.4], [0, 0, 0], 0.05); thatch(k, 0, 1.75, -0.4, 4.7, 3, 1.5); k.box("#5a3320", [0.8, 1.4, 0.08], [0, 0.75, 0.62]); for (const s of [-1, 1]) { k.ball("#fff4e2", 0.2, [s * 1.2, 1.2, 0.62], [1.2, 1, 0.2]); for (let i = 0; i < 5; i++) k.ball("#fff4e2", 0.06, [s * 1.2 + Math.cos(i * 1.26) * 0.36, 1.2 + Math.sin(i * 1.26) * 0.36, 0.62], [1, 1, 0.3]); } k.cyl("#b5653a", 0.26, 0.16, 0.42, [1.6, 0.22, 1.1]); } },
  elephant: { ppm: 38, build: elephant },
  tharu: { ppm: 26, view: [24, 11, 2.5], build: (k) => { // long houses painted with elephants, peacocks and hands
    for (const [x, z, w] of [[-5.4, -1, 9.5], [5.6, -1.6, 9]]) { k.box("#dda97a", [w, 3, 3.4], [x, 1.5, z], [0, 0, 0], 0.08); k.box("#8a4a2a", [w + 0.04, 0.7, 3.44], [x, 0.35, z], [0, 0, 0], 0.05); thatch(k, x, 2.8, z, w + 1.4, 5, 2.3); k.box("#5a3320", [1.3, 2.1, 0.1], [x, 1.05, z + 1.72]); for (const s of [-1, 1]) k.panel(2.7, 1.7, [x + s * 2.6, 1.7, z + 1.74], (c, cw, ch) => { c.strokeStyle = "#fff8e8"; c.fillStyle = "#fff8e8"; c.lineWidth = 9; c.strokeRect(12, 12, cw - 24, ch - 24); if (s > 0) { c.beginPath(); c.ellipse(cw * 0.47, ch * 0.48, 92, 58, 0, 0, 7); c.fill(); c.beginPath(); c.arc(cw * 0.7, ch * 0.4, 42, 0, 7); c.fill(); for (const d of [0.34, 0.44, 0.53, 0.61]) c.fillRect(cw * d - 13, ch * 0.55, 26, ch * 0.28); c.lineWidth = 18; c.beginPath(); c.moveTo(cw * 0.76, ch * 0.42); c.quadraticCurveTo(cw * 0.86, ch * 0.6, cw * 0.8, ch * 0.78); c.stroke(); } else { c.beginPath(); c.ellipse(cw * 0.45, ch * 0.58, 50, 34, 0, 0, 7); c.fill(); c.lineWidth = 16; c.beginPath(); c.moveTo(cw * 0.38, ch * 0.5); c.lineTo(cw * 0.33, ch * 0.25); c.stroke(); for (let i = 0; i < 6; i++) { c.lineWidth = 8; c.beginPath(); c.moveTo(cw * 0.52, ch * 0.55); c.lineTo(cw * (0.6 + i * 0.05), ch * (0.2 + i * 0.12)); c.stroke(); c.beginPath(); c.arc(cw * (0.6 + i * 0.05), ch * (0.2 + i * 0.12), 13, 0, 7); c.fill(); } } }); }
    for (const [x, c] of [[-0.6, "#e2333a"], [0.6, "#23a35c"], [1.7, "#ffc21f"]] as const) { k.cone("#ffffff", 0.42, 1, [x, 0.5, 2.4]); k.box(c, [0.5, 0.6, 0.36], [x, 1.25, 2.4], [0, 0, 0], 0.12); k.ball(SKIN, 0.26, [x, 1.8, 2.4]); k.ball("#1c1420", 0.26, [x, 1.88, 2.32]); k.limb(c, [x, 1.4, 2.4], [x + 0.5, 2.1, 2.5], 0.07); k.limb("#8a5a34", [x + 0.45, 1.6, 2.55], [x + 0.6, 2.7, 2.55], 0.04); } // the stick dance
    for (let i = 0; i < 9; i++) k.limb("#a8743c", [-11 + i * 0.55, 0, 2], [-11 + i * 0.55, 0.9, 2], 0.06);
  } },
  machan: { ppm: 27, view: [18, 16, 2.5], build: (k) => { // watchtower in the elephant grass
    for (const x of [-2, 2]) for (const z of [-1.4, 1.4]) k.limb("#8a5a34", [x * 1.15, 0, z], [x, 8, z], 0.17); for (const y of [1, 4]) for (const s of [-1, 1]) k.limb("#a8743c", [-2.2 * s, y, 1.4], [2.1 * s, y + 3, 1.4], 0.1);
    k.box("#a8743c", [5.4, 0.35, 4], [0, 8, 0]); for (let i = 0; i < 11; i++) k.limb("#8a5a34", [-2.6 + i * 0.52, 8.1, 1.95], [-2.6 + i * 0.52, 9.2, 1.95], 0.06); k.limb("#8a5a34", [-2.6, 9.2, 1.95], [2.6, 9.2, 1.95], 0.09); for (const x of [-2.3, 2.3]) k.limb("#8a5a34", [x, 8, 0.6], [x, 10.6, 0.6], 0.12); thatch(k, 0, 10.2, 0, 6.6, 5, 2.4);
    k.ball(SKIN, 0.32, [0.6, 9.9, 1.2]); k.box("#6b7a3a", [0.7, 0.8, 0.5], [0.6, 9.2, 1.2], [0, 0, 0], 0.15); k.box("#1a0f2b", [0.44, 0.17, 0.3], [0.6, 9.95, 1.55]);
    for (let i = 0; i < 9; i++) k.limb("#8a5a34", [2.6, 0.5 + i * 0.85, 1.8], [3.5, 0.5 + i * 0.85, 1.8], 0.06); for (const x of [2.6, 3.5]) k.limb("#8a5a34", [x, 0, 1.9], [x, 8.2, 1.6], 0.08);
    for (let i = 0; i < 44; i++) { const x = -7.5 + i * 0.35; k.limb(["#a9b04a", "#c9bf62", "#8a9a42"][i % 3], [x, 0, 2 + (i % 3) * 0.4], [x + ((i % 5) - 2) * 0.22, 1.6 + (i % 4) * 0.45, 2 + (i % 3) * 0.4], 0.06); }
  } },
  parkgate: { ppm: 27, view: [22, 12, 2.5], build: (k) => {
    for (const s of [-1, 1]) { k.box("#a8623c", [2.6, 5.6, 2.4], [s * 6, 2.8, 0], [0, 0, 0], 0.08); for (let i = 0; i < 5; i++) k.box("#7a4028", [2.64, 0.1, 2.44], [s * 6, 0.8 + i, 0], [0, 0, 0], 0.02); thatch(k, s * 6, 5.4, 0, 3.9, 3.8, 1.5); }
    k.box("#7a4a24", [12, 1.7, 0.6], [0, 6, 0.4], [0, 0, 0], 0.1); k.sign(9.4, 1.15, [0, 6, 0.8], "#2f5a34", "#ffd34d"); thatch(k, 0, 6.8, 0.2, 12, 2.8, 1.2);
    for (const x of [-4.4, 4.4]) k.box("#e2333a", [0.24, 1.5, 0.24], [x, 0.75, 1], [0, 0, 0], 0.05); // the gate stands open
    const g = k.group([-9, 0, 2], [0, 0, 0], 0.62); elephant(g); for (const s of [-1, 1]) leaf(k.group([s * 8.8, 0, -0.6]), GREEN, 12, 0.85, 1.4, 1, 3);
  } },
  rhino: { ppm: 66, build: (k0) => { // in no hurry at all
    const k = k0.group([0, 0, 0], [0, 0.85, 0]), c = "#8f8a98", d = "#77727f"; k.box(c, [1.3, 1.25, 2.4], [0, 1.25, 0], [0, 0, 0], 0.5); for (const z of [0.55, -0.55]) k.box(d, [1.36, 1.2, 0.12], [0, 1.28, z], [0, 0, 0], 0.05); k.box(d, [1.36, 0.1, 2], [0, 0.95, 0], [0, 0, 0], 0.04); for (const x of [-0.4, 0.4]) for (const z of [0.8, -0.8]) k.limb(c, [x, 0.9, z], [x, 0.22, z], 0.23);
    const h = k.group([0, 1.35, 1.5], [0.25, -0.45, 0]); h.box(c, [0.76, 0.72, 0.9], [0, 0, 0], [0, 0, 0], 0.28); h.box("#a39eac", [0.56, 0.5, 0.5], [0, -0.14, 0.55], [0, 0, 0], 0.2); h.cone("#e8ddc4", 0.15, 0.6, [0, 0.32, 0.66], [0.35, 0, 0]); for (const x of [-1, 1]) { h.cone(c, 0.14, 0.34, [x * 0.3, 0.48, -0.25], [0, 0, -x * 0.3]); h.ball("#fff", 0.09, [x * 0.3, 0.12, 0.4]); h.ball("#1a0f2b", 0.05, [x * 0.31, 0.1, 0.47]); h.box(d, [0.24, 0.08, 0.1], [x * 0.3, 0.2, 0.43], [0, 0, 0], 0.03); }
    h.limb("#6fae4a", [-0.1, -0.3, 0.8], [0.4, -0.42, 0.85], 0.04); k.limb("#fff4e2", [0, 1.95, -0.3], [0, 1.95, -0.3], 0.17); k.cone("#ffb52e", 0.05, 0.2, [0.1, 2.0, -0.08], [1.5, 0, 0]); // a mouthful of grass, and an egret along for the ride
  } },
};

const SINDHULI: Record<string, Prop> = {
  rock, boulder: boulderProp,
  shrine: { ppm: 40, view: [8, 8, 1.4], build: (k) => { // the goddess who watches over the bend
    k.box("#d9cdbb", [4.6, 0.6, 2.6], [0, 0.3, 0], [0, 0, 0], 0.05); k.box("#c81f3a", [3, 2.4, 1.8], [0, 1.8, -0.3], [0, 0, 0], 0.05); k.box("#2a1428", [1.5, 1.7, 0.1], [0, 1.5, 0.64]); k.ball("#e8a520", 0.4, [0, 1.35, 0.7], [0.9, 1.3, 0.4]); k.ball("#ffcf9a", 0.24, [0, 1.9, 0.78]); k.cone("#ffd34d", 0.24, 0.4, [0, 2.22, 0.74]); k.sign(2.8, 0.46, [0, 2.75, 0.68], "#8a1f3a", "#ffd34d");
    roof(k, 2.9, 1.5, 0, 3.8, -0.3, "#c9653a", "#ffe28a"); k.cone("#ffe28a", 0.18, 0.8, [0, 4.9, -0.3]); for (const s of [-1, 1]) { k.limb("#8a5a34", [s * 2, 0.6, 0.9], [s * 2, 3.4, 0.9], 0.07); k.ball("#e8a520", 0.26, [s * 2, 2.9, 0.95], [1, 1.1, 1]); for (let j = 0; j < 3; j++) { k.box("#c9a27a", [0.6, 0.7, 0.06], [s * (1.75 + (j % 2) * 0.3), 0.95 + j * 0.5, 1.05], [0, 0, s * 0.08 * j], 0.02); k.box("#bfe0f2", [0.44, 0.54, 0.04], [s * (1.75 + (j % 2) * 0.3), 0.95 + j * 0.5, 1.1], [0, 0, s * 0.08 * j], 0.01); } }
  } },
  maize: { ppm: 40, build: (k) => { for (let i = 0; i < 13; i++) { const x = -2.2 + i * 0.37, h = 2 + (i % 4) * 0.2, z = (i % 3) * 0.3; k.limb("#7fae3c", [x, 0, z], [x, h, z], 0.05); for (const s of [-1, 1]) k.ball(s > 0 ? "#6cb845" : "#4f9a3a", 0.4, [x + s * 0.24, h * 0.55, z], [1, 0.16, 0.5], [0, 0, s * 0.8]); k.cone("#e0c46a", 0.08, 0.4, [x, h + 0.15, z]); if (i % 2) k.ball("#ffc83d", 0.12, [x + 0.12, h * 0.6, z + 0.15], [0.7, 1.7, 0.7]); } } },
  fort: { ppm: 21, view: [32, 18, 3], build: (k) => { // where the Gorkhali army turned back the Company in 1767
    k.ball("#6fa04c", 14, [0, -3.6, -1], [1.02, 0.42, 0.5]); const S = ["#a39a8c", "#8d8478", "#b8ae9c", "#7d756c"];
    for (let y = 0; y < 5; y++) for (let i = 0; i < 17; i++) k.box(S[(i * 5 + y * 3) % 4], [1.55, 0.86, 2], [-12.4 + i * 1.52 + (y % 2) * 0.6, 2 + y * 0.8 - Math.abs(i - 8) * 0.12, 0.6], [0, 0, 0], 0.16);
    for (let i = 0; i < 12; i++) k.box(S[i % 4], [1, 0.85, 1.6], [-11.4 + i * 2.05, 6 - Math.abs(i - 5.5) * 0.16, 0.6], [0, 0, 0], 0.14);
    for (const x of [-11, 11]) for (let y = 0; y < 6; y++) k.cyl(S[y % 4], 2.1, 2.25, 0.95, [x, 1.2 + y * 0.93, 0.8]);
    k.box("#4a2614", [2.6, 3.2, 0.2], [0, 3, 1.7]); k.cyl("#b8ae9c", 1.75, 1.75, 0.3, [0, 4.5, 1.6], [Math.PI / 2, 0, 0]); k.cyl("#4a2614", 1.3, 1.3, 0.3, [0, 4.5, 1.75], [Math.PI / 2, 0, 0]);
    k.box("#a8482f", [6.4, 3.2, 2.6], [0, 7.4, -2]); windows(k, [-2, 0, 2], [7.7], -0.65, 0.9, 1.1, "#4a2614"); roof(k, 5.2, 2.2, 0, 10, -2);
    k.limb("#8a5a34", [4.6, 5, -1], [4.6, 13.4, -1], 0.1); k.add(new THREE.ConeGeometry(0.95, 1.9, 3), "#c81f3a", [5.5, 12.7, -1], [0, 0, -Math.PI / 2], [1, 1, 0.1]); k.add(new THREE.ConeGeometry(0.95, 1.9, 3), "#c81f3a", [5.5, 11.4, -1], [0, 0, -Math.PI / 2], [1, 1, 0.1]);
    for (const x of [-6, 6]) { k.cyl("#2a2430", 0.3, 0.4, 2.4, [x, 5.6, 2], [1.35, 0, x > 0 ? -0.25 : 0.25]); k.cyl("#6b4630", 0.62, 0.62, 0.24, [x - 0.5, 5.2, 1.5], [0, 0, Math.PI / 2]); }
    for (const s of [-1, 1]) leaf(k.group([s * 13.4, 0.4, 1.4]), GREEN, 12, 0.9, 1.5, 0, 2.6);
  } },
};

export const SETS: Record<string, Record<string, Prop>> = { kathmandu: KATHMANDU, prithvi: PRITHVI, mustang: MUSTANG, chitwan: CHITWAN, sindhuli: SINDHULI };
