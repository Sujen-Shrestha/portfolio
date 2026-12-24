/**
 * The sculpting studio: shapes described as distances, blended like clay, lit by a dusk sun and drawn once, offline.
 * Every sprite keeps the camera of the old kit: from behind, slightly raised, orthographic, so sizes stay exact.
 */
export const TILT = 0.2;

/** Shapes, noise and joins shared by every sculpture. */
const COMMON = /* glsl */ `#version 300 es
precision highp float;
uniform vec4 view; // left, bottom, metres per pixel, unused
uniform int want; // 0 the picture, 1 what is where, for the ink
out vec4 o;
#define V vec2
float sat(float x) { return clamp(x, 0., 1.); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return noise(p) * .5 + noise(p * 2.1 + 3.) * .27 + noise(p * 4.3 + 7.) * .15 + noise(p * 8.7) * .08; }
float ball(vec3 p, vec3 c, float r) { return length(p - c) - r; }
float egg(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.) / max(k1, 1e-4); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float cap(vec3 p, vec3 a, vec3 b, float r) { vec3 pa = p - a, ba = b - a; return length(pa - ba * sat(dot(pa, ba) / dot(ba, ba))) - r; }
/** A limb, thicker at one end. */
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 pa = p - a, ba = b - a; float h = sat(dot(pa, ba) / dot(ba, ba)); return length(pa - ba * h) - mix(ra, rb, h); }
/** A hoop round the x axis. */
float hoop(vec3 p, float r, float t) { return length(vec2(length(p.yz) - r, p.x)) - t; }
float tubeZ(vec3 p, float r, float h) { vec2 d = vec2(length(p.xy) - r, abs(p.z) - h); return min(max(d.x, d.y), 0.) + length(max(d, 0.)); }
float tubeX(vec3 p, float r, float h) { return tubeZ(p.zyx, r, h); }
float tubeY(vec3 p, float r, float h) { return tubeZ(p.xzy, r, h); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
V pick(V a, V b) { return a.x < b.x ? a : b; }
vec3 hex(int h) { return pow(vec3(float((h >> 16) & 255), float((h >> 8) & 255), float(h & 255)) / 255., vec3(2.2)); }
float line(float x, float w) { return 1. - smoothstep(w * .6, w, abs(x)); }
/** How a surface takes the light. */
struct Skin { vec3 c; float gloss; float metal; float glow; float bump; };
`;

/** The light: a low warm sun over the left shoulder, violet sky, a hot rim from the right. */
const LIGHT = /* glsl */ `
vec3 normalAt(vec3 p) { vec3 n = vec3(0.); for (int i = 0; i < 4; i++) { vec3 e = .5773 * (2. * vec3((((i + 3) >> 1) & 1), ((i >> 1) & 1), (i & 1)) - 1.); n += e * map(p + e * .002).x; } return normalize(n); } // one call in a loop: written out four times, big sculptures take minutes to compile
float shade(vec3 p, vec3 l) { float t = .03, k = 1.; for (int i = 0; i < 40; i++) { float d = map(p + l * t).x; k = min(k, 14. * d / t); t += clamp(d, .012, .15); if (k < .01 || t > 2.5) break; } return sat(k); }
float cavity(vec3 p, vec3 n) { float a = 0., w = 1.; for (int i = 1; i <= 5; i++) { float h = .022 * float(i * i) * .55; a += (h - map(p + n * h).x) * w; w *= .62; } return sat(1. - 3.2 * a); }
vec3 skyAt(vec3 r) { float y = r.y; vec3 c = mix(hex(0xff9a5a), hex(0x5a3f96), smoothstep(-.05, .6, y)); c = mix(c, hex(0x2a2238), smoothstep(.05, -.25, y)); return c + hex(0xffd9a0) * 5. * pow(sat(dot(r, normalize(vec3(-3., 4., 3.6)))), 90.); }
void main() {
  float ct = cos(${TILT}), st = sin(${TILT});
  vec2 s = view.xy + gl_FragCoord.xy * view.z;
  vec3 up = vec3(0., ct, -st), back = vec3(0., st, ct), ro = vec3(s.x, 0., 0.) + up * s.y + back * 6., rd = -back;
  float t = 0.; V h; bool hit = false;
  for (int i = 0; i < 220; i++) { h = map(ro + rd * t); if (h.x < .0007) { hit = true; break; } t += h.x * .8; if (t > 14.) break; }
  if (!hit) { o = vec4(0.); return; }
  if (want == 1) { o = vec4(floor(h.y) / 255., fract(t * .5), 0., 1.); o.g = sat((t - 3.) / 6.); o.b = fract(sat((t - 3.) / 6.) * 255.); return; }
  vec3 p = ro + rd * t, n = normalAt(p);
  Skin k = skinAt(p, n, h.y);
  if (k.bump != 0.) { vec2 e = vec2(.004, 0.); float b0 = relief(p, h.y); vec3 g = vec3(relief(p + e.xyy, h.y) - b0, relief(p + e.yxy, h.y) - b0, relief(p + e.yyx, h.y) - b0) / e.x; n = normalize(n - (g - n * dot(g, n)) * k.bump); }
  vec3 sun = normalize(vec3(-3., 4.6, 3.6)), rim = normalize(vec3(4., 1.6, -1.2));
  float ao = cavity(p, n), sh = shade(p + n * .014, sun), d = sat(dot(n, sun));
  // Painted in planes: light falls off in soft steps, as a brush would lay it.
  float lit = d * sh; lit = mix(lit, (floor(lit * 4. + .5)) / 4., .45);
  vec3 c = k.c * (hex(0xffdcae) * 2. * lit + mix(hex(0x5b4468), hex(0x9488d8), n.y * .5 + .5) * 1.05 * ao + hex(0xffb488) * .28 * sat(dot(n, back)) * ao);
  c += k.c * hex(0xff6a50) * 1.3 * pow(sat(dot(n, rim)), 1.5) * ao;
  vec3 r = reflect(rd, n), hv = normalize(sun - rd);
  float fres = pow(1. - sat(dot(n, -rd)), 4.);
  c += (k.gloss * k.gloss * 1.6 * pow(sat(dot(n, hv)), mix(6., 120., k.gloss)) * sh) * hex(0xffe8c8);
  c = mix(c, skyAt(r) * mix(vec3(1.), k.c * 1.7, .75) * (.35 + .65 * ao), k.metal) + skyAt(r) * fres * k.gloss * .5 * ao;
  c = mix(c, k.c * 1.5, k.glow);
  c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, .86);
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); // film curve
  o = vec4(pow(sat3(c), vec3(1. / 2.2)), 1.);
}`;

/** big: metres to one unit of the studio. Its light and ink suit things a few metres tall, so a temple is lit as a model of itself. */
export type Sculpture = { map: string; key: string; big?: number };
const modelled = (s: Sculpture) => (s.big ? `#define map mapM\n#define relief reliefM\n#define skinAt skinM\n${s.map}\n#undef map\n#undef relief\n#undef skinAt\nconst float BIG = ${s.big.toFixed(3)};\nV map(vec3 p) { V h = mapM(p * BIG); return V(h.x / BIG, h.y); }\nfloat relief(vec3 p, float id) { return reliefM(p * BIG, id) / BIG; }\nSkin skinAt(vec3 p, vec3 n, float id) { return skinM(p * BIG, n, id); }\n` : s.map);
export type Values = Record<string, number | number[] | Float32Array>;
export type Shot = { sculpture: Sculpture; values: Values; art?: TexImageSource; /** Room to draw in, in metres: width, height, and how much of the height lies below the road. */ room: [number, number, number]; ppm: number; ink?: number };
export type Print = { cv: HTMLCanvasElement; w: number; h: number; ax: number; ay: number };

/** Where a point of the model falls, in pixels from the foot of the sprite: across, then up. */
export const fallsAt = (x: number, y: number, z: number, ppm: number) => [x * ppm, (y * Math.cos(TILT) - z * Math.sin(TILT)) * ppm];

const SS = 3;
export function createStudio() {
  const el = document.createElement("canvas"), gl = el.getContext("webgl2", { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false })!;
  const made = new Map<string, WebGLProgram>();
  const programOf = (s: Sculpture) => {
    let p = made.get(s.key);
    if (p) return p;
    p = gl.createProgram()!;
    const sources: [number, string][] = [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){ gl_Position = vec4(vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.), 0., 1.); }"], [gl.FRAGMENT_SHADER, COMMON + "vec3 sat3(vec3 c) { return clamp(c, 0., 1.); }\n" + modelled(s) + LIGHT]];
    for (const [kind, text] of sources) { const sh = gl.createShader(kind)!; gl.shaderSource(sh, text); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(s.key + ": " + gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(s.key + ": " + gl.getProgramInfoLog(p));
    made.set(s.key, p);
    return p;
  };

  return function shoot({ sculpture, values, art, room: [rw, rh, floor], ppm, ink = 1 }: Shot): Print {
    const FW = Math.round(rw * ppm), FH = Math.round(rh * ppm), p = programOf(sculpture);
    gl.useProgram(p);
    for (const [name, v] of Object.entries(values)) {
      const at = gl.getUniformLocation(p, name);
      if (!at) continue;
      if (typeof v === "number") gl.uniform1f(at, v);
      else if (name.startsWith("m")) gl.uniformMatrix4fv(at, false, v);
      else if (v.length === 3 || name === "J") gl.uniform3fv(at, v);
      else gl.uniform4fv(at, v);
    }
    if (art) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(gl.getUniformLocation(p, "art"), 0); }
    const view = (x: number, y: number, size: number, w: number, h: number) => { el.width = bw = w; el.height = bh = h; const big = sculpture.big ?? 1; gl.uniform4f(gl.getUniformLocation(p, "view"), x / big, y / big, size / big, 0); };
    let bw = 0, bh = 0;
    const pass = (want: number) => {
      gl.uniform1i(gl.getUniformLocation(p, "want"), want);
      gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, bw, bh);
      for (let y = 0; y < bh; y += 256) for (let x = 0; x < bw; x += 256) { gl.scissor(x, y, 256, 256); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } // small bites, so the card is never held too long
      const out = new Uint8Array(bw * bh * 4);
      gl.readPixels(0, 0, bw, bh, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return out;
    };
    // A rough look first, to find where the thing is; then only that is drawn in full.
    const R = 8, lw = Math.ceil(FW / R), lh = Math.ceil(FH / R); view(-rw / 2, -floor, R / ppm, lw, lh);
    const rough = pass(1); let x0 = lw, x1 = 0, y0 = lh, y1 = 0;
    for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) if (rough[(y * lw + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const pad = 2, L = Math.max(0, x0 - pad) * R, B = Math.max(0, y0 - pad) * R, W = Math.min(FW, (x1 + 1 + pad) * R) - L, H = Math.min(FH, (y1 + 1 + pad) * R) - B;
    view(-rw / 2 + L / ppm, -floor + B / ppm, 1 / (ppm * SS), W * SS, H * SS);
    const print = finish(pass(0), pass(1), W, H, ppm, floor - B / ppm, ink);
    return { ...print, ax: print.ax + Math.round(FW / 2 - L - W / 2) };
  };
}

/** Shrink, draw the ink where forms part, sharpen, and settle on fewer colours. */
function finish(col: Uint8Array, geo: Uint8Array, W: number, H: number, ppm: number, floor: number, ink: number): Print {
  const bw = W * SS, rgb = new Float32Array(W * H * 3), al = new Float32Array(W * H), id = new Uint8Array(W * H), dep = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, a = 0, near = 9, who = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) {
      const q = (((H - 1 - y) * SS + j) * bw + x * SS + i) * 4;
      if (!col[q + 3]) continue;
      a++; r += col[q]; g += col[q + 1]; b += col[q + 2];
      const d = (geo[q + 1] + geo[q + 2] / 255) / 255 * 6; if (d < near) { near = d; who = geo[q]; }
    }
    const k = y * W + x;
    if (a) { rgb[k * 3] = r / a; rgb[k * 3 + 1] = g / a; rgb[k * 3 + 2] = b / a; }
    al[k] = a / (SS * SS); id[k] = who; dep[k] = near;
  }
  const out = new Uint8ClampedArray(W * H * 4), at = (x: number, y: number) => Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = at(x, y), around = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)], a = al[k];
    const touch = Math.max(...around.map((q) => al[q]));
    if (!a && !touch) continue;
    let c: number[];
    if (a < 0.5) c = [22, 14, 28];
    else {
      c = [0, 1, 2].map((n) => { let blur = 0, w = 0; for (const q of around) if (al[q] > 0.5) { blur += rgb[q * 3 + n]; w++; } const v = rgb[k * 3 + n]; return w ? v + (v - blur / w) * 0.55 : v; });
      // Ink sits on the farther of two forms, so nothing loses its shape.
      let dark = 0;
      for (let i = 0; i < 4; i++) { const q = around[i], o = around[i ^ 1]; if (al[q] < 0.5) dark = Math.max(dark, 0.55); else { const gap = dep[k] - dep[q] - (al[o] > 0.5 ? Math.max(0, dep[o] - dep[k]) : 0); // a slope is not an edge
         if (gap > 0.045 + (al[o] > 0.5 ? Math.max(0, dep[o] - dep[k]) * 0.6 : 0)) dark = Math.max(dark, Math.min(0.72, 0.3 + gap * 2.4)); else if (id[q] !== id[k] && gap >= 0) dark = Math.max(dark, 0.26); } }
      dark *= ink;
      c = c.map((v, n) => v * (1 - dark) + [22, 14, 28][n] * dark);
      const lift = (BAYER[(y & 3) * 4 + (x & 3)] / 16 - 0.47) * 9; // the faintest grain, like a digitised still
      c = c.map((v) => Math.round((v + lift) / 11) * 11);
    }
    out.set([c[0], c[1], c[2], Math.round(Math.max(a, a < 0.5 ? touch * 0.85 * ink : 0) * 255)], k * 4);
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d")!.putImageData(new ImageData(out, W, H), -x0, -y0);
  return { cv, w, h, ax: Math.round(W / 2 - x0), ay: Math.round(H - (floor - 0.04) * ppm - y0) };
}
