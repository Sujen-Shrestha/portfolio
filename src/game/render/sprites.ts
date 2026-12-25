import frames from "../assets/atlas.json";
import crew from "../assets/crew.json";
import gang from "../assets/gang-sheet.json";
import { RIVALS } from "../data/rivals";
import { moveOf } from "../sim/combat";
import { TUMBLE } from "../sim/riding";
import type { Prowler, Rider, Vehicle } from "../sim/types";
import { label } from "./label";
import type { Pen, Picture } from "./pen";
import type { SignWord } from "./signs";

/** x, y, width, height, anchor x, anchor y (from the frame's top-left), pixels per metre, and any blank sign panels: centre x, centre y, width, height. */
type Frame = [number, number, number, number, number, number, number, [number, number, number, number][]?];
const ATLAS = frames as unknown as Record<string, Frame>;
/** The sculpted riders, traffic and beasts, on two sheets of their own. */
const SCULPTED = [crew, gang] as unknown as Record<string, Frame>[];

/** The landmarks: drawn large, and settled into the land. */
export const BIG = new Set(["stupa", "barahi", "falls", "museum", "temple", "viewpoint", "swayambhu", "boudha", "pashupati", "buspark", "jhulunge", "truss", "cablecar", "bandipur", "gompa", "caves", "chortens", "walledcity", "tharu", "machan", "parkgate", "fort"]);

let sheet: Picture | null = null;
export const setSheet = (img: Picture) => { sheet = img; found.clear(); };
const sculpted: (Picture | null)[] = [null, null];
export const setSculpted = (i: number, img: Picture) => { sculpted[i] = img; found.clear(); };
/** The chosen map's own scenery, swapped with each change of map. */
let place: { frames: Record<string, Frame>; img: Picture } | null = null;
export const setPlaceSheet = (frames: unknown, img: Picture) => { place = { frames: frames as Record<string, Frame>, img }; found.clear(); };
/** After dark every sheet is redrawn dimmed, but for what gives its own light: windows and lamps, which are yellower than any gilding. */
let night: string | null = null;
const dimmed = new Map<Picture, HTMLCanvasElement>();
const blank = (w: number, h: number) => Object.assign(document.createElement("canvas"), { width: w, height: h });
/** Resolves once every sheet is ready: one at a time, with a breath between, so that nothing freezes. */
export async function setNight(color: string | null) {
  if (color !== night) dimmed.clear();
  found.clear();
  night = color;
  if (color) for (const img of [sheet, ...sculpted, place?.img]) if (img && night === color && !dimmed.has(img)) { shown(img); await new Promise((r) => setTimeout(r)); }
}
function shown(img: Picture): Picture {
  if (!night) return img;
  let cv = dimmed.get(img);
  if (cv) return cv;
  const { width, height } = img;
  const work = blank(width, height), c = work.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(img, 0, 0);
  const data = c.getImageData(0, 0, width, height), d = data.data, n = parseInt(night.slice(1), 16), [kr, kg, kb] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255);
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if ((r > 215 && g > r * 0.865 && b < 190 && r - b > 75) || (r > 244 && g < 70 && b < 70)) continue;
    d[i] = r * kr; d[i + 1] = g * kg; d[i + 2] = b * kb;
  }
  c.putImageData(data, 0, 0);
  // Copied to a canvas never read back, so it stays on the graphics card.
  cv = blank(width, height);
  cv.getContext("2d")!.drawImage(work, 0, 0);
  dimmed.set(img, cv);
  return cv;
}
const found = new Map<string, { f: Frame; img: Picture } | null>();
/** A sprite's place on its sheet. Looked up once, until a sheet or the light changes. */
function find(name: string) {
  let at = found.get(name);
  if (at === undefined) {
    const from = [...SCULPTED.map((frames, i) => ({ frames, img: sculpted[i] })), place, { frames: ATLAS, img: sheet }].find((q) => q?.img && q.frames[name]);
    found.set(name, (at = from?.img ? { f: from.frames[name], img: shown(from.img) } : null));
  }
  return at;
}

let mine = "player";
/** Which character you ride as; online you may pick another. */
export const setMyLook = (look: string) => { mine = look; };
export function lookOf(id: string): string {
  if (id === "player") return mine;
  if (id.startsWith("person-")) return id.slice("person-".length);
  if (id.startsWith("police")) return "police";
  return RIVALS[Number(id.split("-")[1])].look;
}

/** Height of each bike's tail lamp in the drawings, in metres. */
const LAMPS: Record<string, number> = { player: 0.76, police: 0.67, chiya: 0.63, thule: 0.67, baje: 0.67, momo: 0.63, yeti: 0.84, hero: 0.76, dai: 0.67 };
export const lampHeight = (r: Rider) => LAMPS[lookOf(r.id)];

/** Each bike's side lamps in the drawings: how far out and how high, in metres. */
export const SIDE_LAMPS: Record<string, [number, number]> = { player: [0.205, 0.73], hero: [0.205, 0.73], police: [0.22, 0.697], chiya: [0.2, 0.616], thule: [0.218, 0.702], baje: [0.22, 0.702], momo: [0.21, 0.62], yeti: [0.166, 0.833], dai: [0.215, 0.692] };
export const sideLamps = (r: Rider) => SIDE_LAMPS[lookOf(r.id)];

/** Radians between one drawn lean and the next. */
export const LEAN_STEP = 0.24;
const leaning = (r: Rider) => Math.max(-1, Math.min(1, r.lean)) * 2;
/** Extra turn that carries the nearest drawn lean to the exact one. */
export const riderTilt = (r: Rider, tick: number) => (riderFrame(r, tick).includes("/lean") ? (leaning(r) - Math.round(leaning(r))) * LEAN_STEP : 0);

export function riderFrame(r: Rider, tick: number): string {
  const look = lookOf(r.id);
  if (r.mode === "busted") return `${look}/caught`;
  if (r.mode === "crashed" || r.mode === "wrecked") {
    if (r.starting) return `${look}/start-${Math.floor(r.starting / 11) % 2}`;
    if (r.mode === "crashed" && r.modeTicks >= TUMBLE) return `${look}/run-${Math.floor(r.modeTicks / 6) % 4}`;
    return `${look}/tumble-${Math.min(3, Math.floor(r.modeTicks / 12))}`;
  }
  const m = moveOf(r);
  if (r.attack && m) {
    const kind = r.attack.kind === "weapon" ? r.weapon : r.attack.kind;
    const t = r.attack.tick, hit = m.windup;
    // Five drawings to a blow, held longest where it lands.
    const back = m.active + m.recovery, at = t < hit * 0.45 ? "0" : t < hit * 0.7 ? "0h" : t < hit * 0.88 ? "1" : t < hit ? "1h" : t < hit + m.active + m.recovery * 0.3 ? "2" : t < hit + back * 0.6 ? "1h" : t < hit + back * 0.75 ? "1" : "";
    if (at) return `${look}/${kind}-${at}`;
  }
  if ((r.cheerTicks > 0 && r.cheerTicks <= 55) || (r.mode === "finished" && r.modeTicks < 100)) return `${look}/cheer-${Math.floor((r.cheerTicks + r.modeTicks) / 9) % 2}`;
  if (tick - r.lastHitTick < 14) return `${look}/stagger`;
  return `${look}/lean${Math.round(leaning(r))}`;
}

/** The thrown bike: cartwheeling while it moves, then flat on its side. */
export const bikeFrame = (r: Rider) => `${lookOf(r.id)}/bike-${r.fallen && (r.fallen.speed > 7 || r.fallen.y > 0.4) ? 1 + (Math.floor(r.modeTicks / 7) % 3) : 0}`;

/** Attack art faces right; a struck rider reels away from the blow. */
export const riderFlip = (r: Rider) => (r.attack ? r.attack.side === -1 : r.vx < -0.4);

/** How far into a blow the rider is: power peaks at contact, arc marks the visible swoosh. */
export function swingOf(r: Rider): { side: number; power: number; arc: boolean } | undefined {
  const m = moveOf(r);
  if (!r.attack || !m) return undefined;
  const after = r.attack.tick - m.windup;
  const power = after < 0 ? Math.max(0, 1 + after / 5) : Math.max(0, 1 - after / (m.active + m.recovery * 0.5));
  return { side: r.attack.side, power, arc: after >= -3 && after < 7 && r.attack.kind !== "kick" };
}

export function vehicleFrame(v: Vehicle, tick: number, half = 5, animals = ["cow"]): string {
  if (v.kind === "rock") return "boulder";
  if (v.kind === "cow") return v.look ?? animals[v.id % animals.length];
  if (v.kind === "pedestrian") return `pedestrian-${v.id % 3}${Math.floor(tick / 12) % 2 && Math.abs(v.x) > half + 1.2 ? "-jump" : ""}`;
  return `${v.kind}-${v.speed < 0 ? "front" : "back"}`;
}

/** An animal on the attack: waiting, galloping, or in the air. */
export function prowlerFrame(b: Prowler, tick: number): string {
  const look = b.kind === "dog" ? `dog${b.id % 3}` : b.kind;
  if (b.mode === "wait" || (b.mode === "gone" && Math.abs(b.speed) < 1 && !b.vx)) return b.kind === "dog" ? `${look}/${Math.floor((tick + b.id * 13) / 9) % 4 === 0 ? "bark" : "stand"}` : look;
  if (b.mode === "leap") return `${look}/leap`;
  return `${look}/run-${Math.floor((tick + b.id * 5) / (b.kind === "rhino" ? 6 : 4)) % 4}`;
}

export const hasSigns = (name: string) => !!find(name)?.f[7];
/** Letter the blank panels of a sprite whose foot is at (x, y); k is screen pixels per sprite pixel. */
function letter(ctx: Pen, f: Frame, x: number, y: number, k: number, words: SignWord[]) {
  f[7]?.forEach(([cx, cy, w, h], i) => {
    const s = words[i], size = Math.round((s?.size ?? 0) * h * k * 2) / 2;
    if (size < 4) return; // too far to read
    const l = label(s.text, s.color), wide = Math.min(l.w * size, w * k);
    ctx.drawImage(l.cv, x + (cx - f[4]) * k - wide / 2, y + (cy - f[5]) * k - (l.h * size) / 2, wide, l.h * size);
  });
}

/** Draw a sprite standing at (x, y); scale is screen pixels per metre. */
export function drawSprite(ctx: Pen, name: string, x: number, y: number, scale: number, flip = false, turn = 0, words?: SignWord[]): void {
  const hit = find(name);
  if (!hit) return;
  const { f, img } = hit, [sx, sy, w, h, ax, ay, ppm] = f;
  const k = scale / ppm;
  if (h * k < 2.5) return; // a speck in the haze
  if (flip || turn) {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
  } else ctx.drawImage(img, sx, sy, w, h, x - ax * k, y - ay * k, w * k, h * k);
  if (words && !flip && !turn) letter(ctx, f, x, y, k, words);
}

/** Half-size copies of the sheets, for the mirrors. */
const halves = new Map<Picture, HTMLCanvasElement>();
/** Do while loading what would otherwise stop the race for a third of a second the first time it is seen: landmarks, and the mirrors' pictures. */
export function getReady(foot: string) {
  const inUse = [sheet, ...sculpted, place?.img].flatMap((img) => (img ? [shown(img)] : []));
  for (const old of halves.keys()) if (!inUse.includes(old)) halves.delete(old);
  for (const img of inUse) if (!halves.has(img)) {
    const cv = blank(img.width >> 1, img.height >> 1), c = cv.getContext("2d")!;
    c.imageSmoothingQuality = "high"; c.drawImage(img, 0, 0, cv.width, cv.height);
    halves.set(img, cv);
  }
  for (const name of BIG) footed(name, foot);
}
/** The same, small and without lettering, for a mirror. */
export function drawSmall(c: CanvasRenderingContext2D, name: string, x: number, y: number, scale: number): void {
  const hit = find(name), half = hit && halves.get(hit.img);
  if (!half) return;
  const [sx, sy, w, h, ax, ay, ppm] = hit.f, k = scale / ppm;
  if (h * k >= 2.5) c.drawImage(half, sx / 2, sy / 2, w / 2, h / 2, x - ax * k, y - ay * k, w * k, h * k);
}

/** A landmark settled into the evening: hazed by distance, its foot in the colour of the hill. One canvas each, repainted only as the haze changes. */
const based = new WeakMap<Picture, Map<string, HTMLCanvasElement>>();
/** A landmark with its foot in the colour of the hill, kept once made. */
function footed(name: string, tint: string): HTMLCanvasElement | null {
  const hit = find(name);
  if (!hit) return null;
  const { f: [sx, sy, w, h], img } = hit;
  let b = based.get(img)?.get(name);
  if (b) return b;
  b = blank(w, h);
  const c = b.getContext("2d")!, foot = c.createLinearGradient(0, h * 0.72, 0, h);
  c.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  c.globalCompositeOperation = "source-atop";
  foot.addColorStop(0, `rgba(${tint},0)`); foot.addColorStop(1, `rgba(${tint},.32)`);
  c.fillStyle = foot; c.fillRect(0, 0, w, h);
  if (!based.has(img)) based.set(img, new Map());
  based.get(img)!.set(name, b);
  return b;
}
const settled = new Map<string, { cv: HTMLCanvasElement; level: number; air: string }>();
export function drawLandmark(ctx: Pen, name: string, x: number, y: number, scale: number, haze: number, tint: { foot: string; air: string }, words?: SignWord[]): void {
  const hit = find(name);
  if (!hit) return;
  const { f, img } = hit, [sx, sy, w, h, ax, ay, ppm] = f, k = scale / ppm, level = Math.round(haze * 10);
  if (ctx.wash !== undefined) { // the card lays the haze on by itself; only the foot is painted beforehand
    const b = footed(name, tint.foot)!;
    ctx.wash = { color: `rgb(${tint.air})`, amount: 0.08 + haze * 0.6 };
    ctx.drawImage(b, x - ax * k, y - ay * k, w * k, h * k);
    ctx.wash = null;
    if (words) letter(ctx, f, x, y, k, words);
    return;
  }
  let s = settled.get(name);
  if (!s) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; settled.set(name, (s = { cv, level: -1, air: "" })); }
  if (s.level !== level || s.air !== tint.air) {
    s.level = level;
    s.air = tint.air;
    const c = s.cv.getContext("2d")!;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, w, h);
    c.drawImage(img, sx, sy, w, h, 0, 0, w, h);
    c.globalCompositeOperation = "source-atop";
    const foot = c.createLinearGradient(0, h * 0.72, 0, h);
    foot.addColorStop(0, `rgba(${tint.foot},0)`); foot.addColorStop(1, `rgba(${tint.foot},.32)`);
    c.fillStyle = foot; c.fillRect(0, 0, w, h);
    c.fillStyle = `rgba(${tint.air},${0.08 + level * 0.06})`; c.fillRect(0, 0, w, h);
  }
  ctx.drawImage(s.cv, x - ax * k, y - ay * k, w * k, h * k);
  if (words) letter(ctx, f, x, y, k, words);
}
