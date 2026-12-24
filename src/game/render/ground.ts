/** Worn ground, painted once and laid over the flat colours of the road: grain, cracks, patches and oil on tar; tufts and stones on the land. */
import { next } from "../sim/rng";

/** Strips of road one picture covers before it repeats. */
export const TILE = 6;
export type Ground = "tar" | "dirt" | "grass" | "crazed" | "ridged" | "brick";
const made = new Map<Ground, HTMLCanvasElement>();

function tar(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 23 }, r = () => next(s);
  /** Draw something again above and below, so that the picture meets itself. */
  const round = (y: number, draw: (y: number) => void) => { for (const d of [-h, 0, h]) draw(y + d); };
  // Where wheels run the tar is polished pale; between them it is dark with oil.
  for (const [at, wide, shade] of [[0.14, 0.05, "225,215,235"], [0.36, 0.05, "225,215,235"], [0.64, 0.05, "225,215,235"], [0.86, 0.05, "225,215,235"], [0.25, 0.04, "16,8,24"], [0.75, 0.04, "16,8,24"]] as [number, number, string][]) {
    const g = c.createLinearGradient((at - wide) * w, 0, (at + wide) * w, 0);
    g.addColorStop(0, `rgba(${shade},0)`); g.addColorStop(0.5, `rgba(${shade},${shade[0] === "1" ? 0.24 : 0.085})`); g.addColorStop(1, `rgba(${shade},0)`);
    c.fillStyle = g; c.fillRect((at - wide) * w, 0, wide * 2 * w, h);
  }
  // Mended squares, each rolled in a slightly different tar.
  for (let i = 0; i < 9; i++) { const pw = (0.06 + r() * 0.16) * w, ph = (0.03 + r() * 0.09) * h, x = r() * (w - pw), y = r() * h, dark = r() < 0.7; round(y, (q) => { c.fillStyle = dark ? "rgba(18,10,28,.3)" : "rgba(210,200,215,.12)"; c.fillRect(x, q, pw, ph); c.strokeStyle = "rgba(12,6,20,.42)"; c.lineWidth = 3; c.strokeRect(x, q, pw, ph); }); }
  // Cracks, some filled with a ribbon of fresh bitumen.
  for (let i = 0; i < 26; i++) {
    const pts: [number, number][] = [[r() * w, r() * h]], turn = r() < 0.45 ? 0 : Math.PI / 2; let a = turn + (r() - 0.5) * 0.7;
    for (let k = 0; k < 14; k++) { a = turn + (a - turn) * 0.8 + (r() - 0.5) * 0.9; const [x, y] = pts[pts.length - 1]; pts.push([x + Math.cos(a) * 20, y + Math.sin(a) * 26]); }
    const filled = r() < 0.35;
    for (const d of [-h, 0, h]) { c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y + d) : c.moveTo(x, y + d))); c.strokeStyle = filled ? "rgba(10,5,18,.6)" : "rgba(10,5,18,.42)"; c.lineWidth = filled ? 7 : 2.2; c.lineJoin = "round"; c.stroke(); }
  }
  for (let i = 0; i < 16; i++) { const x = (r() < 0.5 ? 0.25 : 0.75) * w + (r() - 0.5) * 60, y = r() * h, k = 8 + r() * 24; round(y, (q) => { const g = c.createRadialGradient(x, q, 0, x, q, k); g.addColorStop(0, "rgba(8,4,16,.4)"); g.addColorStop(1, "rgba(8,4,16,0)"); c.fillStyle = g; c.fillRect(x - k, q - k, k * 2, k * 2); }); }
  // Chippings, and sand blown in from the sides.
  for (let i = 0; i < 45000; i++) { const v = r(); c.fillStyle = v < 0.55 ? `rgba(12,6,20,${0.06 + r() * 0.17})` : `rgba(235,225,240,${0.03 + r() * 0.12})`; const k = 0.8 + r() * 1.1; c.fillRect(r() * w, r() * h, k, k * 1.3); }
  for (let i = 0; i < 9000; i++) { const e = r() ** 2.6 * 0.12, x = r() < 0.5 ? e : 1 - e; c.fillStyle = `rgba(178,132,92,${0.15 + r() * 0.35})`; c.fillRect(x * w, r() * h, 2 + r() * 4, 2 + r() * 5); }
}
function dirt(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 67 }, r = () => next(s);
  for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, k = 40 + r() * 90, dark = r() < 0.6; for (const d of [-h, 0, h]) { const g = c.createRadialGradient(x, y + d, 0, x, y + d, k); g.addColorStop(0, dark ? "rgba(70,34,20,.2)" : "rgba(255,226,180,.17)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x - k, y + d - k, k * 2, k * 2); } }
  for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h, l = 90 + r() * 320, k = (r() - 0.5) * 40; c.strokeStyle = r() < 0.6 ? "rgba(60,30,20,.2)" : "rgba(255,230,190,.17)"; c.lineWidth = 3 + r() * 7; for (const d of [-h, 0, h]) { c.beginPath(); c.moveTo(x, y + d); c.quadraticCurveTo(x + k, y + d + l / 2, x + k * 0.4, y + d + l); c.stroke(); } }
  for (let i = 0; i < 16000; i++) { c.fillStyle = r() < 0.55 ? `rgba(58,30,22,${0.08 + r() * 0.22})` : `rgba(255,236,206,${0.06 + r() * 0.2})`; const k = 1 + r() * 2.2; c.fillRect(r() * w, r() * h, k, k * 1.4); }
}
function grass(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 41 }, r = () => next(s);
  for (let i = 0; i < 70; i++) { const x = r() * w, y = r() * h, k = 30 + r() * 80, dark = r() < 0.6; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, k); g.addColorStop(0, dark ? "rgba(18,30,24,.26)" : "rgba(214,196,96,.17)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(x + dx - k, y + dy - k, k * 2, k * 2); } }
  for (let i = 0; i < 9000; i++) { // blades, in tufts
    const x = r() * w, y = r() * h, l = 5 + r() * 13, v = r();
    c.strokeStyle = v < 0.55 ? `rgba(14,30,22,${0.2 + r() * 0.35})` : v < 0.93 ? `rgba(206,214,110,${0.12 + r() * 0.26})` : "rgba(255,190,120,.4)"; c.lineWidth = 1.5 + r() * 1.6;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 8, y - l); c.stroke();
  }
  for (let i = 0; i < 130; i++) { const x = r() * w, y = r() * h, k = 2 + r() * 5; c.fillStyle = "rgba(30,20,36,.4)"; c.beginPath(); c.ellipse(x, y + k * 0.5, k * 1.3, k, 0, 0, 7); c.fill(); c.fillStyle = "rgba(196,178,170,.75)"; c.beginPath(); c.ellipse(x, y, k * 1.2, k * 0.8, 0, 0, 7); c.fill(); }
}
/** Tar tired to death: a web of cracks like crocodile skin, thick in some places and gone in others. */
function crazed(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 5 }, r = () => next(s), G = 21, nx = Math.ceil(w / G), ny = Math.floor(h / G), gy = h / ny, pts = Array.from({ length: nx * ny }, () => [r(), r(), r()]);
  const blobs = Array.from({ length: 26 }, () => [r() * w, r() * h, 70 + r() * 150]), img = c.createImageData(w, h), d = img.data;
  // How bad it is here, worked out coarsely; most of the picture can then be skipped.
  const Q = 16, qw = w / Q, worn = new Float32Array(qw * (h / Q));
  for (let i = 0; i < worn.length; i++) { const x = (i % qw) * Q, y = Math.floor(i / qw) * Q; let m = 0; for (const [bx, by, k] of blobs) { const dy = Math.min(Math.abs(y - by), h - Math.abs(y - by)); m = Math.max(m, 1 - Math.hypot(x - bx, dy) / k); } worn[i] = Math.min(1, m * 2.2); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const m = worn[Math.floor(y / Q) * qw + Math.floor(x / Q)];
    if (m <= 0) continue;
    const cx = Math.floor(x / G), cy = Math.floor(y / gy); let a = 9, b = 9, who = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const gx = cx + i, q = pts[((cy + j + ny) % ny) * nx + ((gx + nx) % nx)], u = gx + q[0] - x / G, v = cy + j + q[1] - y / gy, e = Math.sqrt(u * u + v * v); if (e < a) { b = a; a = e; who = q[2]; } else if (e < b) b = e; }
    const crack = Math.max(0, 1 - (b - a) / (0.05 + 0.08 * m)), i = (y * w + x) * 4, tone = (who - 0.6) * 0.22 * m;
    if (crack > 0.05) { d[i] = 12; d[i + 1] = 7; d[i + 2] = 18; d[i + 3] = 175 * Math.min(1, crack * 1.5) * m; }
    else { d[i] = d[i + 1] = d[i + 2] = tone > 0 ? 220 : 8; d[i + 3] = Math.abs(tone) * 255; }
  }
  c.putImageData(img, 0, 0);
}
/** Loose road shaken into ridges by everything that has bounced over it. */
function ridged(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 77 }, r = () => next(s), rows = 44;
  for (let i = 0; i < rows; i++) for (let k = 0; k < 7; k++) {
    if (r() < 0.25) continue;
    const y = ((i + (r() - 0.5) * 0.4) / rows) * h, x = ((k + r()) / 7) * w, wide = w * (0.05 + r() * 0.08), tall = 8 + r() * 7;
    for (const [dy, color, a] of [[0, "52,26,16", 0.27], [tall * 1.3, "255,232,196", 0.26]] as const) for (const off of [-h, 0, h]) {
      c.save(); c.translate(x, y + dy + off); c.scale(wide, tall); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
    }
  }
}
/** Old bricks laid in herringbone between two straight courses, hollowed and blackened by feet. Only shading: the colour is the road's own. */
function brick(c: CanvasRenderingContext2D, w: number, h: number) {
  const s = { rng: 31 }, r = () => next(s), W = 30, H = 104, across = w / W, tone = Array.from({ length: 997 }, r); // a square of the pattern is half a brick's length: W by H of them
  const img = c.createImageData(w, h), d = img.data, edge = 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / across, v = (y / h) * H, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    let gu: number, gv: number, who: number; // metres are not wanted, only how near the joint is, in half bricks
    if (i < edge || i >= W - edge) { const jj = j >> 1; gu = Math.min(fu, 1 - fu); gv = Math.min(v - jj * 2, jj * 2 + 2 - v); who = i * 53 + jj * 7; }
    else {
      const m = (((i - j) % 4) + 4) % 4;
      if (m < 2) { const a = i - m; gu = Math.min(u - a, a + 2 - u); gv = Math.min(fv, 1 - fv); who = a * 53 + j * 7; }
      else { const a = m === 3 ? j : j - 1, b = ((a % H) + H) % H; gu = Math.min(fu, 1 - fu); gv = Math.min(v - a, a + 2 - v); who = i * 53 + b * 7 + 3; }
    }
    const joint = Math.min(gu, gv * 1.1), k = (y * w + x) * 4, t = tone[who % 997], grain = Math.random() * 0.1;
    if (joint < 0.09) { d[k] = 26; d[k + 1] = 12; d[k + 2] = 18; d[k + 3] = 165; }
    else if (joint < 0.17) { d[k] = 255; d[k + 1] = 205; d[k + 2] = 170; d[k + 3] = 40; } // the worn edge catches the light
    else if (t < 0.55) { d[k] = 34; d[k + 1] = 12; d[k + 2] = 20; d[k + 3] = (0.08 + (0.55 - t) * 0.75 + grain) * 255; }
    else { d[k] = 255; d[k + 1] = 160; d[k + 2] = 112; d[k + 3] = ((t - 0.55) * 0.5 + grain * 0.6) * 255; }
  }
  c.putImageData(img, 0, 0);
  for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, k = 40 + r() * 120; for (const q of [-h, 0, h]) { const g = c.createRadialGradient(x, y + q, 0, x, y + q, k); g.addColorStop(0, r() < 0.75 ? "rgba(18,8,18,.3)" : "rgba(120,150,80,.16)"); g.addColorStop(1, "rgba(18,8,18,0)"); c.fillStyle = g; c.fillRect(x - k, y + q - k, k * 2, k * 2); } }
}
export function groundOf(kind: Ground): HTMLCanvasElement {
  let cv = made.get(kind);
  if (!cv) { cv = Object.assign(document.createElement("canvas"), { width: 1024, height: 2048 }); ({ tar, dirt, grass, crazed, ridged, brick })[kind](cv.getContext("2d")!, 1024, 2048); made.set(kind, cv); }
  return cv;
}
