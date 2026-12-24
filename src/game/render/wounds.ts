/** Where the road has given way: tar broken down to the dirt, potholes dry and flooded, washed-out hollows, and what has crumbled off. Painted once for each map, in its own colours. */
import { next } from "../sim/rng";
import type { Theme } from "./themes";

/** Each is painted square, as seen from above, with the far side at the top. */
export const CELL = 512;
const ACROSS = 4, DOWN = 3;
/** Which pictures show what. */
export const WOUND = { patch: [0, 1, 2], hole: [3, 4], chips: [5, 6, 7], hollow: [8, 9], pool: [10], stones: [11] } as const;

type Point = [number, number];
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

function paint(t: Theme): HTMLCanvasElement {
  const cv = Object.assign(document.createElement("canvas"), { width: CELL * ACROSS, height: CELL * DOWN }), c = cv.getContext("2d")!;
  const s = { rng: 911 }, r = () => next(s), dim = t.night ? rgb(t.night).map((v) => v / 255) : [1, 1, 1];
  /** A colour of the place, lighter or darker, as the light there leaves it. */
  const mix = (hex: string, k = 1, a = 1) => `rgba(${rgb(hex).map((v, i) => Math.round(Math.min(255, v * k) * dim[i]))},${a})`;
  const [tar, dirt] = [t.tar[0], t.dirt[0]];

  /** A ragged outline: broad lobes, then the bites taken out of them. */
  const ragged = (cx: number, cy: number, rx: number, ry: number, bite: number): Point[] => {
    const waves = [2, 3, 5].map((n) => [n, r() * 7, (0.17 / n) * 2] as const), out: Point[] = [];
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; let k = 1 + (r() - 0.5) * bite; for (const [n, at, big] of waves) k += Math.sin(a * n + at) * big * 0.75; out.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return out;
  };
  const trace = (p: Point[], dy = 0) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))); c.closePath(); };
  const soft = (x: number, y: number, k: number, color: (a: number) => string, a: number) => { const g = c.createRadialGradient(x, y, 0, x, y, k); g.addColorStop(0, color(a)); g.addColorStop(1, color(0)); c.fillStyle = g; c.fillRect(x - k, y - k, k * 2, k * 2); };
  /** One stone or lump of tar: its shadow, its body, and the light on top. */
  const stone = (x: number, y: number, k: number, hex: string) => {
    const n = 6 + Math.floor(r() * 3), turn = r() * 7, pts: Point[] = Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2, q = k * (0.75 + r() * 0.4); return [x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q * 0.9]; });
    c.fillStyle = "rgba(14,8,18,.5)"; c.beginPath(); c.ellipse(x + k * 0.3, y + k * 0.45, k * 1.25, k * 0.85, 0, 0, 7); c.fill();
    c.fillStyle = mix(hex, 0.72); trace(pts); c.fill();
    c.fillStyle = mix(hex, 1.12); trace(pts.map(([a, b]) => [x + (a - x) * 0.72 - k * 0.12, y + (b - y) * 0.62 - k * 0.24])); c.fill();
    if (k > 5) { c.fillStyle = mix(hex, 1.4, 0.8); trace(pts.map(([a, b]) => [x + (a - x) * 0.34 - k * 0.26, y + (b - y) * 0.26 - k * 0.4])); c.fill(); }
  };
  const grit = (n: number, x: number, y: number, rx: number, ry: number, hexes: string[], big: number) => { for (let i = 0; i < n; i++) { const a = r() * 7, d = Math.sqrt(r()); stone(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, big * (0.3 + r() ** 3), hexes[Math.floor(r() * hexes.length)]); } };
  /** Cracks running out from the edge, each forking once or twice. */
  const cracks = (p: Point[], cx: number, cy: number, n: number) => {
    for (let i = 0; i < n; i++) {
      let [x, y] = p[Math.floor(r() * p.length)], a = Math.atan2(y - cy, x - cx) + (r() - 0.5); const steps = 4 + Math.floor(r() * 5);
      c.beginPath(); c.moveTo(x, y);
      for (let k = 0; k < steps; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * 13; y += Math.sin(a) * 13; c.lineTo(x, y); }
      c.strokeStyle = "rgba(12,7,18,.62)"; c.lineWidth = 1.6 + r() * 2.4; c.stroke();
    }
  };
  /** Broken through the tar: the far wall of the break faces us, the near one shows only its lit lip. */
  const broken = (rx: number, ry: number, deep: number, flooded: boolean) => {
    const cx = 256, cy = 256, p = ragged(cx, cy, rx, ry, 0.13), inside = (f: () => void) => { c.save(); trace(p); c.clip(); f(); c.restore(); };
    for (let i = 0; i < 26; i++) { const [x, y] = p[Math.floor(r() * p.length)]; soft(x, y, 24 + r() * 34, (a) => mix(dirt, 0.95, a), 0.34); } // dirt dragged out by wheels
    cracks(p, cx, cy, 34);
    // The surface sagging in toward the break.
    c.lineJoin = "round"; for (const [wide, a] of [[26, 0.13], [14, 0.2], [6, 0.3]]) { trace(p); c.strokeStyle = `rgba(12,7,18,${a})`; c.lineWidth = wide; c.stroke(); }
    inside(() => {
      c.fillStyle = mix(tar, 0.36); c.fillRect(0, 0, 512, 512); // the cut face of the tar
      for (let i = 0; i < 260; i++) { c.fillStyle = mix(tar, 0.5 + r() * 0.6, 0.6); c.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 2); }
      const floor = p.map(([x, y]): Point => [cx + (x - cx) * 0.985, y + deep]);
      c.save(); trace(floor); c.clip();
      const g = c.createLinearGradient(0, cy - ry, 0, cy + ry);
      g.addColorStop(0, mix(dirt, 0.55)); g.addColorStop(0.35, mix(dirt, 0.82)); g.addColorStop(1, mix(dirt, 1.06)); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 22; i++) soft(cx + (r() - 0.5) * rx * 2, cy + (r() - 0.5) * ry * 2, 18 + r() * 44, (a) => mix(dirt, i % 2 ? 0.55 : 1.22, a), 0.34);
      for (let i = 0; i < 2600; i++) { c.fillStyle = mix(dirt, 0.45 + r() * 0.95, 0.5); const k = 1 + r() * 2.4; c.fillRect(r() * 512, r() * 512, k * 1.3, k); }
      c.restore();
      if (flooded) pool(cx + 4, cy + deep * 0.7, rx * 0.74, ry * 0.62);
    });
    inside(() => grit(flooded ? 46 : 95, cx, cy + deep * 0.6, rx * 0.95, ry * 0.92, [t.gravel[0], tar, "#8d8790", dirt], 13));
    // Light along the near lip, dark under the far one.
    c.save(); c.beginPath(); c.rect(0, cy + ry * 0.05, 512, 512); c.clip(); trace(p, 1); c.strokeStyle = mix(tar, 1.75, 0.85); c.lineWidth = 3.2; c.stroke(); c.restore();
    c.save(); c.beginPath(); c.rect(0, 0, 512, cy); c.clip(); trace(p); c.strokeStyle = "rgba(8,4,12,.75)"; c.lineWidth = 3; c.stroke(); c.restore();
    for (let i = 0; i < 40; i++) { const [x, y] = p[Math.floor(r() * p.length)], k = 1.03 + r() * 0.28; stone(cx + (x - cx) * k, cy + (y - cy) * k, 2 + r() ** 3 * 9, r() < 0.6 ? tar : t.gravel[0]); } // crumbs
  };
  /** Muddy water with the sky in it. */
  const pool = (cx: number, cy: number, rx: number, ry: number) => {
    const p = ragged(cx, cy, rx, ry, 0.03);
    trace(p); c.strokeStyle = mix(dirt, 0.42, 0.9); c.lineWidth = 11; c.stroke(); // wet earth round it
    c.save(); trace(p); c.clip();
    const g = c.createLinearGradient(0, cy - ry, 0, cy + ry), air = t.sky[t.sky.length - 2], high = t.sky[Math.max(0, t.sky.length - 4)];
    g.addColorStop(0, mix(dirt, 0.4)); g.addColorStop(0.22, mix(high, 0.72)); g.addColorStop(0.75, mix(air, 0.86)); g.addColorStop(1, mix(high, 0.7)); c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    c.fillStyle = mix(air, 1.3, 0.55); for (let i = 0; i < 7; i++) { c.beginPath(); c.ellipse(cx + (r() - 0.5) * rx, cy + (r() - 0.3) * ry, 18 + r() * 40, 1.5 + r() * 3, 0, 0, 7); c.fill(); }
    c.restore();
    trace(p); c.strokeStyle = mix(air, 1.2, 0.5); c.lineWidth = 1.6; c.stroke();
  };
  /** A dip worn into loose ground: no edge to it, only shade on the far side and light on the near. */
  const hollow = (rx: number, ry: number, flooded: boolean) => {
    const cx = 256, cy = 256;
    c.save(); c.translate(cx, cy); c.scale(1, ry / rx); c.translate(-cx, -cy);
    for (let i = 0; i < 9; i++) { const x = cx + (r() - 0.5) * rx * 0.7, y = cy + (r() - 0.5) * rx * 0.6; soft(x, y - rx * 0.16, rx * 0.62, (a) => mix(dirt, 0.34, a), 0.24); }
    for (let i = 0; i < 7; i++) soft(cx + (r() - 0.5) * rx, cy + rx * (0.62 + r() * 0.12), rx * 0.36, (a) => mix(dirt, 1.4, a), 0.24); // the lip nearest us
    c.restore();
    if (flooded) pool(cx, cy + 8, rx * 0.72, ry * 0.5);
    grit(80, cx, cy, rx * 1.12, ry * 1.12, [t.gravel[0], "#8d8790", dirt], 11);
  };

  const cells: (() => void)[] = [
    () => broken(196, 176, 15, false), () => broken(206, 138, 13, false), () => broken(150, 190, 16, false),
    () => broken(180, 168, 40, false), () => broken(192, 172, 34, true),
    ...[0, 1, 2].map((i) => () => grit(70 + i * 20, 256, 256, 235, 235, [tar, t.gravel[0], "#8d8790", dirt], 10)),
    () => hollow(200, 170, false), () => hollow(190, 190, false), () => hollow(200, 165, true),
    () => grit(105, 256, 256, 238, 238, [t.gravel[0], "#8d8790", "#776f78", dirt], 15),
  ];
  cells.forEach((draw, i) => { c.save(); c.translate((i % ACROSS) * CELL, Math.floor(i / ACROSS) * CELL); c.beginPath(); c.rect(4, 4, CELL - 8, CELL - 8); c.clip(); draw(); c.restore(); });
  return cv;
}

let last: { theme: Theme; cv: HTMLCanvasElement } | null = null;
export const woundsOf = (theme: Theme) => (last?.theme === theme ? last : (last = { theme, cv: paint(theme) })).cv;
/** Where one lies on the sheet: left, top, right and bottom, as shares of it. */
export const placeOf = (i: number) => { const x = i % ACROSS, y = Math.floor(i / ACROSS), e = 4 / CELL; return [(x + e) / ACROSS, (y + e) / DOWN, (x + 1 - e) / ACROSS, (y + 1 - e) / DOWN] as const; };
