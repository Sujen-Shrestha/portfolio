/** Front-facing caricatures for the painted scenes: big heads, bigger grins. */
import { Kit } from "./kit";
import * as THREE from "three";

type Face = {
  skin: string; shirt: string; collar?: string; wide?: number; jaw?: number; nose?: number; brow: string; browTilt: number; browSize?: number;
  grin?: number; gold?: number; eye?: number; shades?: string; hair: (h: Kit) => void; extra?: (h: Kit) => void; body?: (b: Kit) => void;
};
const HAIR = "#1c1420";
const strands = (h: Kit, color: string, n: number, y: number, r: number, size: number) => {
  for (let i = 0; i < n; i++) { const a = Math.PI * (i / (n - 1)); h.ball(color, size, [Math.cos(a) * r, y + Math.sin(a) * r * 0.55, -0.05], [1, 1.1, 1.3]); }
};
const moustache = (h: Kit, color: string, len: number, thick: number, curl: number) => {
  for (const s of [-1, 1]) { h.limb(color, [s * 0.05, -0.2, 0.93], [s * len * 0.6, -0.25, 0.86], thick); h.limb(color, [s * len * 0.6, -0.25, 0.86], [s * len, -0.25 + curl, 0.7], thick * 0.62); }
};

export const FACES: Record<string, Face> = {
  player: { skin: "#dda06e", shirt: "#2456c9", brow: HAIR, browTilt: 0.12, grin: 1, hair: (h) => { h.add(new THREE.SphereGeometry(1.08, 40, 24, 0, Math.PI * 2, 0, 1.25), "#e02435", [0, 0.08, -0.06]); h.box("#ffffff", [0.24, 0.12, 1.7], [0, 1.12, -0.1], [0, 0, 0], 0.05); h.box("#201830", [1.6, 0.16, 0.25], [0, 0.68, 0.84], [0, 0, 0], 0.08); } },
  police: { skin: "#d2935f", shirt: "#8fb4e8", brow: HAIR, browTilt: -0.3, browSize: 1.4, grin: -0.6, jaw: 1.15, hair: (h) => { h.add(new THREE.SphereGeometry(1.1, 40, 24, 0, Math.PI * 2, 0, 1.22), "#ffffff", [0, 0.1, -0.06]); h.box("#1f55d6", [1.8, 0.18, 0.3], [0, 0.66, 0.86], [0, 0, 0], 0.08); }, extra: (h) => moustache(h, HAIR, 0.62, 0.13, -0.05), body: (b) => { b.box("#d6ec3c", [1.7, 1.2, 0.16], [0, -0.35, 0.52], [0, 0, 0], 0.1); b.box("#f4f6ff", [1.72, 0.16, 0.2], [0, -0.3, 0.55]); b.limb("#c4ccdf", [0.2, 0.35, 0.62], [0.45, 0.05, 0.68], 0.05); } },
  chiya: { skin: "#ecb588", shirt: "#f0529c", brow: HAIR, browTilt: 0.18, browSize: 0.7, eye: 1.25, nose: 0.75, jaw: 0.85, grin: 1.1, hair: (h) => { h.add(new THREE.SphereGeometry(1.05, 40, 24, 0, Math.PI * 2, 0, 1.45), HAIR, [0, 0.06, -0.12]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) h.ball(HAIR, 0.24 - i * 0.025, [s * (1.0 + i * 0.06), -0.25 - i * 0.34, 0.05]); for (const s of [-1, 1]) h.ball("#ffb52e", 0.12, [s * 1.18, -1.42, 0.05]); }, extra: (h) => { h.ball("#e2333a", 0.07, [0, 0.42, 0.95]); h.ball("#ffd34d", 0.05, [0.17, -0.12, 1.02]); for (const s of [-1, 1]) h.ball("#ff9a9a", 0.17, [s * 0.55, -0.22, 0.72], [1, 0.7, 0.4]); } },
  thule: { skin: "#dc9c69", shirt: "#ffc21f", wide: 1.4, jaw: 1.35, nose: 1.4, brow: HAIR, browTilt: 0.06, browSize: 1.5, grin: 1.15, gold: 1, eye: 0.8, hair: (h) => { h.add(new THREE.TorusGeometry(0.93, 0.13, 12, 40), "#d8232f", [0, 0.42, -0.04], [Math.PI / 2 - 0.1, 0, 0]); }, extra: (h) => { h.torus("#ffd34d", 0.12, 0.035, [1.02, -0.25, 0.05]); h.limb("#7a3a2a", [0.45, 0.25, 0.83], [0.6, -0.05, 0.78], 0.025); }, body: (b) => { for (const s of [-1, 1]) b.ball("#dc9c69", 0.5, [s * 1.15, 0.2, 0]); for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; b.ball("#ffd34d", 0.085, [Math.cos(a) * 0.55, 0.45 + Math.sin(a) * 0.45, 0.55]); } } },
  baje: { skin: "#cd8e5e", shirt: "#f1ead8", nose: 1.35, jaw: 0.85, brow: "#ffffff", browTilt: 0.2, browSize: 1.7, grin: 1.05, gold: -1, hair: (h) => { strands(h, "#f3f0ee", 9, 0.1, 0.98, 0.17); const t = h.group([0, 0.72, -0.05], [0, 0, -0.16]); t.cyl("#e8475c", 0.72, 0.98, 0.72, [0, 0.2, 0]); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { const a = ((i + (r % 2) * 0.5) / 8.5) * Math.PI, q = 0.99 - r * 0.075; t.box(["#ffd34d", "#27409c", "#ffffff", "#1d8f63"][(i + r) % 4], [0.13, 0.13, 0.06], [Math.cos(a) * q, r * 0.2 - 0.02, Math.sin(a) * q], [0, Math.PI / 2 - a, 0.78], 0.02); } }, extra: (h) => { moustache(h, "#ffffff", 0.7, 0.13, 0.12); for (const s of [-1, 1]) for (const y of [0, 0.1]) h.limb("#83492a", [s * 0.62, 0.1 - y, 0.72], [s * 0.82, 0.14 - y * 1.6, 0.5], 0.02); }, body: (b) => b.box("#4a4658", [1.5, 1.4, 0.3], [0, -0.45, 0.42], [0, 0, 0], 0.12) },
  momo: { skin: "#e8ae80", shirt: "#8a3fd1", wide: 1.15, jaw: 1.1, brow: HAIR, browTilt: 0.1, browSize: 0.9, grin: 1.15, eye: 1.1, hair: (h) => { h.add(new THREE.SphereGeometry(1.05, 40, 24, 0, Math.PI * 2, 0, 1.35), HAIR, [0, 0.08, -0.12]); const m = h.group([0, 1.28, -0.1]); m.ball("#fff3df", 0.62, [0, 0, 0], [1, 0.72, 1]); for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; m.limb("#eed8b4", [Math.cos(a) * 0.55, 0.05, Math.sin(a) * 0.55], [Math.cos(a) * 0.1, 0.5, Math.sin(a) * 0.1], 0.065); } }, extra: (h) => { h.ball("#e2333a", 0.08, [0, 0.42, 0.95]); for (const s of [-1, 1]) h.ball("#ffd34d", 0.12, [s * 1.0, -0.4, 0.1]); }, body: (b) => b.box("#ffffff", [1.1, 1.1, 0.16], [0, -0.55, 0.52], [0, 0, 0], 0.08) },
  yeti: { skin: "#a9c4e6", shirt: "#e9f1ff", wide: 1.5, jaw: 1.3, nose: 0.9, brow: "#ffffff", browTilt: 0.08, browSize: 1.9, grin: 1.2, eye: 1.05, hair: (h) => { for (let i = 0; i < 19; i++) { const a = -0.7 + (i / 18) * (Math.PI + 1.4); h.cone(i % 2 ? "#ffffff" : "#dce8fb", 0.24, 0.62, [Math.cos(a) * 1.08, Math.sin(a) * 1.05 + 0.03, 0], [0, 0, a - Math.PI / 2]); } for (let i = 0; i < 7; i++) h.cone("#ffffff", 0.2, 0.55, [-0.72 + i * 0.24, -1.0 - Math.sin((i / 6) * Math.PI) * 0.3, 0.45], [Math.PI, 0, 0]); }, extra: (h) => { for (const s of [-1, 1]) h.cone("#ffffff", 0.08, 0.26, [s * 0.36, -0.3, 0.92], [0, 0, 0]); }, body: (b) => { for (let y = 0; y < 3; y++) for (let x = -3; x <= 3; x++) b.cone(y % 2 ? "#ffffff" : "#dce8fb", 0.24, 0.5, [x * 0.36 + (y % 2) * 0.15, 0.3 - y * 0.35, 0.5], [Math.PI - 0.2, 0, 0]); b.torus("#ffd34d", 0.5, 0.06, [0, 0.35, 0.55], [0.4, 0, 0]); } },
  hero: { skin: "#e6a877", shirt: "#f2a51c", jaw: 1.15, nose: 1.1, brow: HAIR, browTilt: 0.05, grin: 1.1, shades: "#2a1840", hair: (h) => { strands(h, HAIR, 9, 0.25, 0.95, 0.27); h.ball(HAIR, 0.62, [0.1, 1.08, 0.25], [1.5, 0.72, 1.1], [0, 0, 0.12]); h.ball("#3b2d55", 0.17, [0.35, 1.32, 0.72], [2, 0.5, 0.5], [0, 0, 0.1]); for (const s of [-1, 1]) h.box(HAIR, [0.17, 0.62, 0.3], [s * 0.93, -0.05, 0.25]); }, extra: (h) => { h.ball("#ffffff", 0.05, [0.3, -0.52, 1.0]); }, body: (b) => { b.limb("#ffffff", [-0.55, 0.45, 0.4], [0.05, 0.1, 0.62], 0.14); b.limb("#ffffff", [0.05, 0.1, 0.62], [0.35, -0.7, 0.6], 0.13); } },
  dai: { skin: "#d59662", shirt: "#2c2440", wide: 1.15, jaw: 1.2, nose: 1.25, brow: HAIR, browTilt: -0.12, browSize: 1.7, grin: 1.1, gold: 0, hair: (h) => { h.add(new THREE.SphereGeometry(1.06, 40, 24, 0, Math.PI * 2, 0, 1.3), HAIR, [0, 0.06, -0.12]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) h.ball(HAIR, 0.28, [s * 1.0, 0.1 - i * 0.38, -0.2]); h.add(new THREE.TorusGeometry(0.95, 0.14, 12, 40), "#d8232f", [0, 0.48, -0.04], [Math.PI / 2 - 0.12, 0, 0]); }, extra: (h) => moustache(h, HAIR, 1.02, 0.14, 0.34), body: (b) => { for (const s of [-1, 1]) b.box("#40355c", [0.6, 0.9, 0.2], [s * 0.5, 0.05, 0.5], [0, 0, s * 0.45], 0.08); b.box("#e2333a", [0.5, 0.7, 0.1], [0, 0.0, 0.46]); } },
};
/** The player after the bike has died. */
FACES.loser = { ...FACES.player, browTilt: 0.55, browSize: 1.3, grin: -1, eye: 1.3 };

export function caricature(k: Kit, name: string, tilt = 0, turn = 0) {
  const f = FACES[name];
  const w = f.wide ?? 1;
  const b = k.group([0, -1.75, -0.25]);
  b.box(f.shirt, [1.9 * w, 2.0, 1.0], [0, -0.4, 0], [0, 0, 0], 0.42);
  b.limb(f.skin, [0, 0.4, 0], [0, 0.9, 0.1], 0.32);
  f.body?.(b);
  const h = k.group([0, 0, 0], [0.04, turn, tilt]);
  const jaw = f.jaw ?? 1;
  h.ball(f.skin, 0.98, [0, 0.05, 0], [0.95, 1.02, 0.92]);
  h.ball(f.skin, 0.72 * jaw, [0, -0.5, 0.18], [1.08, 0.8, 0.98]);
  for (const s of [-1, 1]) h.ball(f.skin, 0.24, [s * 0.95, 0, 0], [0.6, 1.1, 0.8]);
  const e = f.eye ?? 1;
  if (f.shades) {
    for (const s of [-1, 1]) { h.ball(f.shades, 0.33, [s * 0.36, 0.16, 0.82], [1.12, 0.85, 0.35]); h.ball("#ff8a5a", 0.12, [s * 0.36 - 0.1, 0.25, 0.94], [1.4, 0.5, 0.2]); }
    h.limb("#ffd34d", [-0.1, 0.22, 0.95], [0.1, 0.22, 0.95], 0.04);
  } else {
    for (const s of [-1, 1]) {
      h.ball("#fffaf0", 0.23 * e, [s * 0.34, 0.16, 0.8], [1, 1.05, 0.6]);
      h.ball("#2a1420", 0.105 * e, [s * 0.32, 0.13, 0.94], [1, 1, 0.5]);
      h.add(new THREE.SphereGeometry(0.035 * e, 10, 8), "#ffffff", [s * 0.32 - 0.04, 0.19, 1.0], [0, 0, 0], [1, 1, 1], 0);
      h.limb(f.brow, [s * 0.12, 0.44 + f.browTilt * 0.35, 0.92], [s * 0.6, 0.48 - f.browTilt * 0.35, 0.74], 0.055 * (f.browSize ?? 1));
    }
  }
  h.ball(f.skin, 0.2 * (f.nose ?? 1), [0, -0.07, 1.02], [1, 0.95, 1]);
  const g = f.grin ?? 1;
  if (g > 0) { // a huge grin, teeth and all
    const m = h.group([0, -0.36, 0.72 + jaw * 0.13], [-0.1, 0, 0.04], g);
    const half = (r: number) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    m.add(half(0.46), "#6a1730", [0, 0, 0], [0, 0, 0], [1.2, 0.86, 0.4]);
    m.add(half(0.3), "#f0788a", [0, -0.17, 0.09], [0, 0, 0], [1, 0.62, 0.35], 0);
    // One bright row of teeth following the curve of the smile.
    for (let i = 0; i < 8; i++) {
      const x = -0.385 + i * 0.11;
      if (f.gold === -1 && i === 5) continue;
      m.box(f.gold !== undefined && f.gold >= 0 && i === 5 - f.gold ? "#ffc21f" : "#fffdf2", [0.112, 0.17 - Math.abs(x) * 0.12, 0.05], [x, -0.075 + Math.abs(x) * 0.05, 0.19 - x * x * 0.55], [0, x * 0.9, 0], 0.02).children.forEach((o) => (o.visible = false));
    }
    for (const s of [-1, 1]) h.ball(f.skin, 0.15, [s * 0.6 * g, -0.34, 0.68], [1, 1, 0.7]);
  } else if (g === -1) { // a wail
    h.ball("#6a1730", 0.36, [0, -0.6, 0.72], [1, 0.95, 0.5]); h.ball("#f0788a", 0.2, [0, -0.74, 0.84], [1, 0.6, 0.4]);
    for (const s of [-1, 1]) h.ball("#8fd6ff", 0.09, [s * 0.52, -0.12, 0.88], [0.8, 1.5, 0.6]);
  } else h.limb("#5a1024", [-0.26, -0.58, 0.84], [0.26, -0.55, 0.84], 0.055);
  f.hair(h);
  f.extra?.(h);
}
