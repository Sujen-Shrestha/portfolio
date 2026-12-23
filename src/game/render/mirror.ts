import { signalLit } from "../sim/riding";
import { halfOf, SEG, type RaceState } from "../sim/types";
import { drawSmall, lookOf, vehicleFrame } from "./sprites";
import { THEMES } from "./themes";

const EYE = 1.35, WIDE = 1.15, INNER = 0.62; // metres up, how much the glass takes in, and how far toward the bike "straight behind" sits, as a share of half the glass
const FAR = 24; // stretches of road shown

export type Reflection = { name: string; /** Metres behind. */ d: number; /** Place across the glass: -1 the left edge, 1 the right. */ at: number; /** Half-glasses per metre. */ scale: number; z: number; police: boolean; signal: number };

/** Where something this far behind, and this far to the right of the rider, shows on one of the glasses. */
const across = (side: -1 | 1, dx: number, d: number) => -side * INNER + (dx - side * 0.45) * (WIDE / d) * 2.2;

/** How far a bend has carried the road aside, so many metres back. */
function bendBack(state: RaceState, d: number) {
  const segs = state.map.segments, i = Math.floor(state.riders[0].z / SEG);
  let heading = 0, off = 0;
  for (let k = 0; k * SEG < d; k++) { heading += (segs[i - k]?.curve ?? 0) * SEG; off += heading * Math.min(SEG, d - k * SEG); }
  return off;
}

/** Everyone and everything behind, farthest first. */
export function inMirror(state: RaceState, side: -1 | 1): Reflection[] {
  const p = state.riders[0], out: Reflection[] = [];
  const add = (name: string, z: number, x: number, more: Partial<Reflection> = {}) => {
    const d = p.z - z;
    if (d < 1.6 || d > FAR * SEG) return;
    out.push({ name, d, z, at: across(side, x - p.x + bendBack(state, d), d), scale: (WIDE / d) * 2.2, police: false, signal: 0, ...more });
  };
  for (const v of state.vehicles) {
    if (v.kind === "pedestrian") continue;
    const name = vehicleFrame(v, state.tick, 99, state.map.animals);
    add(name.endsWith("-front") ? name.replace("-front", "-back") : name.replace("-back", "-front"), v.z + v.l / 2, v.x);
  }
  for (const r of state.riders) if (r !== p && r.mode === "riding") add(`${lookOf(r.id)}/front`, r.z, r.x, { police: r.kind === "police" && state.pursuers.includes(r.id), signal: signalLit(r) ? r.signal : 0 });
  return out.sort((a, b) => b.d - a.d);
}

/** Paint one glass: the road just ridden, and whoever is on it. */
export function paintMirror(cv: HTMLCanvasElement, state: RaceState, side: -1 | 1) {
  const c = cv.getContext("2d")!, W = cv.width, H = cv.height, R = W / 2, map = state.map, p = state.riders[0], t = THEMES[map.theme], here = Math.floor(p.z / SEG), y0 = map.segments[here]?.y ?? 0, horizon = H * 0.42;
  const X = (at: number) => R + at * R, base = halfOf(map), inside = !!map.segments[here]?.trench;
  const sky = c.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, t.sky[1]); sky.addColorStop(1, t.sky[t.sky.length - 1]);
  c.fillStyle = inside ? "#4b4459" : sky; c.fillRect(0, 0, W, H);
  c.fillStyle = t.ridges[2][0]; c.beginPath(); c.moveTo(0, horizon);
  for (let i = 0; i <= 12; i++) c.lineTo((i / 12) * W, horizon - H * (0.07 + 0.05 * Math.sin(i * 1.3 + side)));
  c.lineTo(W, horizon); c.fill();
  c.fillStyle = t.verge[1]; c.fillRect(0, horizon, W, H);
  // The road, from far to near.
  const slice = (k: number) => {
    const s = map.segments[here - k] ?? map.segments[0], d = Math.max(1.4, p.z - (here - k) * SEG), scale = (WIDE / d) * 2.2, way = s.ways?.[p.x < 0 ? 0 : 1], mid = way?.x ?? s.mid ?? 0, off = mid - p.x + bendBack(state, d);
    return { s, x: across(side, off, d), scale, y: horizon + (EYE + (y0 - s.y) * 0.9) * scale * R, half: way?.half ?? s.half ?? base };
  };
  let far = slice(FAR);
  const behind = inMirror(state, side);
  const band = (a: typeof far, b: typeof far, l: number, r: number, color: string) => { c.fillStyle = color; c.beginPath(); c.moveTo(X(a.x + l * a.scale), a.y); c.lineTo(X(a.x + r * a.scale), a.y); c.lineTo(X(b.x + r * b.scale), b.y); c.lineTo(X(b.x + l * b.scale), b.y); c.fill(); };
  let next = 0;
  for (let k = FAR - 1; k >= 0; k--) {
    const near = slice(k), i = here - k, h = near.half, surface = near.s.surface;
    if (i >= 0) {
      band(far, near, -h - 1.4, h + 1.4, t.dirt[0]);
      band(far, near, -h, h, surface === "snow" ? "#e6edf8" : surface === "gravel" ? t.gravel[0] : t.tar[0]);
      if (near.s.bad) band(far, near, near.s.bad < 0 ? -h : 0, near.s.bad < 0 ? 0 : h, t.gravel[0]);
      else if (surface === "tar" && i % 4 < 2) band(far, near, -0.12, 0.12, "#ffc83d");
      if (near.s.trench) for (const e of [-1, 1]) { const f = far.s.trench ?? 0, n = near.s.trench; c.fillStyle = i % 2 ? "#8d8698" : "#857e90"; c.beginPath(); c.moveTo(X(far.x + e * (far.half + 1.5) * far.scale), far.y); c.lineTo(X(near.x + e * (h + 1.5) * near.scale), near.y); c.lineTo(X(near.x + e * (h + 1.5) * near.scale), near.y - n * near.scale * R); c.lineTo(X(far.x + e * (far.half + 1.5) * far.scale), far.y - f * far.scale * R); c.fill(); }
      else if (k > 1) for (const q of near.s.props) if (Math.abs(q.x) < 26 && q.kind !== "pole") drawSmall(c, q.kind, X(near.x + (q.x - (near.s.mid ?? 0)) * near.scale), near.y, near.scale * R);
    }
    while (next < behind.length && behind[next].d > k * SEG) {
      const b = behind[next++], s = map.segments[Math.max(0, Math.floor(b.z / SEG))], y = horizon + (EYE + (y0 - s.y) * 0.9) * b.scale * R, x = X(b.at), m = b.scale * R;
      if (x < -m * 2 || x > W + m * 2) continue;
      c.fillStyle = "rgba(20,10,36,.35)"; c.beginPath(); c.ellipse(x, y, m * 0.7, m * 0.14, 0, 0, 7); c.fill();
      drawSmall(c, b.name, x, y, m);
      if (b.police) for (const e of [-1, 1]) { c.fillStyle = (state.tick % 24 < 12) === e > 0 ? "rgba(255,40,50,.85)" : "rgba(60,130,255,.85)"; c.beginPath(); c.arc(x + e * m * 0.3, y - m * 1.05, Math.max(2.5, m * 0.17), 0, 7); c.fill(); }
      if (b.signal) { c.fillStyle = "#ffb52e"; c.beginPath(); c.arc(x + b.signal * m * 0.35, y - m * 0.8, Math.max(2, m * 0.1), 0, 7); c.fill(); }
      if (t.night && /front$/.test(b.name)) { c.fillStyle = "rgba(255,244,205,.8)"; c.beginPath(); c.arc(x, y - m * 0.9, Math.max(1.5, m * 0.16), 0, 7); c.fill(); }
    }
    far = near;
  }
  // A curved shine across the glass.
  c.fillStyle = "rgba(255,255,255,.09)"; c.beginPath(); c.moveTo(W * 0.12, 0); c.lineTo(W * 0.4, 0); c.lineTo(W * 0.2, H); c.lineTo(0, H); c.lineTo(0, H * 0.5); c.fill();
}
