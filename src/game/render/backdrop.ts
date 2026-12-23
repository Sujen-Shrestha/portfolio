import { next } from "../sim/rng";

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

function sky(c: CanvasRenderingContext2D) {
  c.fillStyle = gradient(c, 0, H, ["#1d1346", "#43217a", "#8b3088", "#e0526f", "#ff9a4d", "#ffd07a"]);
  c.fillRect(0, 0, W, H);
  const rng = { rng: 11 };
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,240,255,${next(rng) * 0.7})`; c.fillRect(next(rng) * W, next(rng) * 230, 2, 2); }
  // Brushed clouds, lit from below.
  for (let i = 0; i < 26; i++) {
    const x = next(rng) * W, y = 170 + next(rng) * 330, w = 120 + next(rng) * 260;
    for (const dx of [-W, 0, W]) {
      for (let j = 0; j < 7; j++) {
        c.fillStyle = j < 4 ? "rgba(92,38,120,.16)" : "rgba(255,170,130,.17)";
        c.beginPath();
        c.ellipse(x + dx + (j - 3) * w * 0.12, y + (j < 4 ? 0 : 9), w * (0.5 - j * 0.03), 13 - j, -0.03, 0, 7);
        c.fill();
      }
    }
  }
}

type P = [number, number];
/** A lit ridge line: warm on faces toward the sun (left), violet in shade. */
function range(c: CanvasRenderingContext2D, pts: P[], base: string[], snow: number) {
  const path = () => { c.beginPath(); c.moveTo(pts[0][0], H); pts.forEach((p) => c.lineTo(...p)); c.lineTo(pts[pts.length - 1][0], H); c.closePath(); };
  path();
  c.fillStyle = gradient(c, Math.min(...pts.map((p) => p[1])), H, base);
  c.fill();
  c.save();
  path();
  c.clip();
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    if (y >= pts[i - 1][1] || y >= pts[i + 1][1]) continue;
    const d = Math.min(H - y, 330) * snow;
    c.fillStyle = "#fff0ea"; // snow in the light
    c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x - d * 0.62, y + d); c.lineTo(x - d * 0.3, y + d * 0.72); c.lineTo(x - d * 0.16, y + d * 0.98); c.lineTo(x + d * 0.06, y + d * 0.6); c.closePath(); c.fill();
    c.fillStyle = "#a678c8"; // and in shade
    c.beginPath(); c.moveTo(x, y - 4); c.lineTo(x + d * 0.06, y + d * 0.6); c.lineTo(x + d * 0.2, y + d * 0.95); c.lineTo(x + d * 0.34, y + d * 0.7); c.lineTo(x + d * 0.7, y + d); c.closePath(); c.fill();
  }
  c.restore();
}

function mountains(c: CanvasRenderingContext2D) {
  range(c, [[0, 520], [120, 420], [230, 470], [360, 350], [470, 430], [600, 330], [740, 450], [860, 400], [1010, 480], [1500, 470], [1640, 380], [1760, 450], [1900, 320], [2040, 430], [2170, 370], [2300, 470], [2400, 520]], ["#b98bd6", "#8a5bb0", "#d98aa0"], 0.4);
  // Machhapuchhre, the fishtail: a steep double summit.
  range(c, [[980, 620], [1070, 480], [1130, 380], [1178, 230], [1200, 120], [1216, 172], [1240, 96], [1276, 220], [1330, 370], [1400, 480], [1500, 620]], ["#c79be0", "#7d4fa8", "#d98aa0"], 0.6);
}

function hills(c: CanvasRenderingContext2D) {
  const wave = (y: number, amp: number, k: number, ph: number) => (x: number) => y + Math.sin((x / W) * Math.PI * 2 * k + ph) * amp + Math.sin((x / W) * Math.PI * 2 * (k * 2 + 1) + ph * 2) * amp * 0.45;
  for (const [f, col] of [[wave(560, 42, 3, 1), ["#7a4a94", "#5a3a80"]], [wave(610, 30, 4, 2.4), ["#4d3a7c", "#3f5a6a"]], [wave(655, 18, 5, 0.6), ["#33406a", "#2c5a52"]]] as const) {
    c.fillStyle = gradient(c, 500, H, [...col]);
    c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 8) c.lineTo(x, f(x));
    c.lineTo(W, H); c.fill();
  }
  // Lights coming on in the hillside houses.
  const rng = { rng: 5 };
  for (let i = 0; i < 130; i++) { c.fillStyle = next(rng) < 0.7 ? "#ffd98a" : "#ff9a5a"; c.fillRect(next(rng) * W, 630 + next(rng) * 62, 3, 3); }
}

export function createBackdrop() {
  const layers = [
    { cv: layer(sky), speed: 0.12, h: 1, tall: 1 },
    { cv: layer(mountains), speed: 0.3, h: 1, tall: 0.62 },
    { cv: layer(hills), speed: 0.6, h: 0.9, tall: 0.8 },
  ];
  return {
    /** yaw is the road's heading in radians; horizon is in pixels. */
    draw(c: CanvasRenderingContext2D, w: number, h: number, horizon: number, yaw: number, time: number) {
      const k0 = Math.max(horizon / H, h / 1150) * 1.12;
      for (const l of layers) {
        const k = k0 * l.h, tw = W * k;
        let x = -(((yaw * l.speed * w * 0.9 + tw * 0.5 - w * 0.5) % tw) + tw) % tw;
        for (; x < w; x += tw) c.drawImage(l.cv, x, horizon - H * k * l.tall + 2, tw + 1, H * k * l.tall);
      }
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
