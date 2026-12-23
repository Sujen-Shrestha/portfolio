import { barriers } from "../sim/police";
import { sample } from "../sim/track";
import { brakeLit, gust, signalLit, TUMBLE } from "../sim/riding";
import { DT, halfOf, SEG, type RaceState } from "../sim/types";
import { createBackdrop } from "./backdrop";
import { createEffects } from "./effects";
import { pullBack } from "./outro";
import { project, type Camera } from "./project";
import { DRAW, drawStrip, layRoad, type Slice } from "./road";
import { groundAt, waterLevel } from "./terrain";
import { signText, type SignWord } from "./signs";
import { THEMES } from "./themes";
import type { Language } from "../text";
import { bikeFrame, drawLandmark, drawSprite, hasSigns, LEAN_STEP, lampHeight, riderFlip, riderFrame, riderTilt, swingOf, vehicleFrame } from "./sprites";

const BEHIND = 4.7; // metres from camera to player
const NO_MIRROR = new Set(["shop", "sign", "checkpost"]);
const BIG = new Set(["stupa", "barahi", "falls", "museum", "temple", "viewpoint", "swayambhu", "boudha", "pashupati", "buspark", "jhulunge", "truss", "cablecar", "bandipur", "gompa", "caves", "chortens", "walledcity", "tharu", "machan", "parkgate", "fort"]);
const AFLOAT = new Set(["boat", "barahi"]);
const SPANS = new Set(["jhulunge", "truss"]); // bridges that leave the road at its own height

type Item = { z: number; x: number; y: number; name: string; flip: boolean; shadow: number; /** Tells one sign from the next. */ seed?: number; turn?: number; lamps?: { side: number; brake: number; lean: number; /** Where the indicator sits: out from the middle, and up. */ at?: [number, number] }; swing?: { side: number; power: number; arc: boolean } };

export function createScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }) {
  const c = canvas.getContext("2d", { alpha: false })!;
  let backdrop: ReturnType<typeof createBackdrop> | null = null, painted = "";
  const fx = createEffects(opts.reducedMotion);
  let W = 800, H = 600, camX = 0, camY: number | null = null, rush = 0, tilt = 0, last = 0;
  let yaws: Float32Array | null = null, yawMap = "";
  const seen = new Map<string, { x: number; y: number }>();
  let vignette: CanvasGradient | null = null;

  const headingAt = (state: RaceState, z: number) => {
    if (!yaws || yawMap !== state.map.id) {
      yawMap = state.map.id;
      yaws = new Float32Array(state.map.segments.length + 1);
      state.map.segments.forEach((s, i) => { yaws![i + 1] = yaws![i] + s.curve * SEG; });
    }
    const i = Math.min(yaws.length - 2, Math.max(0, Math.floor(z / SEG)));
    return yaws[i] + (yaws[i + 1] - yaws[i]) * (z / SEG - i);
  };

  function draw(state: RaceState, alpha: number) {
    if (state.tick < fx.holdUntil) return; // hit-stop
    const now = performance.now() / 1000, dt = Math.min(0.05, last ? now - last : 0.016);
    last = now;
    const ahead = (z: number, speed: number) => z - (state.phase === "countdown" ? 0 : speed * DT * (1 - alpha));
    const p = state.riders[0], pz = ahead(p.z, p.speed), pace = p.speed / p.bike.topSpeed;

    camX += (p.x * 0.82 - camX) * (1 - Math.exp(-dt * 7.5));
    const roadY = sample(state.map, pz).y;
    camY = camY === null || Math.abs(roadY - camY) > 20 ? roadY : camY + (roadY + p.y * 0.5 - camY) * Math.min(1, dt * 14);
    const want = p.speed > 0.8 * p.bike.topSpeed && p.mode === "riding" ? Math.min(1, (pace - 0.8) * 4) : 0;
    rush += (want - rush) * Math.min(1, dt * 4);
    tilt += ((opts.reducedMotion ? 0 : -p.lean * 0.028 * Math.min(1, pace * 1.5)) - tilt) * (1 - Math.exp(-dt * 5));
    const slope = sample(state.map, pz + 12).slope;
    // Past the line the camera lets the rider go: back, up, and looking down on the road.
    const far = p.mode === "finished" && !opts.reducedMotion ? pullBack(p.modeTicks - 1 + alpha) : 0;
    const cam: Camera = { x: camX, y: camY + 2.25 + far * 7, z: pz - BEHIND - pace * 0.7 - far * 17, focal: 0.8 - 0.14 * Math.min(1, pace), horizon: 0.335 + slope * 0.75 - far * 0.07 };

    const theme = THEMES[state.map.theme];
    if (!backdrop || painted !== state.map.theme) { painted = state.map.theme; backdrop = createBackdrop(theme); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.save();
    const [ox, oy] = fx.offset(now);
    c.translate(W / 2 + ox * H, H / 2 + oy * H);
    const zoom = 1 + Math.abs(tilt) * 1.1 + (ox || oy ? 0.03 : 0);
    c.rotate(tilt);
    c.scale(zoom, zoom);
    c.translate(-W / 2, -H / 2);

    const horizon = cam.horizon * H;
    backdrop.draw(c, W, H, horizon, headingAt(state, pz), now);
    c.fillStyle = theme.ground;
    c.fillRect(-W * 0.1, horizon, W * 1.2, H);

    if (theme.clear < 0.5) { // fog lying on the fields
      const g = c.createLinearGradient(0, horizon - H * 0.3, 0, horizon + H * 0.02), h = theme.haze;
      g.addColorStop(0, `rgba(${h},0)`); g.addColorStop(0.75, `rgba(${h},.85)`); g.addColorStop(1, `rgb(${h})`);
      c.fillStyle = g; c.fillRect(-W * 0.1, horizon - H * 0.3, W * 1.2, H * 0.32);
    }

    const road = layRoad(state.map, cam, W, H);
    const placeAll = (n: number) => { items[n]?.sort((a, b) => b.z - a.z).forEach((it) => place(it, road, n, cam)); };
    playerX = p.x;
    const items = collect(state, ahead, road[0]?.i ?? 0);
    seen.clear();
    for (let n = road.length - 2; n >= 0; n--) {
      drawStrip(c, state.map, road, n, now, W, H);
      // Two strips late, so the road just in front never slices through wheels.
      if (n + 2 < road.length - 1) placeAll(n + 2);
    }
    placeAll(1);
    placeAll(0);

    if (p.mode === "riding" && Math.abs(p.x) > halfOf(state.map) && p.speed > 5 && state.tick % 4 === 0) { const s = seen.get("player"); if (s) fx.dust(s.x, s.y); }
    if (state.tick % 5 === 0) for (const r of state.riders) {
      // A battered bike smokes; a sliding one throws sparks.
      if (r.fallen && !r.starting) { const s = seen.get(r.id + ":bike"); if (s) { if (r.fallen.speed > 5 && r.fallen.y < 0.2) fx.sparks(s.x, s.y); else if (r.frame <= 40) fx.smoke(s.x, s.y - 0.03, r.frame); } }
      else if (r.frame <= 40 && (r.mode === "riding" || r.starting)) { const s = seen.get(r.id); if (s) fx.smoke(s.x, s.y - 0.05, r.frame); }
    }
    // Dust streaming across on the wind.
    const blow = gust(state.map, state.tick);
    if (Math.abs(blow) > 0.4 && !opts.reducedMotion) {
      c.strokeStyle = `rgba(255,236,200,${Math.min(0.5, Math.abs(blow) * 0.2)})`; c.lineWidth = Math.max(1, H / 360);
      c.beginPath();
      for (let i = 0; i < 18; i++) { const x = ((((i * 0.37 + now * blow * (0.35 + (i % 4) * 0.08)) % 1) + 1) % 1) * W * 1.2 - W * 0.1, y = H * (0.36 + ((i * 0.61) % 1) * 0.6), len = blow * W * 0.03; c.moveTo(x, y); c.quadraticCurveTo(x + len, y - H * 0.008, x + len * 2, y); }
      c.stroke();
    }
    c.restore();
    if (vignette) { c.fillStyle = vignette; c.fillRect(0, 0, W, H); }
    fx.draw(c, W, H, dt, rush, now);
  }

  function collect(state: RaceState, ahead: (z: number, v: number) => number, first: number): (Item[] | undefined)[] {
    const out: (Item[] | undefined)[] = [];
    const add = (id: string | null, it: Item) => {
      const n = Math.floor(it.z / SEG) - first;
      if (n < 0 || n >= DRAW) return;
      (out[n] ??= []).push(id ? Object.assign(it, { id }) : it);
    };
    for (let n = 0; n < DRAW; n++) {
      const i = first + n;
      for (const pr of state.map.segments[i]?.props ?? []) add(null, { z: i * SEG + 1, x: pr.x, y: 0, name: pr.kind, flip: pr.x < 0 && !NO_MIRROR.has(pr.kind), shadow: BIG.has(pr.kind) ? 0 : 1.2, seed: i });
    }
    add(null, { z: state.map.length, x: 0, y: 0, name: "gate", flip: false, shadow: 0 });
    for (const v of state.vehicles) add(null, { z: ahead(v.z, v.speed) - v.l / 2, x: v.x, y: 0, name: vehicleFrame(v, state.tick, halfOf(state.map), state.map.animals), flip: false, shadow: v.w * 0.62, seed: v.id, lamps: v.aim !== undefined && Math.floor(state.tick / 16) % 2 === 0 ? { side: Math.sign(v.aim - v.x), brake: 0, lean: 0, at: [v.w * 0.42, 0.85] } : undefined });
    for (const r of state.riders) {
      if (r.fallen && !r.starting) add(r.id + ":bike", { z: ahead(r.fallen.z, r.fallen.speed), x: r.fallen.x, y: r.fallen.y, name: bikeFrame(r), flip: false, shadow: 0.9 });
      if (r.mode === "wrecked" && r.x < -(state.map.segments[Math.floor(r.z / SEG)]?.lake ?? 99)) continue; // under water
      // Blink while protected after remounting.
      if (r.safeTicks > 0 && Math.floor(state.tick / 5) % 2 && !opts.reducedMotion) continue;
      add(r.id, { z: ahead(r.z, r.speed), x: r.x, y: r.y, name: riderFrame(r, state.tick), flip: r.mode === "crashed" && r.modeTicks >= TUMBLE ? false : riderFlip(r), shadow: 0.5, swing: swingOf(r), turn: riderTilt(r, state.tick), lamps: r.mode === "riding" ? { side: signalLit(r) ? r.signal : 0, brake: brakeLit(r) ? lampHeight(r) : 0, lean: r.lean } : undefined });
    }
    const b = state.roadblock;
    if (b) for (const x of barriers(b.gapX, halfOf(state.map)).xs) add(null, { z: b.z, x, y: 0, name: "barrier", flip: false, shadow: 0.7 });
    return out;
  }

  let language: Language = "en";
  const lettered = new Map<string, SignWord[]>();
  const wordsOn = (it: Item) => {
    if (!hasSigns(it.name)) return undefined;
    const key = `${it.name}:${it.seed ?? 0}`;
    let s = lettered.get(key);
    if (!s) lettered.set(key, (s = signText(it.name, it.seed ?? 0, it.z, map!, language)));
    return s;
  };

  function place(it: Item & { id?: string }, road: Slice[], n: number, cam: Camera) {
    const a = road[n], b = road[n + 1];
    const t = Math.max(0, Math.min(1, it.z / SEG - a.i));
    const y = AFLOAT.has(it.name) ? waterLevel(map!) : SPANS.has(it.name) ? map!.segments[a.i].y : groundAt(map!, a.i, it.x) * (1 - t) + groundAt(map!, b.i, it.x) * t;
    // Attackers throw their weight into the blow.
    const lunge = it.swing ? it.swing.side * 0.4 * it.swing.power : 0;
    const q = project(cam, a.bend + (b.bend - a.bend) * t + it.x + lunge, y, it.z, W, H);
    if (!q || q.sx < -W * 0.12 - q.scale * 20 || q.sx > W * 1.12 + q.scale * 20) return;
    // Fade only what would hide the player; a rider alongside stays solid.
    const d = it.z - cam.z, solid = it.id === "player" ? 1 : Math.min(it.z < cam.z + BEHIND - 0.6 && Math.abs(it.x - playerX) < 0.9 ? 0.5 : 1, (d - 1.6) / 1.2);
    // In fog, things come out of the white.
    const { clear, foot, air } = THEMES[map!.theme], seenAt = clear < 0.5 && it.id !== "player" ? Math.max(0, Math.min(1, (DRAW * clear * 0.95 - n) / (DRAW * clear * 0.75))) : 1;
    if (solid * seenAt <= 0.02) return;
    c.globalAlpha = solid * seenAt;
    if (it.shadow) {
      c.fillStyle = "rgba(26,12,44,.38)";
      c.beginPath();
      c.ellipse(q.sx, q.sy, it.shadow * q.scale, it.shadow * q.scale * 0.2, 0, 0, 7);
      c.fill();
    }
    if (BIG.has(it.name)) drawLandmark(c, it.name, q.sx, q.sy + (it.name === "barahi" || SPANS.has(it.name) ? 0 : 0.9 * q.scale), q.scale * 1.5, Math.min(1, n / 110), { foot, air }, wordsOn(it));
    else drawSprite(c, it.name, q.sx, q.sy - it.y * q.scale, q.scale, it.flip, it.turn, wordsOn(it));
    if (it.lamps) { // the winking indicator and the brake light, swung with the bike
      const a = it.lamps.lean * 2 * LEAN_STEP;
      const glow = (lx: number, ly: number, r: number, core: string, mid: string, edge: string, wide = 1) => {
        c.save();
        c.translate(q.sx + (lx * Math.cos(a) + ly * Math.sin(a)) * q.scale, q.sy - (it.y + ly * Math.cos(a) - lx * Math.sin(a)) * q.scale);
        c.rotate(a);
        c.scale(wide, 1);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
        g.addColorStop(0, core); g.addColorStop(0.28, mid); g.addColorStop(1, edge);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
        c.restore();
      };
      if (it.lamps.brake) glow(0, it.lamps.brake, Math.max(2, q.scale * 0.22), "#fff0e6", "#ff2418", "rgba(255,20,20,0)", 1.7);
      if (it.lamps.side) glow(it.lamps.side * (it.lamps.at?.[0] ?? 0.25), it.lamps.at?.[1] ?? 0.66, Math.max(2, q.scale * (it.lamps.at ? 0.4 : 0.24)), "#fff3c4", "#ffae1f", "rgba(255,140,20,0)");
    }
    if (it.swing?.arc) { // the blur of the blow
      const r = q.scale * 1.25, cx = q.sx + it.swing.side * q.scale * 0.25, cy = q.sy - (it.y + 1.5) * q.scale;
      const from = it.swing.side > 0 ? -1.5 : Math.PI + 1.5, to = it.swing.side > 0 ? 0.35 : Math.PI - 0.35;
      c.fillStyle = `rgba(255,246,210,${0.65 * it.swing.power})`;
      c.beginPath();
      c.arc(cx, cy, r, from, to, it.swing.side < 0);
      c.arc(cx - it.swing.side * r * 0.12, cy + r * 0.1, r * 0.72, to, from, it.swing.side > 0);
      c.fill();
    }
    c.globalAlpha = 1;
    if (it.id) seen.set(it.id, { x: q.sx / W, y: q.sy / H });
  }
  let map: RaceState["map"] | null = null;
  let playerX = 0;

  return {
    /** Signs and shouts from here on. */
    setLanguage(l: Language) { language = l; lettered.clear(); fx.setLanguage(l); },
    draw(state: RaceState, alpha: number) { if (map !== state.map) lettered.clear(); map = state.map; draw(state, alpha); },
    /** Call before drawing a new race. */
    reset() { fx.reset(); seen.clear(); camX = rush = tilt = 0; camY = null; },
    /** Call after every simulation step so no event is missed. */
    notice(state: RaceState) { if (state.events.length) fx.notice(state, (id) => seen.get(id) ?? null); },
    resize(w: number, h: number, dpr: number) {
      W = canvas.width = Math.max(1, Math.round(w * dpr));
      H = canvas.height = Math.max(1, Math.round(h * dpr));
      vignette = c.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.75);
      vignette.addColorStop(0, "rgba(40,10,70,0)");
      vignette.addColorStop(1, "rgba(30,8,60,.55)");
    },
    dispose() { canvas.width = canvas.height = 1; },
  };
}
export type Scene = ReturnType<typeof createScene>;
