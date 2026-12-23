import { next } from "../sim/rng";
import type { Pen } from "./pen";
import type { Theme } from "./themes";

const W = 2400, H = 700; // one tile; its bottom edge sits on the horizon

function layer(draw: (c: CanvasRenderingContext2D) => void, w = W): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = H;
  draw(cv.getContext("2d")!);
  return cv;
}
function gradient(c: CanvasRenderingContext2D, y0: number, y1: number, stops: string[]) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}

function sky(c: CanvasRenderingContext2D, t: Theme) {
  c.fillStyle = gradient(c, 0, H, t.sky);
  c.fillRect(0, 0, W, H);
  const rng = { rng: 11 };
  for (let i = 0; i < t.stars; i++) { c.fillStyle = `rgba(255,240,255,${next(rng) * 0.7})`; c.fillRect(next(rng) * W, next(rng) * 230, 2, 2); }
  // Brushed clouds, lit from below.
  for (let i = 0; i < 26; i++) {
    const x = next(rng) * W, y = 170 + next(rng) * 330, w = 120 + next(rng) * 260;
    for (const dx of [-W, 0, W]) {
      for (let j = 0; j < 7; j++) {
        c.fillStyle = `rgba(${t.clouds[j < 4 ? 0 : 1]},${j < 4 ? 0.16 : 0.17})`;
        c.beginPath();
        c.ellipse(x + dx + (j - 3) * w * 0.12, y + (j < 4 ? 0 : 9), w * (0.5 - j * 0.03), 13 - j, -0.03, 0, 7);
        c.fill();
      }
    }
  }
}

type P = [number, number];
/** A lit ridge line: warm on faces toward the sun (left), violet in shade. */
function range(c: CanvasRenderingContext2D, pts: P[], base: string[], snow: number, tint: [string, string] = ["#fff0ea", "#a678c8"]) {
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], H); pts.forEach((p) => c.lineTo(...p)); c.lineTo(pts[pts.length - 1][0], H); c.closePath(); };
  path();
  c.fillStyle = gradient(c, Math.min(...pts.map((p) => p[1])), H, base);
  c.fill();
  if (!snow) return;
  c.save();
  path();
  c.clip();
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    if (y >= pts[i - 1][1] || y >= pts[i + 1][1]) continue;
    const d = Math.min(H - y, 330) * snow;
    c.fillStyle = tint[0]; // snow in the light
    c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - d * 0.62, y + d); c.lineTo(x - d * 0.3, y + d * 0.72); c.lineTo(x - d * 0.16, y + d * 0.98); c.lineTo(x + d * 0.06, y + d * 0.6); c.closePath(); c.fill();
    c.fillStyle = tint[1]; // and in shade
    c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + d * 0.06, y + d * 0.6); c.lineTo(x + d * 0.2, y + d * 0.95); c.lineTo(x + d * 0.34, y + d * 0.7); c.lineTo(x + d * 0.7, y + d); c.closePath(); c.fill();
  }
  c.restore();
}

function mountains(c: CanvasRenderingContext2D, { peaks: k }: Theme) {
  if (k.shape === "none") return;
  const up = (pts: P[]) => pts.map(([x, y]): P => [x, H - (H - y) * k.tall]);
  const west: P[] = [[0, 520], [120, 420], [230, 470], [360, 350], [470, 430], [600, 330], [740, 450], [860, 400], [1010, 480]], east: P[] = [[1500, 470], [1640, 380], [1760, 450], [1900, 320], [2040, 430], [2170, 370], [2300, 470], [2400, 520]];
  const middle: P[] = k.shape === "range" ? [[1130, 340], [1210, 400], [1320, 270], [1410, 400]] : [];
  range(c, up([...west, ...middle, ...east]), k.base, 0.4 * k.reach, k.snow);
  // Machhapuchhre, the fishtail: a steep double summit.
  if (k.shape === "fishtail") range(c, up([[980, 620], [1070, 480], [1130, 380], [1178, 230], [1200, 120], [1216, 172], [1240, 96], [1276, 220], [1330, 370], [1400, 480], [1500, 620]]), ["#c79be0", "#7d4fa8", "#d98aa0"], 0.6, k.snow);
}

function hills(c: CanvasRenderingContext2D, t: Theme) {
  const rng = { rng: 5 }, up = (y: number) => H - (H - y) * t.ridgeTall;
  const wave = (y: number, amp: number, k: number, ph: number) => (x: number) => up(y + Math.sin((x / W) * Math.PI * 2 * k + ph) * amp + Math.sin((x / W) * Math.PI * 2 * (k * 2 + 1) + ph * 2) * amp * 0.45);
  const waves = [wave(560, 42, 3, 1), wave(610, 30, 4, 2.4), wave(655, 18, 5, 0.6)];
  waves.forEach((f, n) => {
    c.fillStyle = gradient(c, up(500), H, t.ridges[n]);
    c.beginPath(); c.moveTo(0, H);
    // Mesas step in flat shelves; soft hills roll.
    for (let x = 0; x <= W; x += 8) { const y = f(x); c.lineTo(x, t.ridgeShape === "mesa" ? Math.round(y / 34) * 34 + (((x * 13) % 7) - 3) : y); }
    c.lineTo(W, H); c.fill();
    if (t.ridgeShape === "mesa") { c.save(); c.clip(); for (let y = up(500); y < H; y += 17) { c.fillStyle = (y / 17) & 1 ? "rgba(255,220,170,.13)" : "rgba(110,40,20,.12)"; c.fillRect(0, y, W, 8); } c.restore(); }
    if (t.ridgeShape === "trees") for (let x = 0; x < W; x += 9 + n * 4) { const r = 7 + n * 5 + next(rng) * 9, y = f(x); c.beginPath(); c.ellipse(x, y - r * 0.4, r * 0.8, r, 0, 0, 7); c.fill(); }
    if (t.ridgeShape === "city" && n) for (let x = 0; x < W; x += 12 + next(rng) * 16) { const w = 12 + next(rng) * 22, h = 12 + next(rng) * 34 * n; c.fillStyle = next(rng) < 0.5 ? t.ridges[n][0] : t.ridges[n][1]; c.fillRect(x, f(x) - h * 0.6, w, H); }
  });
  // Lights coming on in the houses.
  const low = t.ridgeShape === "city" ? 575 : 630;
  for (let i = 0; i < t.lights; i++) { c.fillStyle = next(rng) < 0.7 ? "#ffd98a" : "#ff9a5a"; c.fillRect(next(rng) * W, low + next(rng) * (692 - low), 3, 3); }
}

export function createBackdrop(theme: Theme) {
  const layers = [
    { cv: layer((c) => sky(c, theme)), speed: 0.12, h: 1, tall: 1 },
    { cv: layer((c) => mountains(c, theme)), speed: 0.3, h: 1, tall: 0.62 },
    { cv: layer((c) => hills(c, theme)), speed: 0.6, h: 0.9, tall: 0.8 },
  ];
  return {
    /** yaw is the road's heading in radians; horizon is in pixels. */
    draw(c: Pen, w: number, h: number, horizon: number, yaw: number, time: number) {
      const k0 = Math.max(horizon / H, h / 1150) * 1.12;
      for (const l of layers) {
        const k = k0 * l.h, tw = W * k;
        let x = -(((yaw * l.speed * w * 0.9 + tw * 0.5 - w * 0.5) % tw) + tw) % tw;
        for (; x < w; x += tw) c.drawImage(l.cv, x, horizon - H * k * l.tall + 2, tw + 1, H * k * l.tall);
      }
      if (!theme.gliders) return;
      // Paragliders circling off Sarangkot.
      const C = ["#ffc21f", "#e2333a", "#2fd0c0"];
      for (let i = 0; i < 3; i++) {
        const a = time * 0.12 + i * 2.1, s = h * (0.02 - i * 0.004);
        const x = w * (0.72 + i * 0.09) + Math.cos(a) * w * 0.05 - yaw * w * 0.2, y = horizon * (0.42 + i * 0.1) + Math.sin(a * 2) * h * 0.012;
        c.strokeStyle = C[i]; c.lineWidth = s * 0.45;
        c.beginPath(); c.arc(x, y, s * 1.5, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
        c.strokeStyle = "rgba(30,15,45,.6)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x - s * 1.2, y - s * 0.8); c.lineTo(x, y + s); c.lineTo(x + s * 1.2, y - s * 0.8); c.stroke();
        c.fillStyle = "#1a0f2b"; c.fillRect(x - s * 0.15, y + s * 0.8, s * 0.3, s * 0.6);
      }
    },
  };
}
