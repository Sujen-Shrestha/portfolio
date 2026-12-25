import { barriers } from "../sim/police";
import { overEdge, roadAt, sample } from "../sim/track";
import { brakeLit, gust, signalLit, TUMBLE } from "../sim/riding";
import { flashing } from "../sim/traffic";
import { label } from "./label";
import { DT, SEG, type MapDef, type RaceState, type Rider } from "../sim/types";
import { backdropOf } from "./backdrop";
import { createEffects, nearness, type Spot } from "./effects";
import { cameraBack } from "./outro";
import { createPen, type Painter } from "./pen";
import { project, type Camera } from "./project";
import { DRAW, drawEdge, drawLitter, drawStrip, layRoad, type Slice } from "./road";
import { edges, groundAt, waterLevel } from "./terrain";
import { drawTyre, roll, STEP, onBike } from "./tyre";
import { drawWires, type Pole } from "./wires";
import { createGlow } from "./glow";
import { signText, type SignWord } from "./signs";
import { THEMES } from "./themes";
import type { Language } from "../text";
import { BIG, bikeFrame, drawLandmark, drawSprite, hasSigns, lampHeight, prowlerFrame, riderFlip, riderFrame, riderTilt, sideLamps, swingOf, vehicleFrame } from "./sprites";

const BEHIND = 4.7; // metres from camera to player
const NO_MIRROR = new Set(["shop", "sign", "splitboard", "dhoka", "checkpost", "shrine", "gumba", "bus-back", "bus-front", "micro-back", "micro-front", "microbus-back", "microbus-front", "coach-front", "coach-back", "taxi-front", "taxi-back"]);
const LIT = new Set(["shop", "cafe", "hotel", "newar", "block", "gumba", "stall", "checkpost", "newahouse", "newashop", "dega", "pati"]); // open after dark
const AFLOAT = new Set(["boat", "barahi"]);
const SPANS = new Set(["jhulunge", "truss"]); // bridges that leave the road at its own height

/** How far left and right of where it stands a thing beside the road is drawn, in metres, given its frame on the sheet. */
export function REACHES(kind: string, x: number, f: number[]): [number, number] {
  const k = BIG.has(kind) ? 1.5 : 1, a = (-f[4] / f[6]) * k, b = ((f[2] - f[4]) / f[6]) * k;
  return x < 0 && !NO_MIRROR.has(kind) ? [-b, -a] : [a, b];
}

type Item = { flash?: number; /** How far round the back wheel is, and how blurred. */ wheel?: [number, number]; z: number; x: number; y: number; name: string; flip: boolean; shadow: number; /** Tells one sign from the next. */ seed?: number; say?: string; turn?: number; lamps?: { side: number; brake: number; /** Its side lamps: how far out, how high. */ at: [number, number]; /** Tipped with a bike. */ bike?: boolean }; swing?: { side: number; power: number; arc: boolean } };

export function createScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean; painter?: Painter }) {
  const { pen: c, painter } = createPen(canvas, opts.painter);
  let backdrop: ReturnType<typeof backdropOf> | null = null, painted = "";
  const fx = createEffects(opts.reducedMotion), glow = createGlow(c);
  const poles: (Pole & { i: number; at: number } | null)[] = [null, null]; // the last one drawn on each side
  let W = 800, H = 600, camX = 0, camY: number | null = null, rush = 0, tilt = 0, last = 0;
  let yaws: Float32Array | null = null, yawMap: MapDef | null = null;
  let sprayed = -1; // the tick water last flew
  const seen = new Map<string, Spot>();
  const spun = new Map<string, number>(); // how far round each back wheel is
  let vignette: HTMLCanvasElement | null = null;
  const bank = Object.assign(document.createElement("canvas"), { width: 2, height: 128 }); // fog lying on the fields, thicker toward the ground
  let banked = "";

  /** Where each rider was one step ago, so that a fast screen can show the places in between. */
  const was = new WeakMap<Rider, { x: number; y: number; px: number; py: number }>();
  const between = (r: Rider, alpha: number) => { const w = was.get(r); return w && w.x === r.x && w.y === r.y ? { x: w.px + (w.x - w.px) * alpha, y: w.py + (w.y - w.py) * alpha } : r; };

  const headingAt = (state: RaceState, z: number) => {
    if (!yaws || yawMap !== state.map) {
      yawMap = state.map;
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
    const p = state.riders[0], pz = ahead(p.z, p.speed), pace = p.speed / p.bike.topSpeed, me = between(p, alpha);

    const under = roadAt(state.map, pz, me.x);
    camX += (me.x - Math.max(-under.half, Math.min(under.half, me.x - under.x)) * 0.18 - camX) * (1 - Math.exp(-dt * 7.5));
    const roadY = sample(state.map, pz).y;
    camY = camY === null || Math.abs(roadY - camY) > 20 ? roadY : camY + (roadY + me.y * 0.5 - camY) * Math.min(1, dt * 14);
    const want = p.speed > 0.8 * p.bike.topSpeed && p.mode === "riding" ? Math.min(1, (pace - 0.8) * 4) : 0;
    rush += (want - rush) * Math.min(1, dt * 4);
    tilt += ((opts.reducedMotion ? 0 : -p.lean * 0.028 * Math.min(1, pace * 1.5)) - tilt) * (1 - Math.exp(-dt * 5));
    const slope = sample(state.map, pz + 12).slope;
    // Once it is over the camera lets the rider go: back, up, and looking down on the road.
    const far = opts.reducedMotion ? 0 : cameraBack(p, alpha);
    const cam: Camera = { x: camX, y: camY + 2.25 + far * 7, z: pz - BEHIND - pace * 0.7 - far * 17, focal: (0.8 - 0.14 * Math.min(1, pace)) * Math.max(0.55, Math.min(1, W / H / 1.25)), horizon: 0.335 + slope * 0.75 - far * 0.07 };

    const theme = THEMES[state.map.theme];
    if (!backdrop || painted !== state.map.theme) { painted = state.map.theme; backdrop = backdropOf(theme); }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.save();
    const [ox, oy] = fx.offset(now), rattle = opts.reducedMotion || p.mode !== "riding" || p.y > 0.05 ? 0 : (under.rough + (under.surface === "tar" ? 0 : 0.22)) * Math.min(1, pace) * 0.0042;
    c.translate(W / 2 + ox * H, H / 2 + (oy + rattle * Math.sin(pz * 1.9) * Math.cos(pz * 0.7)) * H);
    const zoom = 1 + Math.abs(tilt) * 1.1 + (ox || oy ? 0.03 : 0);
    c.rotate(tilt);
    c.scale(zoom, zoom);
    c.translate(-W / 2, -H / 2);

    const horizon = cam.horizon * H;
    backdrop.draw(c, W, H, horizon, headingAt(state, pz), now);
    if (state.rain > 0) { c.fillStyle = `rgba(74,86,110,${0.66 * state.rain})`; c.fillRect(-W * 0.1, -H * 0.1, W * 1.2, H * 1.2); } // clouds over the sunset
    c.fillStyle = theme.ground;
    c.fillRect(-W * 0.1, horizon, W * 1.2, H);

    if (theme.clear < 0.5) { // fog lying on the fields
      if (banked !== state.map.theme) {
        banked = state.map.theme;
        const b = bank.getContext("2d")!, g = b.createLinearGradient(0, 0, 0, 128), h = theme.haze;
        g.addColorStop(0, `rgba(${h},0)`); g.addColorStop(0.75, `rgba(${h},.85)`); g.addColorStop(1, `rgb(${h})`);
        b.clearRect(0, 0, 2, 128); b.fillStyle = g; b.fillRect(0, 0, 2, 128);
      }
      c.drawImage(bank, -W * 0.1, horizon - H * 0.3, W * 1.2, H * 0.32);
    }

    const road = layRoad(state.map, cam, W, H);
    const EARLY = 48; // strips within which it matters which goes first
    /** Down the bank or on the water: the road in front must cover it. */
    const sunk = (it: Item, n: number) => { const i = road[n].i; return n < EARLY && it.x < edges(state.map, i)[0] - 1 && !SPANS.has(it.name) && (AFLOAT.has(it.name) || groundAt(state.map, i, it.x) < state.map.segments[i].y - 0.4); };
    const placeAll = (n: number, low: boolean) => { items[n]?.forEach((it) => { if (inView(it, road, n, cam) && sunk(it, n) === low) place(it, road, n, cam); }); };
    /** Everything standing on one strip, then its edges, then any fog lying on it. */
    const finish = (n: number) => {
      drawLitter(c, state.map, road, n, state.wet);
      placeAll(n, false);
      drawEdge(c, state.map, road, n, now, W);
      const seg = state.map.segments[road[n].i];
      if (seg.roof && n < 60) {
        const s = road[n], m = seg.mid ?? 0;
        if (road[n].i % 2) for (const side of [-1, 1]) glow.pool(s.sx + (m + side * 5) * s.scale, s.sy - 3.4 * s.scale, 2.6 * s.scale, 1.5 * s.scale, "warm", 0.4);
        if (!state.map.segments[road[n].i - 1]?.roof && s.scale > 4) { // the name over the way in
          const l = label(language === "ne" ? "कलंकी अन्डरपास" : "Kalanki Underpass", "#ffffff"), size = 1.15 * s.scale;
          c.fillStyle = "#1d6b46"; c.fillRect(s.sx + m * s.scale - l.w * size * 0.54, s.sy - 6.85 * s.scale, l.w * size * 1.08, 1.45 * s.scale);
          c.drawImage(l.cv, s.sx + m * s.scale - (l.w * size) / 2, s.sy - 6.1 * s.scale - (l.h * size) / 2, l.w * size, l.h * size);
        }
      }
      if (!theme.drift || n < 3 || n > 60 || road[n].i % 2) return;
      const s = road[n], i = s.i, x = Math.sin(i * 1.7) * 15 + Math.sin((opts.reducedMotion ? 0 : now * 0.16) + i) * 5;
      glow.fog(s.sx + x * s.scale, s.sy - 2.2 * s.scale, 26 * s.scale, 6 * s.scale, [240, 236, 220], 0.85 * theme.drift * Math.min(1, (n - 2) / 5) * (0.6 + 0.4 * Math.sin(i * 0.9)));
    };
    playerX = me.x; playerZ = pz;
    if (state.phase !== "countdown") for (const r of state.riders) if (r.mode === "riding" || r.mode === "finished") spun.set(r.id, ((spun.get(r.id) ?? 0) + roll(r.speed) * dt) % (STEP * 4));
    const items = collect(state, ahead, road[0]?.i ?? 0, alpha);
    poles[0] = poles[1] = null;
    const under0 = state.map.segments[road[0]?.i ?? 0];
    seen.clear();
    for (const l of items) l?.sort((a, b) => b.z - a.z);
    for (let n = road.length - 2; n >= 0; n--) {
      drawStrip(c, state.map, road, n, now, W, H, items[n] && (() => placeAll(n, true)), state.wet);
      // Two strips late, so the road just in front never slices through wheels.
      if (n + 2 < road.length - 1) finish(n + 2);
    }
    finish(1);
    finish(0);
    for (const q of poles) if (q && q.i - road[0].i < 12 && !under0?.trench) { // on to the pole already behind us
      const k = (cam.focal * H) / 0.7;
      drawWires(c, q, { x: W / 2 + (q.at - cam.x) * k, y: horizon + (cam.y - roadY) * k, k });
    }

    const bricks = state.map.segments[Math.floor(p.z / SEG)]?.ways?.some((w) => w.brick && Math.abs(p.x - w.x) <= w.half); // nothing loose to throw up
    if (!bricks && p.mode === "riding" && (Math.abs(p.x - under.x) > under.half || ((under.surface !== "tar" || under.rough > 0) && p.speed > 12)) && p.speed > 5 && state.tick % 4 === 0) { const s = seen.get("player"); if (s) fx.dust(s.x, s.y, under.surface === "snow", !!THEMES[map!.theme].night); }
    if (state.tick % 5 === 0) for (const r of state.riders) {
      // A battered bike smokes; a sliding one throws sparks.
      if (r.fallen && !r.starting) { const s = seen.get(r.id + ":bike"); if (s) { if (r.fallen.speed > 5 && r.fallen.y < 0.2) fx.sparks(s.x, s.y, s.k); else if (r.frame <= 40) fx.smoke(s.x, s.y - 0.03 * s.k, r.frame, s.k); } }
      else if (r.frame <= 40 && (r.mode === "riding" || r.starting)) { const s = seen.get(r.id); if (s) fx.smoke(s.x, s.y - 0.05 * s.k, r.frame, s.k); }
    }
    if (state.wet > 0.3 && state.tick % 4 === 0 && state.tick !== sprayed) { sprayed = state.tick; for (const r of state.riders) if (r.mode === "riding" && r.speed > 9 && r.y < 0.1) { const s = seen.get(r.id); if (s) fx.spray(s.x, s.y, s.k); } }
    if (state.rain > 0) splashes(road, state.rain, now);
    // Dust streaming across on the wind.
    const blow = gust(state.map, state.tick);
    if (Math.abs(blow) > 0.4 && !opts.reducedMotion) {
      c.strokeStyle = `rgba(255,236,200,${Math.min(0.5, Math.abs(blow) * 0.2)})`; c.lineWidth = Math.max(1, H / 360);
      c.beginPath();
      for (let i = 0; i < 18; i++) { const x = ((((i * 0.37 + now * blow * (0.35 + (i % 4) * 0.08)) % 1) + 1) % 1) * W * 1.2 - W * 0.1, y = H * (0.36 + ((i * 0.61) % 1) * 0.6), len = blow * W * 0.03; c.moveTo(x, y); c.quadraticCurveTo(x + len, y - H * 0.008, x + len * 2, y); }
      c.stroke();
    }
    c.restore();
    if (state.rain > 0) pour(state.rain, pace, now);
    if (vignette) c.drawImage(vignette, 0, 0, W, H);
    fx.draw(c, W, H, dt, rush, now);
    c.show?.();
  }

  /** Drops bursting on the road ahead. */
  function splashes(road: Slice[], rain: number, now: number) {
    c.fillStyle = `rgba(214,230,246,${0.5 * rain})`;
    const beat = opts.reducedMotion ? 0 : Math.floor(now * 14);
    for (let i = 0; i < 34; i++) {
      const u = Math.sin((i + 1) * 91.7 + beat * 13.3) * 4375.5, v = u - Math.floor(u), n = 1 + Math.floor(((i * 0.618) % 1) ** 2 * 16), s = road[n];
      if (!s?.scale) continue;
      const r = Math.min(H * 0.011, s.scale * 0.07);
      c.beginPath(); c.ellipse(s.sx + (v - 0.5) * 13 * s.scale, s.sy, r, r * 0.35, 0, 0, 7); c.fill();
    }
  }
  /** A dull sky, and rain that streams past faster the faster you ride. */
  function pour(rain: number, pace: number, now: number) {
    c.fillStyle = `rgba(44,54,78,${0.26 * rain})`; c.fillRect(0, 0, W, H);
    const t = opts.reducedMotion ? 0 : now;
    for (const [n, long, fast, alpha, thick] of [[130, 0.055, 1.7, 0.34, 560], [60, 0.11, 2.5, 0.46, 330]]) {
      c.strokeStyle = `rgba(205,224,244,${alpha * rain})`; c.lineWidth = Math.max(1, H / thick);
      c.beginPath();
      for (let i = 0; i < n; i++) {
        const fall = (i * 0.618 + t * fast * (0.85 + (i % 5) * 0.07)) % 1, x = ((i * 0.7548 + Math.floor(i * 0.618 + t * fast * (0.85 + (i % 5) * 0.07)) * 0.31) % 1) * 1.2 - 0.1;
        const lean = (x - 0.5) * (0.25 + pace * 1.1) + 0.06, y = fall * 1.2 - 0.12, len = long * (0.7 + pace * 0.6);
        c.moveTo(x * W, y * H); c.lineTo(x * W + lean * len * H, (y + len) * H);
      }
      c.stroke();
    }
  }

  function collect(state: RaceState, ahead: (z: number, v: number) => number, first: number, alpha: number): (Item[] | undefined)[] {
    const out: (Item[] | undefined)[] = [];
    const add = (id: string | null, it: Item) => {
      const n = Math.floor(it.z / SEG) - first;
      if (n < 0 || n >= DRAW) return;
      (out[n] ??= []).push(id ? Object.assign(it, { id }) : it);
    };
    for (let n = 0; n < DRAW; n++) {
      const i = first + n;
      for (const pr of state.map.segments[i]?.props ?? []) add(null, { z: i * SEG + 1, x: pr.x, y: 0, name: pr.kind, flip: pr.x < 0 && !NO_MIRROR.has(pr.kind), shadow: BIG.has(pr.kind) ? 0 : 1.2, seed: i, say: pr.say });
    }
    add(null, { z: state.map.length, x: 0, y: 0, name: "gate", flip: false, shadow: 0 });
    for (const v of state.vehicles) {
      const n = Math.floor(v.z / SEG) - first;
      if (n < -3 || n > DRAW + 3) continue;
      const road = v.kind === "pedestrian" ? roadAt(state.map, v.z, v.x) : null, inner = road ? Math.abs(v.x) - Math.abs(v.x - road.x) + road.half : 0; // where the kerb is on their side
      add(null, { z: ahead(v.z, v.speed) - v.l / 2, x: v.x, y: v.y ?? 0, name: vehicleFrame(v, state.tick, inner, state.map.animals), flip: false, shadow: v.w * 0.62, seed: v.id, flash: state.tick % 16 < 9 && flashing(state, v) ? (v.kind === "tempo" ? 0 : v.w * 0.36) : undefined, lamps: v.kind !== "rock" && v.aim !== undefined && Math.floor(state.tick / 16) % 2 === 0 ? { side: Math.sign(v.aim - v.x), brake: 0, at: [v.w * 0.42, 0.85] } : undefined });
    }
    for (const b of state.prowlers) {
      const size = b.kind === "dog" ? 0.45 : b.kind === "tiger" ? 0.8 : 1.1, to = b.mode === "gone" ? b.side : Math.sign(state.riders[0].x - b.x) || 1;
      add(`beast-${b.id}`, { z: ahead(b.z, b.mode === "wait" ? 0 : b.speed), x: b.x, y: b.y, name: prowlerFrame(b, state.tick), flip: to < 0, shadow: size * (1 - b.y * 0.3) });
    }
    for (const r of state.riders) {
      if (r.fallen && !r.starting) add(r.id + ":bike", { z: ahead(r.fallen.z, r.fallen.speed), x: r.fallen.x, y: r.fallen.y, name: bikeFrame(r), flip: false, shadow: 0.9 });
      if (r.mode === "wrecked" && overEdge(state.map, r.z, r.x)) continue; // under water
      // Blink while protected after remounting.
      if (r.safeTicks > 0 && Math.floor(state.tick / 5) % 2 && !opts.reducedMotion) continue;
      const now = between(r, alpha);
      add(r.id, { z: ahead(r.z, r.speed), x: now.x, y: now.y + jolt(state, r), name: riderFrame(r, state.tick), flip: r.mode === "crashed" && r.modeTicks >= TUMBLE ? false : riderFlip(r), shadow: 0.5, swing: swingOf(r), wheel: !opts.reducedMotion && (r.mode === "riding" || r.mode === "finished") ? [spun.get(r.id) ?? 0, Math.min(1, r.speed / 40)] : undefined, turn: riderTilt(r, state.tick) + (r.mode === "riding" ? Math.max(-0.3, Math.min(0.3, r.slip * 0.055)) : 0), lamps: r.mode === "riding" ? { side: signalLit(r) ? r.signal : 0, brake: brakeLit(r) ? lampHeight(r) : 0, at: sideLamps(r), bike: true } : undefined });
    }
    const b = state.roadblock;
    if (b) for (const x of barriers(b.gapX, roadAt(state.map, b.z, 0).half).xs) add(null, { z: b.z, x, y: 0, name: "barrier", flip: false, shadow: 0.7 });
    return out;
  }

  /** Broken ground throws a bike about, each to its own beat. */
  function jolt(state: RaceState, r: Rider): number {
    if (opts.reducedMotion || r.mode !== "riding" || r.y > 0.05 || r.speed < 3) return 0;
    const { rough, surface } = roadAt(state.map, r.z, r.x), k = surface === "snow" ? 0 : rough + (surface === "gravel" ? 0.15 : 0);
    return k && Math.abs(Math.sin(r.z * 0.9 + r.x) * Math.sin(r.z * 0.37 + r.x * 2)) * 0.13 * k * Math.min(1, r.speed / 18);
  }

  let language: Language = "en";
  const lettered = new Map<string, SignWord[]>();
  const wordsOn = (it: Item) => {
    if (!hasSigns(it.name)) return undefined;
    const key = `${it.name}:${it.seed ?? 0}`;
    let s = lettered.get(key);
    if (!s) lettered.set(key, (s = signText(it.name, it.seed ?? 0, it.z, map!, language, it.say)));
    return s;
  };

  /** Cheaply, before anything is worked out about a thing: could any of it be on screen? */
  function inView(it: Item, road: Slice[], n: number, cam: Camera): boolean {
    const a = road[n], d = it.z - cam.z;
    if (d < 0.5) return false;
    const k = (cam.focal * H) / d, t = Math.max(0, Math.min(1, it.z / SEG - a.i)), sx = W / 2 + (a.bend + (road[n + 1].bend - a.bend) * t + it.x - cam.x) * k;
    return sx > -W * 0.12 - k * 20.5 && sx < W * 1.12 + k * 20.5;
  }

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
    if (it.name === "pole") {
      const side = it.x < 0 ? 0 : 1, last = poles[side], me = { x: q.sx, y: q.sy, k: q.scale, i: a.i, at: it.x };
      if (last && last.i - a.i < 14 && n < 80) drawWires(c, last, me);
      poles[side] = me;
    }
    if (THEMES[map!.theme].night && it.id && it.lamps) glow.pool(q.sx, q.sy - 4.5 * q.scale * (it.id === "player" ? 0.32 : 0.12), (it.id === "player" ? 4.6 : 1.7) * q.scale, (it.id === "player" ? 1.25 : 0.4) * q.scale, "white", it.id === "player" ? 0.42 : 0.3);
    if (BIG.has(it.name)) drawLandmark(c, it.name, q.sx, q.sy + (it.name === "barahi" || SPANS.has(it.name) ? 0 : 0.9 * q.scale), q.scale * 1.5, Math.min(1, n / 110), { foot, air }, wordsOn(it));
    else drawSprite(c, it.name, q.sx, q.sy - it.y * q.scale, q.scale, it.flip, it.turn, wordsOn(it));
    if (it.wheel) drawTyre(c, it.name, q.sx, q.sy - it.y * q.scale, q.scale, it.flip, it.turn ?? 0, it.wheel[0], it.wheel[1], !!THEMES[map!.theme].night);
    if (THEMES[map!.theme].night) shine(it, q);
    if (it.id && tags[it.id] && n < 70) {
      const l = label(tags[it.id], "#ffe6b0", 48, "#1a0f2b"), size = Math.max(H * 0.022, Math.min(H * 0.042, q.scale * 0.36));
      c.drawImage(l.cv, q.sx - (l.w * size) / 2, q.sy - (it.y + 2.05) * q.scale - l.h * size, l.w * size, l.h * size);
    }
    if (it.flash !== undefined) { // full beam, flicked at whoever is in the way
      const r = Math.max(H * 0.012, 0.6 * q.scale);
      for (const s of [-1, 1]) { glow.pool(q.sx + s * it.flash * q.scale, q.sy - 0.95 * q.scale, r * 2, r * 1.2, "white", 0.8); glow.lamp("flash", q.sx + s * it.flash * q.scale, q.sy - 0.95 * q.scale, r, 0); }
    }
    if (it.lamps) { // the winking indicator and the brake light, swung with the bike
      const { side, brake, at, bike } = it.lamps;
      const lamp = (kind: "brake" | "turn", lx: number, ly: number, r: number, wide = 1) => { const p = bike ? onBike(it.name, it.flip, it.turn ?? 0, lx, ly) : { x: lx, y: ly, turn: 0 }; glow.lamp(kind, q.sx + p.x * q.scale, q.sy - (it.y + p.y) * q.scale, r, p.turn, wide); };
      if (brake) lamp("brake", 0, brake, Math.max(2, q.scale * 0.22), 1.7);
      if (side) lamp("turn", side * at[0], at[1], Math.max(2, q.scale * (bike ? 0.24 : 0.4)));
    }
    if (it.swing?.arc) { // the blur of the blow
      const r = q.scale * 1.25, cx = q.sx + it.swing.side * q.scale * 0.25, cy = q.sy - (it.y + 1.5) * q.scale;
      const from = it.swing.side > 0 ? -1.5 : Math.PI + 1.5, to = it.swing.side > 0 ? 0.35 : Math.PI - 0.35;
      c.fillStyle = `rgba(255,240,205,${0.5 * it.swing.power})`;
      for (let i = 0; i < 9; i++) { // a crescent, slice by slice
        const a0 = from + ((to - from) * i) / 9, a1 = from + ((to - from) * (i + 1)) / 9, thin = (j: number) => 1 - 0.13 * Math.sin((j / 9) ** 1.6 * Math.PI);
        c.beginPath(); c.moveTo(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r); c.lineTo(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r);
        c.lineTo(cx + Math.cos(a1) * r * thin(i + 1), cy + Math.sin(a1) * r * thin(i + 1)); c.lineTo(cx + Math.cos(a0) * r * thin(i), cy + Math.sin(a0) * r * thin(i)); c.fill();
      }
    }
    c.globalAlpha = 1;
    if (it.id) seen.set(it.id, { x: q.sx / W, y: q.sy / H, k: nearness(it.id, it.z - playerZ, d, BEHIND) });
  }
  /** Light thrown by whatever has some to give. */
  function shine(it: Item, q: { sx: number; sy: number; scale: number }) {
    const k = q.scale, side = it.flip ? -1 : 1;
    if (k < 3.5 && it.name !== "pole") return;
    if (k < 2) return;
    if (it.name === "pole") { glow.pool(q.sx - side * 1.7 * k, q.sy - 8.1 * k, 1.5 * k, 1.5 * k, "warm", 0.95); glow.pool(q.sx - side * 2.6 * k, q.sy + 0.1 * k, 5.2 * k, 1.1 * k, "warm", 0.4); }
    else if (it.name.endsWith("-front")) for (const s of it.name === "tempo-front" ? [0] : [-1, 1]) { glow.pool(q.sx + s * 0.8 * k, q.sy - 0.95 * k, 0.95 * k, 0.95 * k, "white", 0.95); glow.pool(q.sx + s * 0.7 * k, q.sy + 0.35 * k, 2.2 * k, 0.4 * k, "white", 0.3); }
    else if (it.name.endsWith("-back")) for (const s of [-1, 1]) glow.pool(q.sx + s * 0.85 * k, q.sy - 0.95 * k, 0.6 * k, 0.6 * k, "red", 0.75);
    else if (LIT.has(it.name)) { glow.pool(q.sx, q.sy - 1.5 * k, 3 * k, 2 * k, "warm", 0.34); glow.pool(q.sx - Math.sign(it.x) * 1.6 * k, q.sy + 0.1 * k, 3.2 * k, 0.55 * k, "warm", 0.26); }
    else if (BIG.has(it.name)) glow.pool(q.sx, q.sy - 5 * k, 17 * k, 11 * k, "warm", 0.3);
  }
  let map: RaceState["map"] | null = null;
  let playerX = 0, playerZ = 0, tags: Record<string, string> = {};

  return {
    /** Which way the picture is being painted. */
    painter,
    /** Names to show above riders, by who they are. */
    setNames(names: Record<string, string>) { tags = names; },
    /** Signs and shouts from here on. */
    setLanguage(l: Language) { language = l; lettered.clear(); fx.setLanguage(l); },
    draw(state: RaceState, alpha: number) { if (map !== state.map) lettered.clear(); map = state.map; draw(state, alpha); },
    /** Call before drawing a new race. */
    reset() { fx.reset(); seen.clear(); camX = rush = tilt = 0; camY = null; },
    /** Go on in another race, with the camera where it was. */
    enter() { fx.reset(); seen.clear(); camY = null; },
    /** Call after every simulation step so no event is missed. */
    notice(state: RaceState) {
      for (const r of state.riders) {
        const w = was.get(r), far = !w || Math.abs(r.x - w.x) > 1; // put down somewhere else, not ridden there
        was.set(r, { x: r.x, y: r.y, px: far ? r.x : w.x, py: far ? r.y : w.y });
      }
      if (state.events.length) fx.notice(state, (id) => seen.get(id) ?? null);
    },
    resize(w: number, h: number, dpr: number) {
      W = canvas.width = Math.max(1, Math.round(w * dpr));
      H = canvas.height = Math.max(1, Math.round(h * dpr));
      const vw = 480, vh = Math.max(1, Math.round((480 * H) / W)), v = Object.assign(document.createElement("canvas"), { width: vw, height: vh }), g = v.getContext("2d")!;
      const f = g.createRadialGradient(vw / 2, vh / 2, vh * 0.35, vw / 2, vh / 2, Math.max(vw, vh) * 0.75);
      f.addColorStop(0, "rgba(40,10,70,0)"); f.addColorStop(1, "rgba(30,8,60,.55)");
      g.fillStyle = f; g.fillRect(0, 0, vw, vh);
      vignette = v;
    },
    dispose() { c.dispose?.(); canvas.width = canvas.height = 1; },
  };
}
export type Scene = ReturnType<typeof createScene>;
