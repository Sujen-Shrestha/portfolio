import type { RaceState, SimEvent } from "../sim/types";
import { TEXT, type Language } from "../text";
import { label } from "./label";
import type { Pen } from "./pen";

type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; star: boolean; float?: boolean; k?: number };
type Shout = { text: string; x: number; y: number; life: number; color: string; tilt: number };

const HOLD: Record<string, number> = { punch: 3, kick: 5, weapon: 5 };

/** Police light falling in from one side of the view. */
const sweeps: HTMLCanvasElement[] = [];
function sweep(side: 0 | 1, rgb: string) {
  if (sweeps[side]) return sweeps[side];
  const cv = Object.assign(document.createElement("canvas"), { width: 128, height: 2 }), c = cv.getContext("2d")!, g = c.createLinearGradient(side * 128, 0, 128 - side * 128, 0);
  g.addColorStop(0, `rgb(${rgb})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 128, 2);
  return (sweeps[side] = cv);
}

/** Metres from the player past which another rider throws up nothing. */
export const NEAR = 30;
/** How large a rider's particles are, 1 beside the player and 0 for none: `gap` metres ahead of the player, `depth` metres from the camera. */
export const nearness = (id: string, gap: number, depth: number, behind: number) => (id === "player" ? 1 : gap > NEAR ? 0 : Math.min(1, behind / depth));
/** Where something is on screen, as view fractions, and its nearness. */
export type Spot = { x: number; y: number; k: number };

/** Screen-space feedback. Positions are fractions of the view, so resizing is harmless. */
export function createEffects(reducedMotion: boolean) {
  let parts: Particle[] = [], shouts: Shout[] = [];
  let language: Language = "en";
  let miss = 0; // seconds of near-miss streaks left
  let police = 0; // seconds of lights left
  let shake = 0, flash = 0, flashColor = "255,255,255", holdUntil = -1, seq = 0;
  const pick = (k: string) => { const l = TEXT[language].shouts[k]; return l[seq++ % l.length]; };

  const burst = (x: number, y: number, n: number, colors: string[], speed: number, star = false, k = 1) => {
    if (!k) return;
    speed *= k;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (seq % 7), v = speed * (0.5 + ((i * 37) % 10) / 14);
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, life: 0, max: 0.35 + ((i * 13) % 10) / 25, size: (star ? 0.02 : 0.012 + ((i * 7) % 5) / 400) * k, color: colors[i % colors.length], star, k });
    }
  };
  const shout = (text: string, x: number, y: number, color: string) => { shouts = [...shouts.filter((s) => Math.abs(s.x - x) > 0.22 || Math.abs(s.y - y) > 0.12).slice(-1), { text, x, y, life: 0, color, tilt: (seq++ % 2 ? 1 : -1) * 0.1 }]; };

  return {
    setLanguage(l: Language) { language = l; shouts = []; },
    get holdUntil() { return holdUntil; },
    /** Ticks restart at 0 with each race, so nothing timed may carry over. */
    reset() { parts = []; shouts = []; shake = flash = police = miss = 0; holdUntil = -1; },
    /** `at` finds a rider on screen as view fractions, or null if out of sight. */
    notice(state: RaceState, at: (id: string) => Spot | null) {
      for (const e of state.events) {
        const mine = e.rider === "player" || e.other === "player";
        const p = at(e.type === "hit" ? e.other! : e.rider);
        if (e.type === "hit" && p) {
          burst(p.x, p.y - 0.12 * p.k, mine ? 10 : 5, ["#fff6c4", "#ffc21f", "#ff5a2a"], 0.5, true, p.k);
          if (mine) {
            shout(pick(e.kind!), p.x, p.y - 0.24, e.other === "player" ? "#ff4a4a" : "#ffd23d");
            shake = Math.max(shake, e.kind === "punch" ? 0.4 : 0.8);
            flash = e.kind === "punch" ? 0.12 : 0.22; flashColor = e.other === "player" ? "255,60,60" : "255,255,255";
            if (!reducedMotion) holdUntil = state.tick + HOLD[e.kind!];
          }
        }
        if (e.type === "bump" && p) { burst(p.x, p.y - 0.06 * p.k, mine ? 7 : 4, ["#fff6c4", "#ffb52e"], 0.4, true, p.k); if (mine) { shout(pick("bump"), p.x, p.y - 0.2, "#ffd23d"); shake = Math.max(shake, 0.45); } }
        if (e.type === "cheer" && p && mine) shout(pick("cheer"), p.x, p.y - 0.3, e.rider === "player" ? "#6dffb8" : "#ff9ad5");
        if (e.type === "crash" && p) {
          burst(p.x, p.y, 16, ["#d9b48a", "#a87a58", "#f3e2c4"], 0.55, false, p.k);
          if (mine) { shout(pick("crash"), p.x, p.y - 0.22, "#ff7a3d"); shake = Math.max(shake, e.rider === "player" ? 1.4 : 0.5); if (e.rider === "player") { flash = 0.35; flashColor = "255,120,60"; } }
        }
        if (e.type === "splash" && p) {
          const cliff = state.map.edge === "cliff" && !state.map.segments[Math.floor(state.riders[0].z / 5)]?.deck;
          burst(p.x, p.y, 26, cliff ? ["#d9b48a", "#a87a58", "#f3e2c4"] : ["#bfe4ff", "#5f8fe0", "#ffffff"], 0.8, false, p.k);
          if (e.rider === "player") { shake = Math.max(shake, 1); shout(pick(cliff ? "fall" : "splash"), p.x, p.y - 0.15, cliff ? "#ff7a3d" : "#8fd6ff"); }
        }
        if (e.type === "rain") { shout(pick("rain"), 0.5, 0.32, "#9fd4ff"); if (!reducedMotion) { flash = 0.3; flashColor = "214,226,255"; } }
        if (e.type === "slide") { shout(pick("slide"), 0.5, 0.3, "#ffb04a"); shake = Math.max(shake, 1.6); }
        if (e.type === "alarm") { shout(pick("alarm"), 0.5, 0.34, "#ffd23d"); police = 2.6; }
        if (e.type === "trample" && e.rider === "player") { const q = at(e.other!); if (q) { burst(q.x, q.y, 14, ["#d9b48a", "#fff6c4", "#ff8a1f"], 0.6, true); shout(pick("runover"), q.x, q.y - 0.2, "#ffd23d"); } shake = Math.max(shake, 0.9); if (!reducedMotion) holdUntil = state.tick + 3; }
        else if (e.type === "trample") { const q = at("player"); if (q) { burst(q.x, q.y, 14, ["#d9b48a", "#fff6c4", "#ff5a2a"], 0.6, true); shout(pick("trample"), q.x, q.y - 0.2, "#ff4a4a"); } shake = Math.max(shake, 1.3); flash = 0.35; flashColor = "255,60,60"; }
        if (e.rider !== "player") continue;
        if (e.type === "growl") { const b = at(e.other!), k = state.prowlers.find((o) => `beast-${o.id}` === e.other)?.kind; if (b && k) shout(pick(k), b.x, b.y - 0.12, k === "dog" ? "#ffd23d" : "#ff7a3d"); if (k && k !== "dog") shake = Math.max(shake, 0.5); }
        if (e.type === "bite" && p) { burst(p.x, p.y - 0.1, 10, ["#fff6c4", "#ff5a2a", "#ff4a4a"], 0.5, true); shout(pick("bite"), p.x, p.y - 0.24, "#ff4a4a"); shake = Math.max(shake, 0.9); flash = 0.22; flashColor = "255,60,60"; if (!reducedMotion) holdUntil = state.tick + 3; }
        if (e.type === "yelp") { const b = at(e.other!) ?? p; if (b) { burst(b.x, b.y - 0.05, 9, ["#fff6c4", "#ffc21f", "#ffffff"], 0.45, true); shout(pick("yelp"), b.x, b.y - 0.16, "#6dffb8"); } shake = Math.max(shake, 0.4); if (!reducedMotion) holdUntil = state.tick + 3; }
        if (e.type === "nearmiss") { shout(pick("nearmiss"), 0.5, 0.44, "#7fe3ff"); miss = 0.6; shake = Math.max(shake, 0.3); }
        if (e.type === "start") shout(pick("start"), 0.5, 0.5, "#6dffb8");
        if (e.type === "lead") shout(pick("lead"), 0.5, 0.5, "#7dffb0");
        if (e.type === "stall") shout(pick("stall"), 0.5, 0.45, "#ff7a3d");
        if (e.type === "steal") shout(pick("steal"), 0.5, 0.42, "#6dffb8");
        if (e.type === "jump") shout(pick("jump"), 0.5, 0.45, "#7fe3ff");
        if (e.type === "roadblock" || (e.type === "heat" && !state.events.some((o) => o.type === "alarm"))) shout(pick(e.type), 0.5, 0.3, "#7fb0ff");
      }
    },
    dust(x: number, y: number, snow = false, night = false) { burst(x, y, 2, night ? (snow ? ["#8d95b4", "#767e9e"] : ["#6e5c5e", "#584a54"]) : snow ? ["#ffffff", "#dde6f3"] : ["#d9b48a", "#b98c5e"], 0.14); seq++; },
    /** Water off a tyre. */
    spray(x: number, y: number, k = 1) { burst(x, y, 2, ["#c9dcec", "#93abc4"], 0.16, false, k); seq++; },
    sparks(x: number, y: number, k = 1) { burst(x, y, 4, ["#ffe27a", "#ff9a2e"], 0.35, true, k); seq++; },
    smoke(x: number, y: number, frame: number, k = 1) { if (!k) return; const g = frame <= 20 ? "#3a3246" : "#8d86a0"; parts.push({ x: x + (((seq++ % 5) - 2) / 300) * k, y, vx: 0.02 * k, vy: -0.22 * k, life: 0, max: 0.8, size: 0.02 * k, color: g, star: false, float: true }); },
    offset(time: number): [number, number] {
      if (reducedMotion || shake < 0.01) return [0, 0];
      return [Math.sin(time * 97) * shake * 0.014, Math.cos(time * 113) * shake * 0.012];
    },
    draw(c: Pen, w: number, h: number, dt: number, rush: number, time: number) {
      shake *= Math.exp(-7 * dt);
      parts = parts.filter((p) => (p.life += dt) < p.max);
      for (const p of parts) {
        p.x += (p.vx * dt * h) / w; p.y += p.vy * dt; if (!p.float) p.vy += 0.9 * (p.k ?? 1) * dt;
        const k = 1 - p.life / p.max, r = p.size * h * (p.star ? k : 1.6 - k * 0.6);
        c.globalAlpha = p.star ? 1 : k * 0.7;
        c.fillStyle = p.color;
        c.beginPath();
        if (p.star) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, q = i % 2 ? r * 0.4 : r; c.lineTo(p.x * w + Math.cos(a) * q, p.y * h + Math.sin(a) * q); }
        else c.arc(p.x * w, p.y * h, r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
      miss = Math.max(0, miss - dt);
      rush = Math.max(rush, miss * 3.5);
      if (rush > 0 && !reducedMotion) {
        c.strokeStyle = miss > 0 ? `rgba(150,232,255,${Math.min(0.85, rush * 0.42)})` : `rgba(255,235,255,${rush * 0.32})`;
        c.lineWidth = Math.max(1, h / 420);
        c.beginPath();
        for (let i = 0; i < 26; i++) {
          const a = i * 2.399 + 0.2, t = (time * 2.6 + i * 0.37) % 1, r0 = 0.5 + t * 0.5, r1 = r0 + 0.1 + t * 0.12;
          c.moveTo(w / 2 + Math.cos(a) * r0 * w * 0.62, h * 0.45 + Math.sin(a) * r0 * h * 0.7);
          c.lineTo(w / 2 + Math.cos(a) * r1 * w * 0.62, h * 0.45 + Math.sin(a) * r1 * h * 0.7);
        }
        c.stroke();
      }
      shouts = shouts.filter((s) => (s.life += dt) < 0.8);
      for (const s of shouts) {
        const pop = Math.min(1, s.life * 9), size = h * 0.085 * (reducedMotion ? 1 : 1.35 - 0.35 * pop);
        c.save();
        c.globalAlpha = Math.min(1, (0.8 - s.life) * 5);
        c.translate(Math.max(0.14, Math.min(0.86, s.x)) * w, (Math.max(0.16, s.y) - s.life * 0.08) * h);
        c.rotate(s.tilt);
        const l = label(s.text, s.color, 110, "#1a0f2b");
        c.drawImage(l.cv, (-l.w * size) / 2, (-l.h * size) / 2 - size * 0.32, l.w * size, l.h * size);
        c.restore();
      }
      // Red and blue sweep the edges of the view, slowly enough to be easy on the eyes.
      police = Math.max(0, police - dt);
      if (police > 0) {
        const beat = reducedMotion ? 0.5 : Math.sin(police * 9) * 0.5 + 0.5, fade = Math.min(1, police) * 0.62;
        for (const [side, rgb, k] of [[0, "255,40,60", beat], [1, "50,110,255", 1 - beat]] as const) {
          c.globalAlpha = fade * (0.25 + k * 0.75);
          c.drawImage(sweep(side, rgb), side ? w * 0.72 : 0, 0, w * 0.28, h);
        }
        c.globalAlpha = 1;
      }
      flash = Math.max(0, flash - dt * 1.6);
      if (flash > 0.01 && !reducedMotion) { c.fillStyle = `rgba(${flashColor},${flash})`; c.fillRect(0, 0, w, h); }
    },
  };
}
export type Effects = ReturnType<typeof createEffects>;
export type { SimEvent };
