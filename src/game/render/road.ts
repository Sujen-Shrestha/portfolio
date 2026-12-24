import { sample } from "../sim/track";
import { halfOf, SEG, type MapDef, type ThemeId } from "../sim/types";
import { groundOf, TILE, type Ground } from "./ground";
import type { Pen } from "./pen";
import { project, type Camera } from "./project";
import { CAMBER, edges, section, waterLevel, type Point } from "./terrain";
import { SNOW, THEMES, type Theme } from "./themes";
import { placeOf, WOUND, woundsOf } from "./wounds";

export const DRAW = 180;
const FOG_STEPS = 24;
const SHEEN = "#b9cbe4"; // a grey sky on wet tar

type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
/** Colours after dark: dimmed to the light there is. */
const dim = (c: RGB, night?: string): RGB => (night ? (rgb(night).map((n, i) => Math.round((c[i] * n) / 255)) as RGB) : c);
const blend = (a: RGB, b: RGB, t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
/** A theme's colours, each pre-blended into the haze by distance. */
function mixPalette(t: Theme) {
  const thick = t.clear < 0.5 ? 0.97 : 0.8;
  const fogged = (c: string | RGB) => Array.from({ length: FOG_STEPS }, (_, i) => `rgb(${blend(dim(typeof c === "string" ? rgb(c) : c, t.night), t.haze, (i / (FOG_STEPS - 1)) ** 1.4 * thick)})`);
  const slope = ([a, b]: [string, string]) => Array.from({ length: 8 }, (_, i) => fogged(blend(rgb(a), rgb(b), i / 7)));
  return {
    verge: t.verge.map(fogged), tread: slope(t.tread), riser: slope(t.riser), crest: fogged(t.crest), bank: t.bank.map(fogged),
    low: t.low.map(fogged), glint: t.glint ? fogged(t.glint) : null, wall: t.wall ? { ...t.wall, colors: t.wall.colors.map(fogged) } : null,
    tar: t.tar.map(fogged), dirt: t.dirt.map(fogged), gravel: t.gravel.map(fogged), snow: SNOW.map(fogged), stream: t.stream.map(fogged), dark: fogged("#2c2536"), stone: fogged("#6d6066"), brick: ["#8f4632", "#87402e"].map(fogged), slab: ["#8f8790", "#867e88"].map(fogged), slush: fogged("#b4c0d6"), ice: fogged("#a4cdf2"), sheen: fogged("#f7fcff"), edge: fogged("#f3ecff"), dash: fogged("#ffc83d"), clear: t.clear,
  };
}
const palettes = new Map<ThemeId, ReturnType<typeof mixPalette>>();
const paletteOf = (id: ThemeId) => { let p = palettes.get(id); if (!p) palettes.set(id, (p = mixPalette(THEMES[id]))); return p; };

/** One projected cross-section of the world, kept so sprites can be placed on it. */
export type Slice = { i: number; z: number; y: number; sx: number; sy: number; scale: number; bend: number };

export function layRoad(map: MapDef, cam: Camera, w: number, h: number): Slice[] {
  const first = Math.max(0, Math.floor(cam.z / SEG));
  const out: Slice[] = [];
  let heading = 0, bend = 0;
  for (let n = 0; n < DRAW; n++) {
    const s = map.segments[first + n];
    if (!s) break;
    // The first slice starts just in front of the lens rather than behind it.
    const z = Math.max((first + n) * SEG, cam.z + 0.7), y = n === 0 ? sample(map, z).y : s.y;
    const p = project(cam, bend, y, z, w, h);
    out.push({ i: first + n, z, y, sx: p?.sx ?? 0, sy: p?.sy ?? h * 2, scale: p?.scale ?? 0, bend });
    const len = (first + n + 1) * SEG - z;
    heading += s.curve * Math.max(0, len);
    bend += heading * Math.max(0, len);
  }
  return out;
}

export function drawStrip(c: Pen, map: MapDef, road: Slice[], n: number, time: number, w: number, h: number, below?: () => void, wet = 0) {
  const near = road[n], far = road[n + 1], C = paletteOf(map.theme);
  const fog = Math.min(FOG_STEPS - 1, Math.floor((n / DRAW / C.clear) * FOG_STEPS));
  const band = Math.floor(near.i / 3) % 2;
  const nx = near.sx, ny = near.sy, nh = near.y, ns = near.scale, L = -w * 0.12, R0 = w * 1.12, low = h * 1.12;
  /** Two corners on this strip and two on another: metres across, and height. */
  const face = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, color: string, s2: Slice) => {
    const fs = s2.scale, x0 = nx + ax * ns, x1 = nx + bx * ns, x2 = s2.sx + dx * fs, x3 = s2.sx + cx * fs;
    // Skip anything wholly off screen, with a margin for camera shake and tilt.
    if ((x0 < L && x1 < L && x2 < L && x3 < L) || (x0 > R0 && x1 > R0 && x2 > R0 && x3 > R0)) return;
    const y0 = ny + (nh - ay) * ns, y1 = ny + (nh - by) * ns, y2 = s2.sy + (s2.y - dy) * fs, y3 = s2.sy + (s2.y - cy) * fs;
    if (y0 > low && y1 > low && y2 > low && y3 > low) return;
    c.fillStyle = color;
    if (c.quad) return c.quad(x0, y0 + 1, x1, y1 + 1, x2, y2, x3, y3);
    c.beginPath(); c.moveTo(x0, y0 + 1); c.lineTo(x1, y1 + 1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.fill();
  };
  /** Wear laid over a face just painted. */
  const wear = (kind: Ground, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number, s2: Slice, across = 1) => {
    const reach = C.clear < 0.5 ? 22 : 70; // fog swallows it sooner
    if (!c.lay || n > reach) return;
    const fs = s2.scale, x0 = nx + ax * ns, x1 = nx + bx * ns, x2 = s2.sx + dx * fs, x3 = s2.sx + cx * fs;
    if ((x0 < L && x1 < L && x2 < L && x3 < L) || (x0 > R0 && x1 > R0 && x2 > R0 && x3 > R0)) return;
    const y0 = ny + (nh - ay) * ns, y1 = ny + (nh - by) * ns, y2 = s2.sy + (s2.y - dy) * fs, y3 = s2.sy + (s2.y - cy) * fs;
    if ((y0 > low && y1 > low && y2 > low && y3 > low) || !ns || !fs) return;
    const from = near.z / SEG, base = Math.floor(from / TILE) * TILE;
    c.globalAlpha = Math.min(1, (reach - n) / (reach * 0.64));
    c.lay(groundOf(kind), x0, y0 + 1, x1, y1 + 1, x2, y2, x3, y3, 1 - (from - base) / TILE, 1 - Math.min(1, (s2.z / SEG - base) / TILE), across, fs / ns);
    c.globalAlpha = 1;
  };
  const turf = (a: Point, b: Point, a2: Point, b2: Point, s2: Slice) => wear("grass", a[0], a[1], b[0], b[1], a2[0], a2[1], b2[0], b2[1], s2, Math.min(1, Math.abs(b[0] - a[0]) / 20));
  const land = (a: Point, b: Point, a2: Point, b2: Point, color: string, s2: Slice) => face(a[0], a[1], b[0], b[1], a2[0], a2[1], b2[0], b2[1], color, s2);

  // Land and water. Distant slices are drawn in longer pieces.
  const stride = n > 110 ? 4 : n > 50 ? 2 : 1;
  if (n % stride === 0) {
    const end = road[Math.min(road.length - 1, n + stride)];
    const A = section(map, near.i), B = section(map, end.i), level = waterLevel(map);
    const shore = A.left.length - 1, over = !!map.segments[near.i].deck, river = C.stream[(near.i >> 1) & 1][fog];
    if (over) face(1400, level, -1400, level, 1400, level, -1400, level, river, end);
    else face(A.left[shore][0], level, -1400, level, B.left[shore][0], level, -1400, level, C.low[(near.i >> 1) & 1][fog], end);
    if (C.wall) { // the other side of the gorge
      const { x, h: up, colors } = C.wall, lean = (i: number) => Math.sin(i * 0.05) * 9 + Math.sin(i * 0.021) * 14, a = lean(near.i), b = lean(end.i), col = colors[(near.i >> 2) & 1][fog];
      face(-x - a, level, -x - 26 - a, level + up * 0.6 + a, -x - b, level, -x - 26 - b, level + up * 0.6 + b, col, end);
      face(-x - 26 - a, level + up * 0.6 + a, -400, level + up * 1.5, -x - 26 - b, level + up * 0.6 + b, -400, level + up * 1.5, colors[((near.i >> 2) + 1) & 1][fog], end);
    }
    if (n > 3 && C.glint) { // sunlight broken on the ripples
      const x = -30 - ((near.i * 53) % (C.wall ? 26 : 170)), len = 5 + (near.i % 5) * 4, on = Math.sin(time * 1.7 + near.i) * 0.5 + 0.5;
      c.globalAlpha = 0.2 + on * 0.5;
      const mid: Slice = { ...near, sx: near.sx + (end.sx - near.sx) * 0.12, sy: near.sy + (end.sy - near.sy) * 0.12, scale: near.scale + (end.scale - near.scale) * 0.12, y: near.y + (end.y - near.y) * 0.12 };
      face(x, level, x - len, level, x - 1, level, x - len + 2, level, C.glint[fog], mid);
      c.globalAlpha = 1;
    }
    if (!over || !map.segments[end.i].deck) { // the far bank, too, rises out of the water
    for (let k = shore; k > 0; k--) land(A.left[k], A.left[k - 1], B.left[k], B.left[k - 1], C.bank[k - 1][fog], end);
    if (stride === 1) for (let k = shore; k > 0; k--) turf(A.left[k], A.left[k - 1], B.left[k], B.left[k - 1], end);
    const top = A.right.length - 1;
    land(A.right[top], A.right[top - 1], B.right[top], B.right[top - 1], C.crest[fog], end);
    for (let k = top - 1; k > 0; k--) {
      const t = (k - 1) >> 1;
      land(A.right[k], A.right[k - 1], B.right[k], B.right[k - 1], (k % 2 ? C.tread : C.riser)[t][fog], end);
      if (stride === 1) turf(A.right[k], A.right[k - 1], B.right[k], B.right[k - 1], end);
    }
    }
  }

  below?.(); // whatever stands lower than the road goes behind it
  const here = map.segments[near.i], next = map.segments[far.i], base = halfOf(map);
  const arm = (g: typeof here, k: number) => g.ways?.[k] ?? { x: g.mid ?? 0, half: g.half ?? base };
  if (here.ways) { // the island between the arms
    const a = here.ways, b = next.ways ?? a, [l0, r0, l1, r1] = [a[0].x + a[0].half + 1, a[1].x - a[1].half - 1, b[0].x + b[0].half + 1, b[1].x - b[1].half - 1];
    if (r0 > l0) { const paved = a[0].brick; face(l0, near.y, r0, near.y, l1, far.y, r1, far.y, paved ? C.brick[band][fog] : C.tread[1][fog], far); if (paved) wear("brick", l0, near.y, r0, near.y, l1, far.y, r1, far.y, far, Math.min(1, (r0 - l0) / 9)); else turf([l0, near.y], [r0, near.y], [l1, far.y], [r1, far.y], far); }
  }
  for (const k of here.ways ? [0, 1] : [0]) {
    const a = arm(here, k), b = here.ways && !next.ways ? a : arm(next, k), R = a.half, R2 = b.half, way = here.ways?.[k];
    const ta = way ? 0 : (here.tilt ?? 0) * CAMBER, tb = way ? 0 : (next.tilt ?? 0) * CAMBER;
    /** A strip along the road, its edges given from the middle and scaled as the width changes. */
    const lane = (xa: number, xb: number, color: string) => { const q = R2 / R; face(a.x + xa, near.y + xa * ta, a.x + xb, near.y + xb * ta, b.x + xa * q, far.y + xa * q * tb, b.x + xb * q, far.y + xb * q * tb, color, far); };
    const surface = way?.surface ?? here.surface, rough = way?.rough ?? here.rough ?? 0, snowy = surface === "snow", brick = !!way?.brick;
    // Where the arms part and meet, each verge keeps to its own half of the gap.
    const gap = here.ways ? Math.max(0, here.ways[1].x - here.ways[1].half - here.ways[0].x - here.ways[0].half) / 2 : 9;
    const side = (s: number) => (way && s === (k ? -1 : 1) ? Math.min(1, gap / 1.7) : 1), rim = brick ? C.slab : snowy ? C.snow : C.dirt;
    // Only beside the tarmac: anything under it would show through as a hairline between strips.
    if (here.deck) { for (const s of [-1, 1]) lane(s * (R + 0.9), s * (R - 0.1), C.edge[fog]); } // kerbs
    else for (const s of [-1, 1]) { const v = side(s); if (v < 0.03) continue; lane(s * (R + 1.7 * v), s * (R + 1.1 * v), (snowy ? C.snow : brick ? C.brick : C.verge)[band][fog]); lane(s * (R + 1.2 * v), s * (R - 0.1), rim[brick ? near.i % 2 : band][fog]); }
    lane(-R, R, (brick ? C.brick : snowy ? C.snow : surface === "gravel" ? C.gravel : C.tar)[surface === "tar" && c.lay ? 0 : band][fog]);
    const bad = way ? 0 : here.bad ?? 0;
    if (bad) { lane(bad * 0.1, bad * R, C.gravel[band][fog]); if (n < 110) lane(-bad * 0.12, bad * 0.12, C.dark[fog]); if (n < 90) for (const x of [0.38, 0.62]) lane(bad * R * x - 0.28, bad * R * x + 0.28, C.dirt[band ^ 1][fog]); }
    if (brick) { // laid by hand: no paint, a gutter of stone down the middle
      if (n < 110) { lane(-0.24, 0.24, C.slab[near.i % 2][fog]); if (!c.lay && n < 40) for (const x of [-0.8, -0.6, -0.4, -0.2, 0.2, 0.4, 0.6, 0.8]) lane(x * R - 0.03, x * R + 0.03, C.dark[fog]); }
    } else if (surface !== "tar") { // worn wheel tracks, no paint
      if (n < 90) for (const x of R < 5 ? [-R * 0.4, R * 0.4] : [-R * 0.62, -R * 0.38, R * 0.38, R * 0.62]) lane(x - 0.28, x + 0.28, snowy ? C.slush[fog] : C.dirt[band ^ 1][fog]);
    } else if (n < 110) {
      if (!rough) { if (bad >= 0) lane(-R + 0.15, -R + 0.32, C.edge[fog]); if (bad <= 0) lane(R - 0.32, R - 0.15, C.edge[fog]); }
      if (bad) { if (near.i % 3 === 0) lane(-bad * R / 2 - 0.07, -bad * R / 2 + 0.07, C.edge[fog]); }
      else if (R >= 6) { // highway: solid double centre line, broken white lane lines
        lane(-0.22, -0.08, C.dash[fog]);
        lane(0.08, 0.22, C.dash[fog]);
        if (near.i % 3 === 0) for (const x of [-R / 2, R / 2]) lane(x - 0.07, x + 0.07, C.edge[fog]);
      } else if (near.i % 4 < 2) lane(-0.09, 0.09, C.dash[fog]);
    }
    // Over the paint as well, which wears with the road.
    const over = (kind: Ground) => { const q = R2 / R; wear(kind, a.x - R, near.y - R * ta, a.x + R, near.y + R * ta, b.x - R * q, far.y - R * q * tb, b.x + R * q, far.y + R * q * tb, far); };
    if (brick) over("brick");
    else if (!snowy) { over(surface === "tar" ? "tar" : "dirt"); if (rough) over(surface === "tar" ? "crazed" : "ridged"); }
    // Rain darkens the road, and the sky lies in it.
    if (wet > 0.02 && !snowy && n < 120) {
      c.globalAlpha = 0.34 * wet; lane(-R, R, "#1b2338");
      const u = near.i * 0.3, fade = 1 - n / 120;
      for (const [m, wide] of [[-0.62, 0.17], [-0.05, 0.13], [0.55, 0.2]]) {
        const x = R * (m + Math.sin(u + m * 9) * 0.05), half = R * wide * (0.75 + 0.25 * Math.sin(u * 1.7 + m * 5));
        c.globalAlpha = 0.05 * wet * fade; for (const k of [1, 0.82, 0.64, 0.46, 0.28]) lane(x - half * k, x + half * k, SHEEN);
      }
      c.globalAlpha = 1;
    }
  }
}

/** Something different for every place asked about, always the same: 0 to 1. */
const chance = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** What lies on the road: broken patches, potholes, loose stones, ice. Drawn once the strips in front are down, so none is cut off. */
export function drawLitter(c: Pen, map: MapDef, road: Slice[], n: number, wet = 0) {
  if (n > 70) return;
  const near = road[n], far = road[n + 1], here = map.segments[near.i];
  if (!near.scale || !far?.scale) return;
  const theme = THEMES[map.theme], C = paletteOf(map.theme), fog = Math.min(FOG_STEPS - 1, Math.floor((n / DRAW / C.clear) * FOG_STEPS)), base = halfOf(map), foot = near.i * SEG;
  /** Where a place on this strip falls on screen: metres along from its foot. */
  const spot = (along: number) => { const t = Math.max(0, Math.min(1, (foot + along - near.z) / (far.z - near.z || 1))), k = 1 / (1 / near.scale + (1 / far.scale - 1 / near.scale) * t), u = near.scale === far.scale ? t : (near.scale - k) / (near.scale - far.scale); return { k, x: near.sx + (far.sx - near.sx) * u, y: near.sy + (far.sy - near.sy) * u }; };
  /** A flat blot: metres across, metres along. */
  const blot = (x: number, along: number, rx: number, flat: number, color: string, tilt: number) => {
    const { k, x: px, y } = spot(along), w = rx * k;
    if (w < 0.7) return;
    c.fillStyle = color; c.beginPath(); c.ellipse(px + x * k, y - x * tilt * k, w, Math.max(0.4, w * flat), 0, 0, 7); c.fill();
  };
  const haze = { color: `rgb(${theme.haze})`, amount: (fog / (FOG_STEPS - 1)) ** 1.4 * (theme.clear < 0.5 ? 0.97 : 0.8) };
  /** One of the painted breaks, lying flat: its middle, where it starts, and its size in metres. */
  const lie = (which: number, x: number, along: number, wide: number, long: number, tilt: number) => {
    const from = Math.max(along, near.z - foot), a = spot(from), b = spot(along + long), l = x - wide / 2, r = x + wide / 2;
    if (from >= along + long || a.y - b.y < 0.6) return;
    const [u0, v0, u1, v1] = placeOf(which), cut = v1 - ((from - along) / long) * (v1 - v0), img = woundsOf(theme);
    if (c.lay) { c.wash = haze; c.lay(img, a.x + l * a.k, a.y - l * tilt * a.k, a.x + r * a.k, a.y - r * tilt * a.k, b.x + r * b.k, b.y - r * tilt * b.k, b.x + l * b.k, b.y - l * tilt * b.k, cut, v0, u1, b.k / a.k, u0); c.wash = null; return; }
    const k = (a.k + b.k) / 2, mid = (a.x + b.x) / 2;
    c.globalAlpha = 1 - haze.amount; c.drawImage(img, u0 * img.width, v0 * img.height, (u1 - u0) * img.width, (cut - v0) * img.height, mid + l * k, b.y - x * tilt * k, wide * k, a.y - b.y); c.globalAlpha = 1;
  };
  const one = (of: readonly number[], k: number) => of[Math.floor(chance(near.i, k) * of.length)];
  for (const k of here.ways ? [0, 1] : [0]) {
    if (here.ways?.[k].brick) continue;
    const way = here.ways?.[k], R = way?.half ?? here.half ?? base, mid = way?.x ?? here.mid ?? 0, tilt = way ? 0 : (here.tilt ?? 0) * CAMBER;
    const bad = way ? 0 : here.bad ?? 0, surface = bad ? "gravel" : way?.surface ?? here.surface, rough = way?.rough ?? here.rough ?? 0, q = k * 40;
    /** Across the road from edge to edge, or across the broken side alone. */
    const across = (j: number, room: number) => { const u = chance(near.i, q + j); return mid + (bad ? bad * (room + u * Math.max(0, R - room * 2)) : (u * 2 - 1) * Math.max(0, R - room)); };
    if (surface === "snow") {
      if (near.i % 2 === 0) for (let j = 0; j < 2; j++) { // sheets of ice
        const x = (((near.i * 43 + j * 67) % 100) / 50 - 1) * (R - 1.6), v = ((near.i * 19 + j * 37) % 10) / 2, wide = 1 + ((near.i * 11 + j * 5) % 10) / 9;
        blot(mid + x, v, wide, 0.2, C.ice[fog], tilt); blot(mid + x - wide * 0.25, v, wide * 0.2, 0.12, C.sheen[fog], tilt);
      }
      if (n < 40) for (let j = 0; j < 14; j++) blot(mid + (((near.i * 29 + j * 47) % 89) / 44.5 - 1) * (R - 0.1), (((near.i * 17 + j * 31) % 53) / 53) * 5, (0.05 + ((near.i + j * 3) % 5) * 0.02) * 3, 0.22, C.slush[fog], tilt);
      continue;
    }
    const loose = surface === "gravel";
    if (wet > 0.25 && chance(near.i, q + 31) < 0.4) { // puddles, with the sky in them
      const x = across(32, 1), v = chance(near.i, q + 33) * 4, wide = 0.45 + chance(near.i, q + 34) * 0.8;
      c.globalAlpha = 0.6 * wet * (1 - haze.amount); blot(x, v, wide, 0.24, "#2b3650", tilt); blot(x - wide * 0.06, v + 0.05, wide * 0.86, 0.18, "#6f83a6", tilt); blot(x - wide * 0.25, v + 0.1, wide * 0.4, 0.07, SHEEN, tilt); c.globalAlpha = 1;
    }
    if (rough && !loose) {
      const wide = 1.9 + chance(near.i, q + 1) * 1.9;
      if (chance(near.i, q + 2) < 0.78) lie(one(WOUND.patch, q + 3), across(4, wide * 0.42), chance(near.i, q + 5) * 1.2, wide, 2.3 + chance(near.i, q + 6) * 1.4, tilt);
      if (near.i % 3 === 0) { const side = chance(near.i, q + 7) < 0.5 ? -1 : 1; lie(one(WOUND.patch, q + 8), mid + side * (R - 0.15), 0.2, 2.3, 4.4, tilt); } // the edge eaten away
      if (chance(near.i, q + 9) < 0.3) lie(4, across(10, 0.9), 2.6, 1.7, 1.9, tilt);
    } else if (loose && (rough || bad) && chance(near.i, q + 2) < 0.7) lie(chance(near.i, q + 3) < 0.3 ? WOUND.pool[0] : one(WOUND.hollow, q + 4), across(5, 1.1), chance(near.i, q + 6) * 1.4, 2 + chance(near.i, q + 7) * 1.5, 2.2 + chance(near.i, q + 8), tilt);
    if (n < 40 && (loose || rough)) for (let j = 0; j < (R > 5.5 ? 2 : 1); j++) lie(loose ? WOUND.stones[0] : one(WOUND.chips, q + 11 + j), across(13 + j, 1.8), 0.1, 4 + chance(near.i, q + 15 + j) * 1.6, 4.8, tilt);
    // The ones that jolt whoever rides through: deep, and as wide as they feel.
    if (!way) for (const x of here.holes ?? []) lie(loose ? (near.i % 3 ? WOUND.hollow[0] : WOUND.pool[0]) : WOUND.hole[near.i % 2], mid + x, 0, 1.75, 2.1, tilt);
  }
}

const tints: Partial<Record<ThemeId, Map<string, string>[]>> = {};
const FLAGS = ["#2f6fe0", "#ffffff", "#e2333a", "#23a35c", "#ffc21f"], FRAMES = ["#c81f3a", "#e8a520", "#ffffff", "#2f7de0", "#d9b48a"];
/** What stands along the very edge of the road and follows its every bend: barriers, bridge sides, the mirror wall, flags overhead. */
export function drawEdge(c: Pen, map: MapDef, road: Slice[], n: number, time: number, w: number) {
  const near = road[n], far = road[n + 1], s = map.segments[near.i];
  // A few metres of guard rail lead on to a bridge and off it, opening outward.
  const lead = s.deck ? 0 : [1, 2, 3].find((k) => map.segments[near.i + k]?.deck || map.segments[near.i - k]?.deck) ?? 0;
  if (!s.rail && !s.deck && !s.mirrors && !s.flags && !s.trench && !lead) return;
  const C = paletteOf(map.theme), fog = Math.min(FOG_STEPS - 1, Math.floor((n / DRAW / C.clear) * FOG_STEPS)), { haze, night } = THEMES[map.theme];
  const shelf = (tints[map.theme] ??= []), mixed = (shelf[fog] ??= new Map<string, string>());
  const tint = (hex: string) => {
    let t = mixed.get(hex);
    if (!t) mixed.set(hex, (t = `rgb(${blend(dim(rgb(hex), night), haze, (fog / (FOG_STEPS - 1)) ** 1.4 * 0.8)})`));
    return t;
  };
  const [l0, r0] = edges(map, near.i), [l1, r1] = edges(map, far.i);
  const at = (q: Slice, x: number, up: number): Point => [q.sx + x * q.scale, q.sy - up * q.scale];
  const quad = (pts: Point[], color: string) => { if (pts.every((p) => p[0] < -w * 0.15) || pts.every((p) => p[0] > w * 1.15)) return; c.fillStyle = color; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.fill(); };
  /** An upright panel running along the road, between two heights. */
  const along = (x0: number, x1: number, low: number, high: number, color: string) => quad([at(near, x0, low), at(near, x0, high), at(far, x1, high), at(far, x1, low)], color);
  const post = (x: number, up: number, thick: number, color: string) => { const [px, py] = at(near, x, up), k = Math.max(1, thick * near.scale); c.fillStyle = color; c.fillRect(px - k / 2, py, k, up * near.scale); };
  const OUT = 1.25;
  /** A squared pillar at one end of something: its face to the rider, the side along the road, and a cap. */
  const pillar = (q: Slice, other: Slice, x: number, side: number, wide: number, high: number, face: string, cap: string) => {
    const t = Math.min(0.3, 0.7 / Math.max(0.1, Math.abs(other.z - q.z))), back: Slice = { ...q, sx: q.sx + (other.sx - q.sx) * t, sy: q.sy + (other.sy - q.sy) * t, scale: q.scale + (other.scale - q.scale) * t };
    const a = x - side * 0.12, b = x + side * wide, wall = (x0: number, x1: number, low: number, up: number, color: string) => quad([at(q, x0, low), at(q, x0, up), at(q, x1, up), at(q, x1, low)], color);
    quad([at(q, a, 0), at(q, a, high), at(back, a, high), at(back, a, 0)], tint("#6f6872"));
    wall(a, b, 0, high, tint(face)); wall(a - side * 0.08, b + side * 0.08, high, high + 0.16, tint(cap));
  };
  const before = map.segments[near.i - 1], after = map.segments[near.i + 1];
  if ((s.trench ?? 0) > 0.15) { // concrete walls down either side, and the crossroads overhead
    const next = map.segments[far.i], a = s.trench!, b = next.trench ?? 0, seam = near.i % 4 === 0;
    const wall = (x0: number, x1: number, low: number, h0: number, h1: number, color: string) => { if (h0 > low || h1 > low) quad([at(near, x0, Math.min(low, h0)), at(near, x0, h0), at(far, x1, h1), at(far, x1, Math.min(low, h1))], color); };
    for (const side of [-1, 1]) {
      const x0 = (side < 0 ? l0 : r0) + side * 1.55, x1 = (side < 0 ? l1 : r1) + side * 1.55;
      wall(x0, x1, 0, a, b, tint(s.roof ? "#6b6478" : near.i % 2 ? "#a9a2ad" : "#a19aa6"));
      wall(x0, x1, 0, Math.min(0.9, a), Math.min(0.9, b), tint(near.i % 2 ? "#ffc83d" : "#2a2136")); // hazard stripes along the foot
      quad([at(near, x0, a), at(near, x0, a + 0.95), at(far, x1, b + 0.95), at(far, x1, b)], tint("#d6cfd8")); // parapet
      if (seam && n < 60) post(x0, a, 0.12, tint("#7d7684"));
      if (s.roof && near.i % 2) quad([at(near, x0, 3.3), at(near, x0, 3.65), at(far, x1, 3.65), at(far, x1, 3.3)], "#ffe7ae");
    }
    if (s.roof) {
      const xl = l0 - 1.6, xr = r0 + 1.6, yl = l1 - 1.6, yr = r1 + 1.6, low = 4.7;
      const slab = (up: number, back: number, color: string) => quad([at(near, xl, up), at(near, xr, up), at(far, yr, back), at(far, yl, back)], color);
      if (at(near, 0, low)[1] < at(far, 0, low)[1]) slab(low, low, tint(near.i % 2 ? "#4b4459" : "#544d62")); // seen from under it
      if (at(near, 0, a)[1] > at(far, 0, b)[1]) slab(a, b, tint("#5f5d74"));
      if (!map.segments[near.i - 1]?.roof) { quad([at(near, xl, low - 0.2), at(near, xl, a + 1), at(near, xr, a + 1), at(near, xr, low - 0.2)], tint("#b9b1bd")); quad([at(near, xl, low - 0.2), at(near, xl, low + 0.15), at(near, xr, low + 0.15), at(near, xr, low - 0.2)], tint("#ffc83d")); }
    }
  }
  const pillars = (q: Slice, other: Slice, l: number, r: number) => { for (const side of [-1, 1]) pillar(q, other, side < 0 ? l - OUT : r + OUT, side, 0.75, s.deck === "truss" ? 1.9 : 1.45, "#b3aaa4", "#e9e2d6"); };
  if (s.deck && !after?.deck) pillars(far, near, l1, r1);
  for (const side of [-1, 1]) {
    if (lead && !(side < 0 && s.rail)) {
      const flare = (i: number) => { const k = [0, 1, 2, 3, 4].find((k) => map.segments[i + k]?.deck || map.segments[i - k]?.deck) ?? 4; return OUT + k * k * 0.16; };
      const x0 = side < 0 ? l0 - flare(near.i) : r0 + flare(near.i), x1 = side < 0 ? l1 - flare(far.i) : r1 + flare(far.i);
      along(x0, x1, 0.45, 0.85, tint("#aab2c6")); along(x0, x1, 0.58, 0.68, tint("#6f788e")); along(x0, x1, 0.8, 0.87, tint("#e6ebf6"));
      if (n < 60) post(x0, 1, 0.22, tint("#565d72"));
    }
    if (!(s.deck || (side < 0 && s.rail))) continue;
    const x0 = side < 0 ? l0 - OUT : r0 + OUT, x1 = side < 0 ? l1 - OUT : r1 + OUT;
    if (s.deck === "truss") {
      along(x0, x1, 0.2, 0.5, tint("#8f3a24")); along(x0, x1, 0.95, 1.15, tint("#c4532f")); along(x0, x1, 5.3, 5.7, tint("#c4532f"));
      const k = Math.max(1, near.scale * 0.16), up = near.i % 2; // the zigzag between the chords
      c.strokeStyle = tint("#a8452a"); c.lineWidth = k; c.beginPath(); c.moveTo(...at(near, x0, up ? 5.4 : 0.3)); c.lineTo(...at(far, x1, up ? 0.3 : 5.4)); c.stroke();
      post(x0, 5.6, 0.22, tint("#c4532f"));
    } else if (s.deck) { along(x0, x1, 0, 0.35, tint("#cfc6bb")); along(x0, x1, 0.62, 0.72, tint("#e9e2d6")); along(x0, x1, 0.95, 1.1, tint("#e9e2d6")); post(x0, 1.1, 0.2, tint("#cfc6bb")); }
    else if (s.rail === "stone") { along(x0, x1, 0, 0.8, tint(near.i % 2 ? "#e9f0e2" : "#2a2136")); along(x0, x1, 0.8, 0.9, tint("#b8ae9c")); }
    else { // steel, on posts
      along(x0, x1, 0.45, 0.85, tint("#aab2c6")); along(x0, x1, 0.58, 0.68, tint("#6f788e")); along(x0, x1, 0.8, 0.87, tint("#e6ebf6"));
      if (n < 60) post(x0, 1, 0.22, tint("#565d72"));
    }
  }
  if (s.deck && !before?.deck) pillars(near, far, l0, r0);
  if (s.deck === "truss" && near.i % 3 === 0) { // portal over the road
    const [ax, ay] = at(near, l0 - OUT, 5.7), [bx] = at(near, r0 + OUT, 5.7), k = Math.max(1, near.scale * 0.3);
    c.fillStyle = tint("#c4532f"); c.fillRect(ax, ay, bx - ax, k);
    c.strokeStyle = tint("#8f3a24"); c.lineWidth = k * 0.6; c.beginPath(); c.moveTo(ax, ay + k * 4); c.lineTo(ax + k * 4, ay + k); c.moveTo(bx, ay + k * 4); c.lineTo(bx - k * 4, ay + k); c.stroke();
  }
  if (s.mirrors) { // hundreds of mirrors, left by drivers for a safe journey
    const x0 = r0 + 1.4, x1 = r1 + 1.4, H = 3.6;
    if (!after?.mirrors) pillar(far, near, x1, 1, 1.1, H + 0.45, "#9a857c", "#c81f3a");
    along(x0, x1, 0, H, tint(near.i % 2 ? "#8d7a72" : "#84716a")); along(x0, x1, H, H + 0.25, tint("#c81f3a"));
    if (n < 60) for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
      const id = near.i * 20 + row * 5 + col, mix = (u: number): [number, Slice] => [x0 + (x1 - x0) * u, { ...near, sx: near.sx + (far.sx - near.sx) * u, sy: near.sy + (far.sy - near.sy) * u, scale: near.scale + (far.scale - near.scale) * u }];
      const u = (col + 0.12) / 5, v = u + 0.135 + ((id * 7) % 4) * 0.012, low = 0.35 + row * 0.8 + ((id * 13) % 5) * 0.03, high = low + 0.5 + ((id * 11) % 4) * 0.05, [xa, a] = mix(u), [xb, b] = mix(v), [xc, d] = mix(u + 0.02), [xe, e] = mix(v - 0.02);
      quad([at(a, xa, low), at(a, xa, high), at(b, xb, high), at(b, xb, low)], tint(FRAMES[(id * 3) % 5]));
      const glint = Math.sin(time * 2.2 + id * 1.7 + near.scale * 0.12) > 0.72;
      quad([at(d, xc, low + 0.08), at(d, xc, high - 0.08), at(e, xe, high - 0.08), at(e, xe, low + 0.08)], glint ? "#ffffff" : tint(["#a9cfe8", "#c9e0ee", "#8fb8da"][id % 3]));
    }
    if (n < 45 && near.i % 2) for (let i = 0; i < 6; i++) { const [px, py] = at(near, x0 - 0.1, H - 0.1 - Math.sin((i / 5) * Math.PI) * 0.5), k = near.scale * 0.13; c.fillStyle = i % 2 ? "#ff8a1f" : "#ffd34d"; c.beginPath(); c.arc(px + i * k * 1.6, py, k, 0, 7); c.fill(); } // marigolds
    if (!before?.mirrors) pillar(near, far, x0, 1, 1.1, H + 0.45, "#9a857c", "#c81f3a");
  }
  if (s.flags) { // two lines of prayer flags, from roof to roof
    for (const [up, sag, lean] of [[7.6, 1.7, 0], [8.4, 1.2, 1]]) {
      const a = l0 - 4, b = r0 + 4, N = 24, y = (u: number) => up + lean * (u - 0.5) * 1.4 - Math.sin(u * Math.PI) * sag;
      c.strokeStyle = "rgba(40,28,48,.7)"; c.lineWidth = Math.max(0.6, near.scale * 0.03); c.beginPath();
      for (let i = 0; i <= 12; i++) { const p = at(near, a + ((b - a) * i) / 12, y(i / 12)); if (i) c.lineTo(...p); else c.moveTo(...p); }
      c.stroke();
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, [px, py] = at(near, a + (b - a) * u, y(u)), k = near.scale * 0.42, flap = Math.sin(time * 5 + i * 0.9) * k * 0.16; quad([[px - k * 0.45, py], [px + k * 0.45, py], [px + k * 0.45 + flap, py + k], [px - k * 0.45 + flap, py + k]], tint(FLAGS[i % 5])); }
    }
  }
}
