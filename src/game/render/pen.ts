/**
 * What the game draws with. It speaks the part of the 2D canvas the scene uses, but gathers everything into
 * one list of quads for the graphics card, so a whole street is a handful of draw calls.
 * Where there is no graphics card, a plain 2D canvas does the same job.
 */
export type Picture = HTMLCanvasElement | HTMLImageElement;
export interface Pen {
  fillStyle: string; strokeStyle: string; lineWidth: number; globalAlpha: number; globalCompositeOperation: string;
  save(): void; restore(): void;
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
  translate(x: number, y: number): void; rotate(a: number): void; scale(x: number, y: number): void;
  beginPath(): void; moveTo(x: number, y: number): void; lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  /** Whole circles and ellipses are filled; part arcs may be filled only as convex shapes. */
  arc(x: number, y: number, r: number, from: number, to: number, back?: boolean): void;
  ellipse(x: number, y: number, rx: number, ry: number, turn: number, from: number, to: number): void;
  /** One convex or star shape at a time. */
  fill(): void; stroke(): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  drawImage(img: Picture, x: number, y: number, w: number, h: number): void;
  drawImage(img: Picture, sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number): void;
  /** Only on the graphics card: colour laid over every picture drawn, and how much of it. */
  wash?: { color: string; amount: number } | null;
  /** Only on the graphics card: a four-cornered shape in the fill colour. */
  quad?(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void;
  /** Only on the graphics card: a picture stretched over a four-cornered shape, taking the part from v0 to v1 down it and between u0 and u1 across it, under whatever wash is on. The second pair of corners is `far` times the size of the first, and the picture recedes to match. */
  lay?(img: Picture, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, v0: number, v1: number, u1: number, far: number, u0?: number): void;
  /** Only on the graphics card: hand the finished frame over. */
  show?(): void;
  dispose?(): void;
}
export type Painter = "gl" | "2d";

/** Names given by graphics cards that are really the processor pretending: slower than the plain canvas, so they do not count. */
export const pretend = (card: string) => /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card);
let card: boolean | null = null;
/** An older phone: little memory, or a card that takes no picture over 4096 across. It gets the big sheets at half size, and no costly smoothing. */
let small = false;
function hasCard(): boolean {
  if (card !== null) return card;
  // Asked on a canvas of its own: once a canvas has been one kind it can never be the other.
  const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!gl) return (card = false);
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  card = !pretend(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  small = gl.getParameter(gl.MAX_TEXTURE_SIZE) <= 4096 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 3;
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return card;
}

/** The best pen this machine has. Asking for one by name is for tests. */
export function createPen(canvas: HTMLCanvasElement, want?: Painter): { pen: Pen; painter: Painter } {
  if (want === "gl" || (!want && hasCard())) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: !small, depth: false, stencil: false, powerPreference: "high-performance" });
    if (gl) return { pen: new GlPen(gl), painter: "gl" };
  }
  return { pen: canvas.getContext("2d", { alpha: false }) as unknown as Pen, painter: "2d" };
}

/** A colour as the card takes it: 0xAABBGGRR. */
export function pack(css: string): number {
  if (css[0] === "#") {
    const n = parseInt(css.length === 4 ? css[1] + css[1] + css[2] + css[2] + css[3] + css[3] : css.slice(1), 16);
    return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
  }
  const [r, g, b, a = 1] = css.slice(css.indexOf("(") + 1, -1).split(",").map(Number);
  return ((Math.round(Math.max(0, Math.min(1, a)) * 255) << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

const UNITS = 12, QUADS = 16384, WORDS = 7; // x, y, u, v, nearness, colour, extras
/** The tallest picture sheet there is: a card that cannot hold it would paint blanks. */
const STALE = 1200; // frames a picture may go unused before the card forgets it
const VERTEX = `#version 300 es
uniform vec2 size; in vec2 at; in vec3 uv; in vec4 tint; in vec4 more;
out vec3 v; out vec4 t; out vec2 m; flat out int unit;
void main() { v = uv; t = tint; m = more.xy; unit = int(more.z * 255. + .5); gl_Position = vec4(at.x / size.x * 2. - 1., 1. - at.y / size.y * 2., 0., 1.); }`;
const FRAGMENT = `#version 300 es
precision mediump float; precision highp int;
uniform sampler2D pics[${UNITS}]; in highp vec3 v; in vec4 t; in vec2 m; flat in int unit; out vec4 o;
void main() {
  vec4 p; highp vec2 at = v.xy / v.z;
  ${Array.from({ length: UNITS }, (_, i) => `${i ? "else " : ""}${i < UNITS - 1 ? `if (unit == ${i}) ` : ""}p = texture(pics[${i}], at, -.5);`).join("\n  ")}
  o = vec4(mix(p.rgb, t.rgb * p.a, t.a), p.a * (1. - m.y)) * m.x;
}`;

type Held = { tex: WebGLTexture; unit: number; used: number; w: number; h: number };

/** The picture at a size the card can hold. Places in it are given as shares of its width and height, so nothing else need know. */
function fitting(img: Picture, most: number): Picture {
  const long = Math.max(img.width, img.height), k = Math.min(1, most / long, small && long > 2048 ? 0.5 : 1);
  if (k === 1) return img;
  const cv = Object.assign(document.createElement("canvas"), { width: Math.floor(img.width * k), height: Math.floor(img.height * k) }), c = cv.getContext("2d")!;
  c.imageSmoothingQuality = "high"; c.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}

class GlPen implements Pen {
  fillStyle = "#000"; strokeStyle = "#000"; lineWidth = 1; globalAlpha = 1; globalCompositeOperation = "source-over";
  wash: { color: string; amount: number } | null = null;
  private m = [1, 0, 0, 1, 0, 0];
  private stack: number[][] = [];
  // The path so far, already in screen pixels.
  private px = new Float64Array(1024); private py = new Float64Array(1024); private n = 0;
  private starts: number[] = [];
  private round: [number, number, number, number, number, number] | null = null; // centre and two arms of a whole ellipse
  private data = new ArrayBuffer(QUADS * 4 * WORDS * 4);
  private f = new Float32Array(this.data); private u = new Uint32Array(this.data); private quads = 0;
  private held = new Map<Picture, Held>();
  private bound: (Held | null)[] = Array(UNITS).fill(null);
  private colors = new Map<string, number>();
  private frame = 0;
  private dot: HTMLCanvasElement;
  private size: WebGLUniformLocation | null = null;
  private lost = (e: Event) => e.preventDefault(); // so the browser gives it back
  private back = () => this.start();

  constructor(private gl: WebGL2RenderingContext) {
    // One white disc serves for every circle, and its middle for every flat colour.
    this.dot = document.createElement("canvas");
    this.dot.width = this.dot.height = 256;
    const c = this.dot.getContext("2d")!;
    c.fillStyle = "#fff"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
    gl.canvas.addEventListener("webglcontextlost", this.lost);
    gl.canvas.addEventListener("webglcontextrestored", this.back);
    this.start();
  }

  private start() {
    const { gl } = this;
    this.held.clear(); this.bound.fill(null); this.quads = 0; this.latest = this.latestHeld = null;
    const program = gl.createProgram()!;
    for (const [kind, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(program, s); }
    ["at", "uv", "tint", "more"].forEach((name, i) => gl.bindAttribLocation(program, i, name));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? "The painter would not start");
    gl.useProgram(program);
    this.size = gl.getUniformLocation(program, "size");
    gl.uniform1iv(gl.getUniformLocation(program, "pics"), Array.from({ length: UNITS }, (_, i) => i));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const index = new Uint16Array(QUADS * 6);
    for (let q = 0; q < QUADS; q++) index.set([0, 1, 2, 0, 2, 3].map((k) => q * 4 + k), q * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    const bytes = WORDS * 4;
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, bytes, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, bytes, 8);
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, bytes, 20);
    gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, bytes, 24);
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  }

  private flush() {
    if (!this.quads) return;
    const { gl } = this, { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(this.size, width, height);
    gl.bufferData(gl.ARRAY_BUFFER, this.f.subarray(0, this.quads * 4 * WORDS), gl.STREAM_DRAW);
    gl.drawElements(gl.TRIANGLES, this.quads * 6, gl.UNSIGNED_SHORT, 0);
    this.quads = 0;
  }
  show() {
    this.flush();
    if (++this.frame % 300) return;
    for (const [img, h] of this.held) if (this.frame - h.used > STALE) { this.gl.deleteTexture(h.tex); if (h.unit >= 0) this.bound[h.unit] = null; this.held.delete(img); if (img === this.latest) this.latest = this.latestHeld = null; }
  }
  dispose() {
    const { gl } = this;
    gl.canvas.removeEventListener("webglcontextlost", this.lost);
    gl.canvas.removeEventListener("webglcontextrestored", this.back);
    for (const h of this.held.values()) gl.deleteTexture(h.tex);
    this.held.clear(); this.bound.fill(null);
  }

  /** Have a picture ready to draw from, and say which unit it is in. */
  private use(img: Picture): Held {
    if (img === this.latest && this.latestHeld!.unit >= 0) { this.latestHeld!.used = this.frame; return this.latestHeld!; }
    const h = this.ready(img);
    this.latest = img; this.latestHeld = h;
    return h;
  }
  /** The picture asked for last, which is usually the one asked for next. */
  private latest: Picture | null = null; private latestHeld: Held | null = null;
  private ready(img: Picture): Held {
    let h = this.held.get(img);
    if (h && h.unit >= 0) { h.used = this.frame; return h; }
    const { gl } = this;
    let unit = this.bound.indexOf(null);
    if (unit < 0) { // all taken: draw what is waiting, then reuse the one idle longest
      this.flush();
      unit = 0;
      for (let i = 1; i < UNITS; i++) if (this.bound[i]!.used < this.bound[unit]!.used) unit = i;
      // Everything was used this frame: take turns, so that no two pictures keep evicting each other.
      if (this.bound[unit]!.used === this.frame) unit = this.turn = 1 + (this.turn % (UNITS - 1));
      this.bound[unit]!.unit = -1;
    }
    gl.activeTexture(gl.TEXTURE0 + unit);
    if (h) gl.bindTexture(gl.TEXTURE_2D, h.tex);
    else {
      h = { tex: gl.createTexture()!, unit, used: 0, w: img.width, h: img.height };
      this.held.set(img, h);
      gl.bindTexture(gl.TEXTURE_2D, h.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fitting(img, gl.getParameter(gl.MAX_TEXTURE_SIZE)));
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const fine = gl.getExtension("EXT_texture_filter_anisotropic"); // keeps the road sharp where it is seen nearly edge on
      if (fine && !small) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LOD, 4); // further down, neighbours on a sheet run together
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    h.unit = unit; h.used = this.frame;
    this.bound[unit] = h;
    return h;
  }
  private turn = 0;

  private lastCss = ""; private lastColor = 0;
  private color(css: string): number {
    if (css === this.lastCss) return this.lastColor;
    this.lastCss = css;
    return (this.lastColor = this.lookUp(css));
  }
  private lookUp(css: string): number {
    let n = this.colors.get(css);
    if (n === undefined) {
      if (this.colors.size > 8000) this.colors.clear();
      this.colors.set(css, (n = pack(css)));
    }
    return n;
  }
  /** Everything ends up here: four corners in screen pixels, where they fall on a picture, a colour, and its strength. */
  private put(h: Held, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, u0: number, v0: number, u1: number, v1: number, tint: number, alpha: number, far = 1) {
    if (alpha <= 0.002) return;
    if (this.quads === QUADS) this.flush();
    const { f, u } = this, more = (Math.min(255, Math.round(alpha * 255)) | (this.globalCompositeOperation === "lighter" ? 0xff00 : 0) | (h.unit << 16)) >>> 0;
    let i = this.quads++ * 4 * WORDS;
    f[i] = x0; f[i + 1] = y0; f[i + 2] = u0; f[i + 3] = v0; f[i + 4] = 1; u[i + 5] = tint; u[i + 6] = more; i += WORDS;
    f[i] = x1; f[i + 1] = y1; f[i + 2] = u1; f[i + 3] = v0; f[i + 4] = 1; u[i + 5] = tint; u[i + 6] = more; i += WORDS;
    f[i] = x2; f[i + 1] = y2; f[i + 2] = u1 * far; f[i + 3] = v1 * far; f[i + 4] = far; u[i + 5] = tint; u[i + 6] = more; i += WORDS;
    f[i] = x3; f[i + 1] = y3; f[i + 2] = u0 * far; f[i + 3] = v1 * far; f[i + 4] = far; u[i + 5] = tint; u[i + 6] = more;
  }
  private flat(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, css: string, thin = 1) {
    const c = this.color(css);
    this.put(this.use(this.dot), x0, y0, x1, y1, x2, y2, x3, y3, 0.5, 0.5, 0.5, 0.5, (c | 0xff000000) >>> 0, ((c >>> 24) / 255) * this.globalAlpha * thin);
  }

  save() { const m = this.m; this.stack.push([m[0], m[1], m[2], m[3], m[4], m[5], this.globalAlpha]); }
  restore() { const s = this.stack.pop(); if (s) { this.globalAlpha = s[6]; this.m = s; } }
  setTransform(a: number, b: number, c: number, d: number, e: number, f: number) { this.m = [a, b, c, d, e, f]; this.stack.length = 0; }
  translate(x: number, y: number) { const m = this.m; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; }
  rotate(t: number) { const m = this.m, [a, b, c, d] = m, s = Math.sin(t), k = Math.cos(t); m[0] = a * k + c * s; m[1] = b * k + d * s; m[2] = c * k - a * s; m[3] = d * k - b * s; }
  scale(x: number, y: number) { const m = this.m; m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y; }

  private point(x: number, y: number) {
    if (this.n === this.px.length) return;
    const m = this.m;
    this.px[this.n] = m[0] * x + m[2] * y + m[4];
    this.py[this.n++] = m[1] * x + m[3] * y + m[5];
  }
  beginPath() { this.n = 0; this.starts.length = 0; this.round = null; }
  moveTo(x: number, y: number) { this.starts.push(this.n); this.point(x, y); }
  lineTo(x: number, y: number) { if (!this.starts.length) this.starts.push(0); this.point(x, y); }
  quadraticCurveTo(cx: number, cy: number, x: number, y: number) {
    const m = this.m, i = this.n - 1, x0 = this.px[i], y0 = this.py[i];
    const x1 = m[0] * cx + m[2] * cy + m[4], y1 = m[1] * cx + m[3] * cy + m[5], x2 = m[0] * x + m[2] * y + m[4], y2 = m[1] * x + m[3] * y + m[5];
    for (let k = 1; k <= 8 && this.n < this.px.length; k++) { const t = k / 8, s = 1 - t; this.px[this.n] = s * s * x0 + 2 * s * t * x1 + t * t * x2; this.py[this.n++] = s * s * y0 + 2 * s * t * y1 + t * t * y2; }
  }
  arc(x: number, y: number, r: number, from: number, to: number, back = false) {
    if (Math.abs(to - from) >= Math.PI * 2) return this.ellipse(x, y, r, r, 0, 0, 7);
    let turn = to - from;
    if (back && turn > 0) turn -= Math.PI * 2; else if (!back && turn < 0) turn += Math.PI * 2;
    const steps = Math.ceil(Math.abs(turn) / 0.25);
    for (let i = 0; i <= steps; i++) { const a = from + (turn * i) / steps; this.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  }
  ellipse(x: number, y: number, rx: number, ry: number, turn: number, _from: number, _to: number) {
    const m = this.m, k = 128 / 126, c = Math.cos(turn) * k, s = Math.sin(turn) * k; // the disc stops just short of its picture's edge
    this.round = [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5], (m[0] * c + m[2] * s) * rx, (m[1] * c + m[3] * s) * rx, (m[2] * c - m[0] * s) * ry, (m[3] * c - m[1] * s) * ry];
  }
  fill() {
    if (this.round) {
      const [x, y, ax, ay, bx, by] = this.round, c = this.color(this.fillStyle);
      this.put(this.use(this.dot), x - ax - bx, y - ay - by, x + ax - bx, y + ay - by, x + ax + bx, y + ay + by, x - ax + bx, y - ay + by, 0, 0, 1, 1, (c | 0xff000000) >>> 0, ((c >>> 24) / 255) * this.globalAlpha);
      return;
    }
    const { px, py, n } = this;
    if (n < 3) return;
    if (n <= 4) { const l = n - 1; this.flat(px[0], py[0], px[1], py[1], px[2], py[2], px[l], py[l], this.fillStyle); return; }
    let x = 0, y = 0;
    for (let i = 0; i < n; i++) { x += px[i] / n; y += py[i] / n; }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.flat(x, y, px[i], py[i], px[j], py[j], x, y, this.fillStyle); }
  }
  stroke() {
    const { px, py, m } = this, wide = this.lineWidth * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])), half = Math.max(1, wide) / 2, thin = Math.min(1, wide);
    for (let s = 0; s < this.starts.length; s++) for (let i = this.starts[s] + 1, end = this.starts[s + 1] ?? this.n; i < end; i++) {
      const dx = px[i] - px[i - 1], dy = py[i] - py[i - 1], len = Math.hypot(dx, dy);
      if (!len) continue;
      const ox = (-dy / len) * half, oy = (dx / len) * half;
      this.flat(px[i - 1] + ox, py[i - 1] + oy, px[i] + ox, py[i] + oy, px[i] - ox, py[i] - oy, px[i - 1] - ox, py[i - 1] - oy, this.strokeStyle, thin);
    }
  }
  quad(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) {
    const m = this.m, a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5];
    this.flat(a * x0 + c * y0 + e, b * x0 + d * y0 + f, a * x1 + c * y1 + e, b * x1 + d * y1 + f, a * x2 + c * y2 + e, b * x2 + d * y2 + f, a * x3 + c * y3 + e, b * x3 + d * y3 + f, this.fillStyle);
  }
  lay(img: Picture, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, v0: number, v1: number, u1: number, far: number, u0 = 0) {
    const m = this.m, a = m[0], b = m[1], c = m[2], d = m[3], e = m[4], f = m[5];
    this.put(this.use(img), a * x0 + c * y0 + e, b * x0 + d * y0 + f, a * x1 + c * y1 + e, b * x1 + d * y1 + f, a * x2 + c * y2 + e, b * x2 + d * y2 + f, a * x3 + c * y3 + e, b * x3 + d * y3 + f, u0, v0, u1, v1, this.washed(), this.globalAlpha, far);
  }
  private washed() { return this.wash ? ((this.color(this.wash.color) & 0xffffff) | (Math.round(this.wash.amount * 255) << 24)) >>> 0 : 0; }
  fillRect(x: number, y: number, w: number, h: number) { this.quad(x, y, x + w, y, x + w, y + h, x, y + h); }
  drawImage(img: Picture, ...at: number[]) {
    const h = this.use(img), whole = at.length === 4, i = whole ? 0 : 4;
    const x = at[i], y = at[i + 1], r = x + at[i + 2], l = y + at[i + 3], [a, b, c, d, e, f] = this.m;
    const u0 = whole ? 0 : at[0] / h.w, v0 = whole ? 0 : at[1] / h.h, u1 = whole ? 1 : u0 + at[2] / h.w, v1 = whole ? 1 : v0 + at[3] / h.h;
    const tint = this.washed();
    this.put(h, a * x + c * y + e, b * x + d * y + f, a * r + c * y + e, b * r + d * y + f, a * r + c * l + e, b * r + d * l + f, a * x + c * l + e, b * x + d * l + f, u0, v0, u1, v1, tint, this.globalAlpha);
  }
}
