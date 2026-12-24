/** Paints far country point by point: rock lit from the left, snow lying where it can, cloud lit from below. Worked at half size, once for each place. */
type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const GRID = 256, table = new Float32Array(GRID * GRID);
{ let s = 77; for (let i = 0; i < table.length; i++) table[i] = (s = (s * 16807) % 2147483647) / 2147483647; }
/** Smooth noise that meets itself after `round` cells across. */
function noise(x: number, y: number, round: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = ((xi % round) + round) % round, b = (a + 1) % round, c = (yi & 255) * GRID, d = ((yi + 1) & 255) * GRID;
  return (table[a + c] * (1 - u) + table[b + c] * u) * (1 - v) + (table[a + d] * (1 - u) + table[b + d] * u) * v;
}
const S = 2;
function paint(c: CanvasRenderingContext2D, w: number, h: number, dot: (x: number, y: number, out: RGB) => number) {
  const W = w / S, H = Math.ceil(h / S), cv = Object.assign(document.createElement("canvas"), { width: W, height: H }), k = cv.getContext("2d")!, img = k.createImageData(W, H), d = img.data, out: RGB = [0, 0, 0];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = dot(x * S, y * S, out); if (a <= 0) continue; const i = (y * W + x) * 4; d[i] = out[0]; d[i + 1] = out[1]; d[i + 2] = out[2]; d[i + 3] = a * 255; }
  k.putImageData(img, 0, 0);
  c.imageSmoothingQuality = "high"; c.drawImage(cv, 0, 0, w, h);
}

/** A mountain wall under a skyline of points. */
export function crag(c: CanvasRenderingContext2D, w: number, h: number, pts: [number, number][], base: string[], snow: number, tint: [string, string]) {
  const line = new Float32Array(w + 1).fill(h + 9), rock = base.map(rgb), lit = rgb(tint[0]), shade = rgb(tint[1]), foot = rock[rock.length - 1], dark = mix(rock[1] ?? rock[0], [24, 14, 60], 0.42), warm = mix(rock[0], [255, 176, 140], 0.38);
  for (let i = 1, x = Math.ceil(pts[0][0]); x <= Math.min(w, pts[pts.length - 1][0]); x++) { while (i < pts.length - 1 && pts[i][0] < x) i++; const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], t = (x - x0) / (x1 - x0); line[x] = y0 + (y1 - y0) * t + (noise(x / 25, 3, 96) - 0.5) * 26 + (noise(x / 7.5, 9, 320 & 255) - 0.5) * 10; }
  const high = Math.min(...pts.map((p) => p[1]));
  /** Spurs run down from the crest, forking as they go. */
  const peaks = pts.filter((p, i) => i && i < pts.length - 1 && p[1] < pts[i - 1][1] && p[1] < pts[i + 1][1]);
  const near = new Float32Array(w + 1); // which summit each column hangs from
  for (let x = 0; x <= w; x++) near[x] = peaks.reduce((b, p) => (Math.abs(p[0] - x) < Math.abs(b - x) ? p[0] : b), peaks[0]?.[0] ?? x);
  for (let pass = 0; pass < 2; pass++) { const from = near.slice(); let sum = 0; for (let x = -60; x <= w; x++) { sum += from[Math.min(w, x + 60)] - (x > 60 ? from[x - 61] : x > -60 ? from[0] : 0); if (x === -60) sum = from[0] * 121; if (x >= 0) near[x] = sum / 121; } } // no seam halfway between two
  const fold = (x: number, y: number, r: number) => Math.abs(2 * noise(x, y, r) - 1);
  const form = (x: number, y: number, top: number, from: number) => {
    const fan = from + (x - from) / (1 + (y - top) / 420) + (noise(x / 37.5, y / 30, 64) - 0.5) * 22 + (noise(x / 12, y / 10, 200) - 0.5) * 9;
    return -(fold(fan / 60, y / 240, 40) * 60 + fold(fan / 25, y / 90 + 7, 96) * 21 + fold(fan / 10, y / 34 + 3, 240) * 7) - Math.abs(x - from) * 0.1;
  };
  // The whole wall's shape first, then its light from the difference between neighbours.
  const cols = w / S, shape = new Float32Array(cols * Math.ceil(h / S));
  for (let y = 0, i = 0; y < h; y += S) for (let x = 0; x < w; x += S, i++) if (y >= line[x] - 8) shape[i] = form(x, y, line[x], near[x]);
  paint(c, w, h, (x, y, out) => {
    const under = y - line[x];
    if (under < 0) return under > -S ? 0.4 : 0;
    const slope = (y - 8 > line[Math.min(w, x + S)] && y - 8 > line[Math.max(0, x - S)] && x && x < w - S ? shape[(y / S) * cols + x / S + 1] - shape[(y / S) * cols + x / S - 1] : 0) / (2 * S), light = step(-1.5, 1.5, slope + (noise(x / 10, y / 10, 240) - 0.5) * 0.5), low = (y - high) / (h - high);
    let col = mix(dark, warm, Math.round(light * 6) / 6);
    // Snow keeps to the heights and the gentler ground; steep ribs shed it.
    const lies = snow ? step(0.1, -0.06, low - 0.62 * snow + (noise(x / 16, y / 26, 150) - 0.5) * 0.34) * step(3.4, 2, Math.abs(slope)) : 0;
    if (lies > 0) col = mix(col, mix(shade, lit, Math.round(step(0.3, 0.7, light) * 5) / 5), lies);
    col = mix(col, foot, step(0.35, 1, low) * 0.72);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2];
    return 1;
  });
}

/** Banks of evening cloud: shaded above, burning underneath. */
export function clouds(c: CanvasRenderingContext2D, w: number, h: number, tint: [string, string]) {
  const [shade, lit] = tint.map((t) => t.split(",").map(Number) as RGB);
  const thick = (x: number, y: number) => noise(x / 200, y / 44, 12) * 0.52 + noise(x / 80, y / 20, 30) * 0.27 + noise(x / 30, y / 10, 80) * 0.14 + noise(x / 12, y / 5, 200) * 0.07;
  paint(c, w, h, (x, y, out) => {
    if (y < 90 || y > 600) return 0;
    const d = thick(x, y) - 0.53 + Math.min(0, (y - 230) / 1500) - Math.max(0, (y - 440) / 900);
    if (d <= 0) return 0;
    const col = mix(shade, lit, Math.round(step(-0.02, 0.1, thick(x, y) - thick(x, y + 9) + 0.02) * 5) / 5);
    out[0] = col[0]; out[1] = col[1]; out[2] = col[2];
    return Math.min(0.82, d * 7);
  });
}
