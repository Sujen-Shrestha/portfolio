/** Everything else on wheels: one coachbuilt body, cut and painted for each. */
import type { Shot } from "./studio";

type C = CanvasRenderingContext2D;
type Spec = {
  /** Half width, underside, roof, corner rounding, and how much narrower the roof is. */
  body: [number, number, number, number, number];
  /** Windscreen: middle up, half width, half height; and whether a pillar divides it. */
  win: [number, number, number]; split?: boolean;
  /** A bonnet: its top, and how far it stands out. */
  nose?: [number, number];
  /** Lamps: out, up, half width, half height. */
  lamp: [number, number, number, number]; round?: boolean; blink: [number, number];
  bumper: [number, number, string]; wheel: [number, number, number]; paint: string; load?: number; mirrors?: boolean; grille?: [number, number, number];
  more?: string; skins?: string; art: (c: C, back: boolean) => void; panels: number[][]; ppm: number;
};
const PX = 380;
/** A canvas measured in metres, x from the middle and y from the road. */
const sheet = (s: Spec, back: boolean) => {
  const [w, y0, y1] = s.body, cv = document.createElement("canvas"); cv.width = Math.round(w * 2 * PX); cv.height = Math.round((y1 - y0) * PX);
  const c = cv.getContext("2d")!; c.fillStyle = s.paint; c.fillRect(0, 0, cv.width, cv.height);
  c.setTransform(PX, 0, 0, -PX, w * PX, y1 * PX); s.art(c, back);
  // Road: dust from below, streaks under every seam, chips to the metal.
  let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const g = c.createLinearGradient(0, y0, 0, y0 + (y1 - y0) * 0.55); g.addColorStop(0, "rgba(124,90,62,.75)"); g.addColorStop(0.5, "rgba(124,90,62,.25)"); g.addColorStop(1, "rgba(124,90,62,0)"); c.fillStyle = g; c.fillRect(-w, y0, w * 2, y1 - y0);
  for (let i = 0; i < 46; i++) { const x = (r() * 2 - 1) * w, y = y0 + r() * (y1 - y0), l = 0.05 + r() * 0.35; c.fillStyle = `rgba(74,44,30,${0.08 + r() * 0.2})`; c.fillRect(x, y - l, 0.006 + r() * 0.018, l); }
  for (let i = 0; i < 210; i++) { c.fillStyle = r() < 0.6 ? "rgba(70,38,26,.55)" : "rgba(235,220,196,.4)"; c.fillRect((r() * 2 - 1) * w, y0 + r() ** 1.6 * (y1 - y0), 0.004 + r() * 0.016, 0.003 + r() * 0.01); }
  return cv;
};
const box = (c: C, col: string, x0: number, y0: number, x1: number, y1: number) => { c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0); };
const both = (f: (s: number) => void) => { f(-1); f(1); };
const seam = (c: C, ...p: number[]) => { for (const [d, col] of [[0, "rgba(20,10,20,.7)"], [-0.008, "rgba(255,255,255,.22)"]] as [number, string][]) { c.strokeStyle = col; c.lineWidth = 0.009; c.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) c.lineTo(p[i], p[i + 1] + d); else c.moveTo(p[i], p[i + 1] + d); c.stroke(); } };
const wave = (c: C, col: string, w: number, y: number, h: number, rise: number) => { c.fillStyle = col; c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y - rise, w, y); c.lineTo(w, y + h); c.quadraticCurveTo(0, y + h - rise, -w, y + h); c.fill(); };
const plate = (c: C, y: number, w = 0.2, red = true, x = 0) => { box(c, "#1a1216", x - w - 0.012, y - 0.067, x + w + 0.012, y + 0.067); box(c, red ? "#b51a22" : "#e8e2d4", x - w, y - 0.055, x + w, y + 0.055); };
const figures = (c: C, y: number, w = 0.17) => { for (let i = 0; i < 9; i++) if (i !== 2 && i !== 4) { box(c, "#f4efe4", -w + i * w * 0.23, y - 0.03, -w + i * w * 0.23 + w * 0.15, y + 0.03); box(c, "#b51a22", -w + i * w * 0.23 + 0.007, y - 0.012 + (i % 3) * 0.012, -w + i * w * 0.23 + w * 0.1, y + (i % 2) * 0.014); } };
const flower = (c: C, x: number, y: number, r: number, col: string) => { for (let i = 0; i < 8; i++) { c.fillStyle = col; c.beginPath(); c.ellipse(x + Math.cos(i * 0.785) * r * 0.6, y + Math.sin(i * 0.785) * r * 0.6, r * 0.45, r * 0.22, i * 0.785, 0, 7); c.fill(); } c.fillStyle = "#f0c040"; c.beginPath(); c.arc(x, y, r * 0.26, 0, 7); c.fill(); };

const SPECS: Record<string, Spec> = {
  bus: { // the green city bus, thirty years in service
    body: [1.23, 0.55, 3.28, 0.16, 0.05], win: [2.06, 1.02, 0.42], split: true, lamp: [0.92, 1.0, 0.12, 0.12], round: true, blink: [0.92, 1.24], bumper: [0.62, 0.11, "0x3c3a42"], wheel: [0.48, 0.15, 0.95], paint: "#1d6a43", mirrors: true, grille: [1.0, 0.5, 0.15], ppm: 82,
    art: (c, back) => {
      box(c, "#e8dfca", -1.3, 1.32, 1.3, 1.5); box(c, "#d9a02c", -1.3, 1.27, 1.3, 1.315); wave(c, "#e8dfca", 1.3, 0.86, 0.3, 0.14); wave(c, "#b8322a", 1.3, 0.83, 0.05, 0.14);
      box(c, "#e8dfca", -1.3, 3.02, 1.3, 3.4); box(c, "#17131c", -1.08, 2.62, 1.08, 2.96); c.strokeStyle = "#d9a02c"; c.lineWidth = 0.02; c.strokeRect(-1.08, 2.62, 2.16, 0.34);
      seam(c, -1.2, 1.56, 1.2, 1.56); seam(c, -1.2, 2.58, 1.2, 2.58);
      if (back) { box(c, "#efe8d6", -0.86, 0.98, 0.86, 1.32); c.strokeStyle = "#b8322a"; c.lineWidth = 0.018; c.strokeRect(-0.86, 0.98, 1.72, 0.34); seam(c, -0.7, 0.92, -0.7, 0.72, 0.7, 0.72, 0.7, 0.92, -0.7, 0.92); for (let i = 0; i < 6; i++) box(c, "rgba(12,8,16,.75)", -0.6, 0.745 + i * 0.027, 0.6, 0.757 + i * 0.027); }
      else both((s) => { flower(c, s * 0.62, 1.41, 0.075, "#b8322a"); flower(c, s * 1.05, 1.41, 0.06, "#c8641e"); });
    },
    panels: [[0, 2.79, 0.2, 2, 0.31]],
  },
  coach: { // the night coach to Pokhara
    body: [1.23, 0.55, 3.3, 0.2, 0.06], win: [2.05, 1.05, 0.5], lamp: [0.88, 0.98, 0.17, 0.09], blink: [1.08, 1.13], bumper: [0.62, 0.12, "0xa8242a"], wheel: [0.48, 0.15, 0.95], paint: "#23428e", mirrors: true, load: 1, grille: [0.94, 0.42, 0.1], ppm: 82,
    art: (c, back) => {
      box(c, "#a8242a", -1.3, 0.5, 1.3, 1.16); wave(c, "#d9a02c", 1.3, 1.2, 0.05, 0.1); wave(c, "#eee6d2", 1.3, 1.27, 0.09, 0.1); wave(c, "#c8641e", 1.3, 1.38, 0.05, 0.1);
      if (back) {
        // The holy mountain at sundown, by the same hand as every other coach
        c.save(); c.beginPath(); c.rect(-1.04, 1.06, 2.08, 0.62); c.clip(); const g = c.createLinearGradient(0, 1.06, 0, 1.7); g.addColorStop(0, "#f0a24a"); g.addColorStop(0.5, "#d2587a"); g.addColorStop(1, "#4a3488"); c.fillStyle = g; c.fillRect(-1.1, 1, 2.2, 0.8);
        for (const [x, h, w] of [[-0.75, 1.4, 0.4], [0.72, 1.38, 0.42], [-0.35, 1.36, 0.3], [0, 1.64, 0.42]]) { c.fillStyle = "#6a4a8a"; c.beginPath(); c.moveTo(x - w, 1.04); c.lineTo(x, h); c.lineTo(x + w, 1.04); c.fill(); c.fillStyle = "#f6ece4"; c.beginPath(); c.moveTo(x - w * 0.45, 1.04 + (h - 1.04) * 0.55); c.lineTo(x, h); c.lineTo(x + w * 0.12, 1.04 + (h - 1.04) * 0.5); c.lineTo(x - w * 0.12, 1.04 + (h - 1.04) * 0.68); c.fill(); }
        c.fillStyle = "#24405a"; c.fillRect(-1.1, 1, 2.2, 0.13); c.restore(); c.strokeStyle = "#d9a02c"; c.lineWidth = 0.022; c.strokeRect(-1.04, 1.06, 2.08, 0.62); figures(c, 0.84); plate(c, 0.84); figures(c, 0.84);
        box(c, "#17203e", -1.08, 2.62, 1.08, 2.9);
      } else { box(c, "#a8242a", -1.06, 2.66, 1.06, 3.02); c.strokeStyle = "#d9a02c"; c.lineWidth = 0.022; c.strokeRect(-1.06, 2.66, 2.12, 0.36); }
      seam(c, -1.2, 0.8, 1.2, 0.8);
    },
    panels: [[0, 2.84, 0.2, 1.95, 0.32]],
  },
  micro: { // the white Hiace with a boy at the door
    body: [0.94, 0.42, 2.42, 0.2, 0.1], win: [1.66, 0.76, 0.32], lamp: [0.72, 0.98, 0.15, 0.09], blink: [0.88, 0.99], bumper: [0.52, 0.11, "0x46434c"], wheel: [0.34, 0.11, 0.74], paint: "#e9e4da", mirrors: true, grille: [0.98, 0.42, 0.07], ppm: 88,
    art: (c, back) => {
      box(c, "#1d6a43", -1, 1.13, 1, 1.21); box(c, "#d9882c", -1, 1.225, 1, 1.26);
      box(c, "#1d5a3a", -0.62, 2.06, 0.62, 2.3); c.strokeStyle = "#d9a02c"; c.lineWidth = 0.014; c.strokeRect(-0.62, 2.06, 1.24, 0.24);
      if (back) { seam(c, 0, 2.02, 0, 0.56); seam(c, -0.8, 0.62, 0.8, 0.62); seam(c, -0.8, 2.03, 0.8, 2.03); plate(c, 0.78, 0.4); box(c, "#2a262c", 0.05, 1.02, 0.16, 1.06); } else { seam(c, -0.86, 1.3, 0, 1.24, 0.86, 1.3); box(c, "#c9c4bc", -0.09, 1.05, 0.09, 1.09); }
    },
    panels: [[0, 2.18, 0.2, 1.16, 0.22]],
  },
  microbus: { // the old round one, luggage and all
    body: [1.0, 0.45, 2.3, 0.26, 0.09], win: [1.56, 0.78, 0.3], split: true, lamp: [0.74, 0.98, 0.12, 0.12], round: true, blink: [0.74, 1.2], bumper: [0.55, 0.1, "0xc8c2b8"], wheel: [0.36, 0.11, 0.76], paint: "#e6ded0", load: 0.8, mirrors: true, ppm: 84,
    art: (c, back) => {
      box(c, "#2a5aa0", -1.1, 0.4, 1.1, 0.86); wave(c, "#a8242a", 1.1, 1.16, 0.08, 0.22); wave(c, "#2a5aa0", 1.1, 1.05, 0.06, 0.22);
      box(c, "#a8242a", -0.6, 1.96, 0.6, 2.18); seam(c, -0.9, 1.22, 0.9, 1.22);
      if (back) { seam(c, -0.62, 1.2, -0.62, 0.62, 0.62, 0.62, 0.62, 1.2); plate(c, 0.76); figures(c, 0.76); box(c, "#2a262c", -0.08, 1.04, 0.08, 1.08); } else { c.fillStyle = "#c9c4bc"; c.beginPath(); c.arc(0, 1.0, 0.13, 0, 7); c.fill(); c.fillStyle = "#2a5aa0"; c.beginPath(); c.arc(0, 1.0, 0.1, 0, 7); c.fill(); flower(c, 0, 1, 0.07, "#efe6d2"); }
    },
    panels: [[0, 2.07, 0.2, 1.1, 0.2]],
  },
  jeep: { // army green, dented, sacks on the rack
    body: [0.9, 0.55, 2.1, 0.09, 0.07], win: [1.68, 0.7, 0.27], split: true, nose: [1.3, 0.55], lamp: [0.6, 1.02, 0.12, 0.12], round: true, blink: [0.82, 1.06], bumper: [0.66, 0.09, "0x34323a"], wheel: [0.42, 0.13, 0.78], paint: "#5d6236", load: 0.75, mirrors: true, ppm: 88,
    art: (c, back) => {
      seam(c, -0.86, 1.36, 0.86, 1.36);
      if (!back) for (let i = -3; i < 4; i++) { box(c, "#17141a", i * 0.115 - 0.028, 0.86, i * 0.115 + 0.028, 1.18); box(c, "rgba(255,255,255,.18)", i * 0.115 + 0.028, 0.86, i * 0.115 + 0.036, 1.18); }
      else { seam(c, 0, 1.36, 0, 0.66); seam(c, -0.8, 0.7, 0.8, 0.7); plate(c, 0.86, 0.17, true, -0.55); }
      box(c, "#d9a02c", -0.95, 1.4, 0.95, 1.415);
    },
    panels: [],
    more: "  if (BACK > .5) { vec3 u = p - vec3(.22, 1.06, .34); float r = length(u.xy), a = atan(u.x, u.y); o = pick(o, V(length(vec2(max(0., abs(r - .29) - .05), max(0., abs(u.z) - .05))) - .05 + .012 * smoothstep(.2, .7, sin(a * 24.)) * step(.3, r), 40.)); o = pick(o, V(tubeZ(u, .17, .07) - .01, 47.)); o = pick(o, V(tubeZ(u, .06, .1), 48.)); }\n  else { o = pick(o, V(box(q - vec3(.8, 1.12, .3), vec3(.16, .035, .36), .03), 44.)); }\n",
  },
  taxi: { // a small white Maruti with a big opinion of itself
    body: [0.76, 0.36, 1.52, 0.17, 0.17], win: [1.2, 0.56, 0.21], nose: [0.97, 0.4], lamp: [0.55, 0.77, 0.13, 0.085], blink: [0.71, 0.78], bumper: [0.44, 0.1, "0x4a4850"], wheel: [0.29, 0.09, 0.6], paint: "#e9e4da", mirrors: true, grille: [0.77, 0.32, 0.05], ppm: 96,
    art: (c, back) => { box(c, "#1c1820", -0.8, 0.58, 0.8, 0.61); for (let i = 0; i < 26; i++) box(c, i % 2 ? "#1c1820" : "#d9a02c", -0.78 + i * 0.06, 0.61, -0.72 + i * 0.06, 0.65); if (back) { seam(c, -0.52, 0.98, -0.52, 0.66, 0.52, 0.66, 0.52, 0.98); plate(c, 0.76, 0.17, false); } else plate(c, 0.5, 0.17, false); },
    panels: [[0, 1.66, 0.1, 0.52, 0.17]],
    more: "  o = pick(o, V(box(p - vec3(0., 1.65, -.08), vec3(.3, .1, .09), .03), 56.));\n", skins: "  if (id == 56.) return Skin(mix(hex(0xe8b02c), hex(0x17131a), step(.27, abs(p.x))), .6, 0., .25, 0.);\n",
  },
  tempo: { // the Safa tempo: electric, green, and always full
    body: [0.72, 0.42, 1.3, 0.13, 0.0], win: [1.66, 0.52, 0.3], lamp: [0.56, 0.66, 0.06, 0.06], round: true, blink: [0.56, 0.84], bumper: [0.44, 0.045, "0x8a8890"], wheel: [0.27, 0.08, 0.6], paint: "#1f7a4a", ppm: 92,
    art: (c) => { box(c, "#efe8d6", -0.6, 0.72, 0.6, 1.0); c.strokeStyle = "#d9a02c"; c.lineWidth = 0.015; c.strokeRect(-0.6, 0.72, 1.2, 0.28); box(c, "#d9a02c", -0.8, 1.16, 0.8, 1.19); seam(c, -0.7, 1.08, 0.7, 1.08); },
    panels: [[0, 0.86, 0.2, 1.1, 0.26]],
    more: "", // see below: its cabin is open
  },
};
SPECS.tempo.more = /* glsl */ `
  float hood = max(box(p - vec3(0., 1.9, -.9), vec3(.77, .52, 1.12), .14), -box(p - vec3(0., 1.7, -.6), vec3(.66, .5, 1.6), .1)); o = pick(o, V(hood, 57.));
  o = pick(o, V(box(q - vec3(.7, 1.6, .1), vec3(.025, .4, .025), .01), 47.));
  o = pick(o, V(box(p - vec3(0., 1.2, -1.6), vec3(.7, .8, .05), .02), 58.));
  if (BACK > .5) { // two rows of knees and one conversation
    float a = smin(egg(q - vec3(.34, 1.36, -.3), vec3(.21, .3, .17)), ball(q, vec3(.34, 1.62, -.3), .07), .08); o = pick(o, V(a, 59.));
    o = pick(o, V(egg(q - vec3(.34, 1.8, -.28), vec3(.105, .135, .12)), 55.)); o = pick(o, V(egg(q - vec3(.34, 1.83, -.26), vec3(.115, .14, .125)), 63.));
  } else { o = pick(o, V(box(p - vec3(0., 1.68, .04), vec3(.62, .33, .012), .03), 51.)); o = pick(o, V(tubeZ(p - vec3(0., 1.2, .2), .1, .05) - .01, 47.)); o = pick(o, V(egg(p - vec3(0., 1.2, .26), vec3(.09, .09, .035)), 52.)); }
`;
SPECS.tempo.skins = /* glsl */ `
  if (id == 57.) return Skin(mix(hex(0xe6ded0), hex(0x9a8670), fbm(p * vec3(6., 2., 6.)) * .6) * (p.y > 2.05 ? 1. : .9), .3, 0., 0., 0.);
  if (id == 58.) return Skin(hex(0x241c24), .1, 0., 0., 0.);
  if (id == 59.) return Skin(p.x < 0. ? mix(hex(0xa8242a), hex(0xd9a02c), step(.8, fract(p.y * 14.))) : mix(hex(0x5a3a80), hex(0x3a2458), noise(p * 20.)), .1, 0., 0., 1.);
  if (id == 63.) return Skin(mix(hex(0x1c161a), hex(0x3c302e), noise(vec3(p.x * 60., p.y * 6., p.z * 9.))), .5, 0., 0., 0.);
`;

const f = (n: number) => n.toFixed(4);
const COMMON = /* glsl */ `
uniform sampler2D art;
float relief(vec3 p, float id) { if (id == 60.) return (fbm(p * vec3(6., 9., 6.)) - .5) * .05; return noise(p * 22.) * .003; }
Skin iron(vec3 p, vec3 n, float id) { float g = fbm(p * 5.);
  if (id == 40.) return Skin(mix(hex(0x2a262a), hex(0x7a6350), g * .7), .12, 0., 0., 0.);
  if (id == 42.) return Skin(hex(0xd21c1c) * (.75 + .35 * step(.2, abs(fract(p.x * 24.) - .5))), .8, 0., .3, 0.);
  if (id == 43.) return Skin(hex(0xe8921e), .8, 0., .2, 0.);
  if (id == 47.) return Skin(mix(hex(0xd8d4cc), hex(0x8a6a50), smoothstep(.55, .8, g)), .85, .7, 0., 0.);
  if (id == 48.) return Skin(mix(hex(0x2a282e), hex(0x4a4040), g), .35, 0., 0., 0.);
  if (id == 52.) return Skin(hex(0xfff0c8) * (.86 + .2 * step(.3, abs(fract(p.x * 30.) - .5))), .9, 0., .4, 0.);
  if (id == 55.) return Skin(hex(0xb87a4c), .3, 0., 0., 0.);
  if (id == 61.) return Skin(mix(hex(0xc89a5c), hex(0x8a6436), noise(p * 60.)), .1, 0., 0., 0.);
  return Skin(vec3(.5), .2, 0., 0., 0.); }
`;
function build(name: string, s: Spec, back: boolean): Shot & { panels: number[][] } {
  const [w, y0, y1, r, taper] = s.body, [wy, ww, wh] = s.win, nose = !back && s.nose, [lx, ly, lw, lh] = s.lamp, [by, bh, bc] = s.bumper, [tr, tw, tx] = s.wheel, face = nose ? nose[1] : 0.16;
  const deep = 1.5, open = name === "tempo", lamp = back ? [Math.min(w - 0.12, lx + 0.12), ly, Math.min(0.1, lw), Math.max(0.14, lh)] : [lx, ly, lw, lh], top = y1 + 0.06;
  const map = COMMON + /* glsl */ `
#define BACK ${back ? "1." : "0."}
V map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); V o = V(9., 0.);
  float slim = 1. - ${f(taper)} * smoothstep(${f(wy - wh)}, ${f(y1)}, p.y); vec3 b = vec3(p.x / slim, p.yz);
  float crown = .05 * p.x * p.x; // the roof sheds rain
  float hull = box(b - vec3(0., ${f((y0 + y1) / 2)} - crown * smoothstep(${f(wy)}, ${f(y1)}, p.y), ${f(0.16 - deep)}), vec3(${f(w)}, ${f((y1 - y0) / 2)}, ${f(deep)}), ${f(r)}) * .85;
  ${open ? "" : `vec3 g = ${s.split && !back ? `vec3(abs(b.x) - ${f(ww / 2 + 0.02)}, b.y, b.z)` : "b"} - vec3(0., ${f(wy)}, .16); float gw = ${f(s.split && !back ? ww / 2 - 0.02 : ww)};
  float hole = box(g, vec3(gw, ${f(wh)}, .08), .07); hull = smax(hull, -hole, .02);
  o = pick(o, V(box(g + vec3(0., 0., .07), vec3(gw + .02, ${f(wh + 0.02)}, .015), .06), 51.));
  o = pick(o, V(max(box(g, vec3(gw + .022, ${f(wh + 0.022)}, .012), .07), -box(g, vec3(gw - .006, ${f(wh - 0.006)}, .2), .065)), 48.)); // rubber seal`}
  o = pick(o, V(hull, 44.));
  ${nose ? `o = pick(o, V(smax(box(p - vec3(0., ${f((y0 + nose[0]) / 2)}, ${f(nose[1] / 2)}), vec3(${f(w * (name === "jeep" ? 0.78 : 0.97))}, ${f((nose[0] - y0) / 2)}, ${f(nose[1] / 2)}), ${f(r * 0.7)}), dot(p - vec3(0., ${f(nose[0])}, ${f(nose[1] * 0.45)}), normalize(vec3(0., 1., .3))), .06), 44.));` : ""}
  // wheels, bumper, lamps in their rings
  { vec3 u = q - vec3(${f(tx)}, ${f(tr)}, ${f(face - tr - 0.12)}); float a = atan(u.y, u.z); ${open && !back ? "u.x = p.x; u.z -= .1;" : ""} o = pick(o, V(tubeX(u, ${f(tr - 0.03)}, ${f(tw - 0.03)}) - .03 + .009 * smoothstep(.2, .6, sin(a * 30. + sign(u.x) * 1.5)) * smoothstep(${f(tr - 0.06)}, ${f(tr - 0.02)}, length(u.yz)), 40.)); }
  o = pick(o, V(box(vec3(p.x, p.y, p.z + p.x * p.x * .06) - vec3(0., ${f(by)}, ${f(face + 0.06)}), vec3(${f(w * 0.98)}, ${f(bh)}, .07), .035), 53.));
  ${s.round && !back ? `o = pick(o, V(tubeZ(q - vec3(${f(lamp[0])}, ${f(lamp[1])}, ${f(face)}), ${f(lamp[2] + 0.01)}, .035) - .012, 47.)); o = pick(o, V(egg(q - vec3(${f(lamp[0])}, ${f(lamp[1])}, ${f(face + 0.045)}), vec3(${f(lamp[2])}, ${f(lamp[3])}, .04)), 52.));`
    : `o = pick(o, V(box(q - vec3(${f(lamp[0])}, ${f(lamp[1])}, ${f(face)}), vec3(${f(lamp[2] + 0.018)}, ${f(lamp[3] + 0.018)}, .025), .025), 48.)); o = pick(o, V(box(q - vec3(${f(lamp[0])}, ${f(lamp[1])}, ${f(face + 0.02)}), vec3(${f(lamp[2])}, ${f(lamp[3])}, .025), .025), ${back ? "42." : "52."}));`}
  o = pick(o, V(box(q - vec3(${f(back ? lamp[0] : s.blink[0])}, ${f(back ? lamp[1] + lamp[3] + 0.07 : s.blink[1])}, ${f(face + 0.01)}), vec3(${f(back ? lamp[2] : 0.06)}, .035, .025), .015), 43.));
  ${s.grille && !back ? `o = pick(o, V(box(p - vec3(0., ${f(s.grille[0])}, ${f(face)}), vec3(${f(s.grille[1])}, ${f(s.grille[2])}, .02), .02) + .01 * step(.5, fract(p.y * 26.)), 48.));` : ""}
  ${s.mirrors ? `o = pick(o, V(min(cap(q, vec3(${f(w * 0.93)}, ${f(wy + wh * 0.5)}, .05), vec3(${f(w + 0.13)}, ${f(wy + wh * 0.3)}, .15), .013), box(q - vec3(${f(w + 0.14)}, ${f(wy - wh * 0.1)}, .15), vec3(.055, ${f(wh * 0.38)}, .025), .025)), 48.));` : ""}
  ${!back && !open ? `o = pick(o, V(min(cap(p, vec3(${f(-ww * 0.7)}, ${f(wy - wh - 0.01)}, .19), vec3(${f(-ww * 0.15)}, ${f(wy - wh * 0.3)}, .15), .009), cap(p, vec3(${f(ww * 0.12)}, ${f(wy - wh - 0.01)}, .19), vec3(${f(ww * 0.66)}, ${f(wy - wh * 0.3)}, .15), .009)), 48.));` : ""}
  ${s.load ? /* glsl */ `{ // the rack: bedding rolls, a tin trunk, sacks, a basket, all roped down
    float k = ${f(s.load)}; vec3 u = p - vec3(0., ${f(top)}, -.45); u /= k; vec3 v = vec3(abs(u.x), u.yz);
    o = pick(o, V((min(max(box(u - vec3(0., .1, 0.), vec3(1.08, .012, .5), .005), .0), min(box(u - vec3(0., .2, .5), vec3(1.08, .014, .014), .005), box(u - vec3(0., .03, .5), vec3(1.08, .014, .014), .005))) + 0.) * k, 47.));
    o = pick(o, V(max(box(u - vec3(0., .11, .5), vec3(1.08, .1, .012), .003), abs(fract(u.x * 4.) - .5) / 4. - .013) * k * .7, 47.));
    o = pick(o, V((tubeX(u - vec3(-.62, .31, .12), .2, .4) - .03 - .02 * noise(u * 6.)) * k, 60.));
    o = pick(o, V(box(u - vec3(.12, .3, .05), vec3(.3, .2, .3), .02) * k, 62.));
    o = pick(o, V((smin(egg(u - vec3(.72, .3, .08), vec3(.34, .22, .3)), egg(u - vec3(.62, .48, -.05), vec3(.28, .15, .25)), .05) - .015 * noise(u * 9.)) * k, 61.));
    o = pick(o, V((egg(u - vec3(-.25, .53, -.1), vec3(.36, .15, .25)) - .02 * noise(u * 5.)) * k, 64.));
    o = pick(o, V(min(cap(u, vec3(-1.05, .18, .52), vec3(-.2, .55, .2), .012), min(cap(u, vec3(-.2, .55, .2), vec3(.45, .2, .52), .012), cap(u, vec3(.4, .2, .52), vec3(.8, .5, .3), .012))) * k, 65.));
  }` : ""}
${s.more ?? ""}  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
${s.skins ?? ""}  if (id == 44.) { vec3 solid = hex(0x${s.paint.slice(1)}) * mix(vec3(1.), vec3(.8, .72, .62), fbm(p * 4.) * .8); if (n.z < .35) return Skin(solid, .7, .02, 0., 0.); vec3 c = pow(texture(art, vec2(p.x / ${f(w * 2)} + .5, (p.y - ${f(y0)}) / ${f(y1 - y0)})).rgb, vec3(2.2)); return Skin(c, .72, .02, .02, 0.); }
  if (id == 51.) { // glass: evening sky across the top, and who is behind it
    vec2 u = vec2(p.x, p.y - ${f(wy)}); vec3 c = mix(hex(0x1c2232), hex(0x7a8fb0), smoothstep(${f(-wh * 0.2)}, ${f(wh)}, u.y + u.x * .12)); c = mix(c, hex(0xc8a0a0), step(abs(fract(u.x * .75 + u.y * .75 + .3) - .5), .07) * .55);
    float who = 9.; ${back ? `for (int i = 0; i < 5; i++) { float x = (float(i) - 2.) * ${f(ww * 0.42)}; who = min(who, min(length((u - vec2(x, ${f(-wh * 0.2)} + .04 * sin(float(i) * 2.3))) * vec2(1.15, 1.)) - .1, length((u - vec2(x, ${f(-wh * 1.15)})) * vec2(.8, 1.)) - .17)); }` : `for (int i = 0; i < 2; i++) { float x = i == 0 ? ${f(ww * 0.5)} : ${f(-ww * 0.5)}; who = min(who, min(length((u - vec2(x, ${f(-wh * 0.05)} - .04 * float(i))) * vec2(1.15, 1.)) - .11, length((u - vec2(x, ${f(-wh * 1.1)})) * vec2(.75, 1.)) - .2)); } who = min(who, abs(length(u - vec2(${f(ww * 0.5)}, ${f(-wh * 0.95)})) - .19) - .012);`}
    c = mix(c, hex(0x120d16), smoothstep(.012, -.012, who) * .82);
    ${back ? "" : `float fringe = ${f(wh - 0.075)} + .03 * abs(sin(p.x * 22.)); c = mix(c, mix(hex(0xa8242a), hex(0xd9a02c), step(.5, fract(p.x * 3.5))), step(fringe, u.y));`}
    return Skin(c, .95, .1, 0., 0.); }
  if (id == 53.) return Skin(mix(hex(${bc}), hex(0x5a4030), smoothstep(.55, .8, fbm(p * 7.)) * .6), .5, ${bc === "0xc8c2b8" ? ".5" : ".05"}, 0., 0.);
  if (id == 60.) return Skin(mix(hex(0xa8483c), hex(0xd9b48a), step(.5, fract(p.x * 9.))), .05, 0., 0., 1.);
  if (id == 62.) return Skin(mix(hex(0x3a5c78), hex(0x8a5a3c), smoothstep(.5, .75, fbm(p * 8.))) * (1. - .5 * line(fract(p.x * 4.) - .5, .03)), .5, .25, 0., 0.);
  if (id == 64.) return Skin(mix(hex(0x4a6a3c), hex(0x34482c), noise(p * 8.)), .15, 0., 0., 0.);
  if (id == 65.) return Skin(hex(0xd8c090), .1, 0., 0., 0.);
  return iron(p, n, id);
}`;
  const panels = name === "bus" && back ? [[0, 2.79, 0.2, 2, 0.31], [0, 1.15, 0.2, 1.62, 0.3]] : name === "micro" && back ? [[0, 0.78, 0.2, 0.76, 0.1], s.panels[0]] : name === "coach" && back ? [[0, 2.76, 0.2, 2.05, 0.2]] : name === "microbus" && back ? [] : s.panels;
  return { sculpture: { key: `${name}-${back ? "back" : "front"}`, map }, values: {}, get art() { return sheet(s, back); }, room: [3.6, open ? 3.8 : y1 + 1.6, 0.6], ppm: s.ppm, panels };
}
export const VEHICLES: Record<string, Shot & { panels: number[][] }> = {};
for (const [name, s] of Object.entries(SPECS)) for (const back of [true, false]) VEHICLES[`${name}-${back ? "back" : "front"}`] = build(name, s, back);

const tractor = (back: boolean) => COMMON + /* glsl */ `
#define BACK ${back ? "1." : "0."}
float tyre(vec3 u, float r, float w, float n) { float a = atan(u.y, u.z), l = length(u.yz); float lug = smoothstep(.0, .35, sin(a * n + abs(u.x) * 26.)); return length(vec2(max(0., abs(l - r * .8) - r * .1), max(0., abs(u.x) - w + .05))) - r * .1 + .02 * (1. - lug) * smoothstep(r * .8, r * .95, l); }
V map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz); V o = V(9., 0.); float s = BACK > .5 ? 1. : -1.; vec3 z = vec3(q.x, q.y, q.z * s); // z runs to the back
  o = pick(o, V(tyre(z - vec3(.76, .74, .1), .74, .2, 18.), 40.)); o = pick(o, V(tubeX(z - vec3(.76, .74, .1), .42, .06) - .01, 45.));
  o = pick(o, V(tyre(z - vec3(.62, .4, -1.75), .4, .11, 14.), 40.)); o = pick(o, V(tubeX(z - vec3(.62, .4, -1.75), .22, .06), 45.));
  o = pick(o, V(min(box(z - vec3(0., .4, -1.75), vec3(.6, .05, .06), .02), box(z - vec3(0., .74, .1), vec3(.7, .12, .14), .05)), 48.));
  float rr = length(z.yz - vec2(.74, .1)); o = pick(o, V(max(max(abs(rr - .84) - .018, abs(z.x - .72) - .22), .74 - z.y + .1), 44.)); // mudguards
  o = pick(o, V(smin(box(z - vec3(0., 1.12, -1.25), vec3(.25, .25, .72), .1), box(z - vec3(0., 1.18, -.6), vec3(.28, .22, .15), .06), .05), 44.));
  o = pick(o, V(box(z - vec3(0., .82, -.6), vec3(.17, .2, 1.1), .05), 48.));
  o = pick(o, V(box(p - vec3(0., 1.08, 1.96), vec3(.2, .19, .03), .03) + .01 * step(.5, fract(p.x * 26.)) + BACK * 9., 48.));
  o = pick(o, V(tubeZ(q - vec3(.36, 1.16, 1.7), .085, .05) - .01 + BACK * 9., 47.)); o = pick(o, V(egg(q - vec3(.36, 1.16, 1.76), vec3(.08, .08, .035)) + BACK * 9., 52.));
  o = pick(o, V(box(q - vec3(.72, 1.4, .72), vec3(.05, .07, .03), .02) + (1. - BACK) * 9., 42.));
  o = pick(o, V(min(cap(z, vec3(.17, 1.3, -1.3), vec3(.17, 2.0, -1.3), .035), 9.), 48.)); // exhaust
  o = pick(o, V(smin(box(z - vec3(0., 1.18, .2), vec3(.24, .05, .22), .04), box(z - vec3(0., 1.42, .42), vec3(.22, .2, .04), .04), .06), 48.));
  o = pick(o, V(box(z - vec3(0., .52, .75), vec3(.05, .05, .2), .01), 47.)); // tow bar
  // the driver, in a straw hat, with a scarf against the dust
  float t = smin(egg(z - vec3(0., 1.5, .1), vec3(.21, .32, .16)), cap(q, vec3(0., 1.72, .1 * s), vec3(.17, 1.7, .1 * s), .075), .08);
  t = smin(t, min(cone(z, vec3(.21, 1.7, .08), vec3(.33, 1.45, -.12), .065, .055), cone(z, vec3(.33, 1.45, -.12), vec3(.17, 1.4, -.42), .055, .045)), .03); o = pick(o, V(t, 59.));
  o = pick(o, V(min(ball(z, vec3(.17, 1.41, -.45), .055), egg(z - vec3(0., 2.0, .06), vec3(.105, .135, .125))), 55.));
  o = pick(o, V(min(cone(z, vec3(.1, 1.2, .1), vec3(.2, 1.12, -.35), .1, .08), cone(z, vec3(.2, 1.12, -.35), vec3(.2, .75, -.45), .075, .05)), 58.));
  o = pick(o, V(cap(p, vec3(-.09, 1.8, .06 * s), vec3(.09, 1.8, .06 * s), .055), 60.));
  o = pick(o, V((length(vec2(length(z.xz - vec2(0., -.44)) - .2, z.y - 1.4)) - .016), 48.));
  float hr = length(z.xz - vec2(0., .06)); o = pick(o, V(min(max(abs(p.y - 2.09 + hr * .22) - .014, hr - .34), egg(z - vec3(0., 2.1, .06), vec3(.14, .13, .14))) * .8, 61.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  if (id == 44.) return Skin(mix(mix(hex(0xb3221e), hex(0xe8dcc4), step(abs(p.y - 1.2), .03) * step(abs(p.x), .3)), hex(0x6a4630), smoothstep(.45, .8, fbm(p * 5.)) * .75), .55, .03, 0., 0.);
  if (id == 45.) return Skin(mix(hex(0xd8a42c), hex(0x7a5a38), fbm(p * 6.)), .4, 0., 0., 0.);
  if (id == 58.) return Skin(hex(0x4a4038), .1, 0., 0., 0.);
  if (id == 59.) return Skin(mix(hex(0x3f6494), hex(0x86a0bc), fbm(p * 9.) * .6), .1, 0., 0., 1.);
  if (id == 60.) return Skin(hex(0xb03a30), .1, 0., 0., 1.);
  if (id == 61.) return Skin(mix(hex(0xd0a860), hex(0x9a7438), step(.6, fract(length(p.xz) * 34.)) * .6), .1, 0., 0., 0.);
  return iron(p, n, id);
}`;
for (const back of [true, false]) VEHICLES[`tractor-${back ? "back" : "front"}`] = { sculpture: { key: `tractor-${back}`, map: tractor(back) }, values: {}, room: [3.2, 3.6, 0.7], ppm: 90, panels: [] };
