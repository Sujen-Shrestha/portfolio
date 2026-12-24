/** What buildings are made of: walls, roofs, windows, flags, trees and people, measured in metres. */
import type { Shot } from "./studio";

const KIT = /* glsl */ `
const float PI = 3.14159;
vec3 gC, gQ; float gI, gG; // colour, place on the eyes, flag and shine of whatever was nearest
V paint(V o, float d, vec3 c) { if (d < o.x) { o = V(d, 97.); gC = c; gG = .15; } return o; }
V enamel(V o, float d, vec3 c) { if (d < o.x) { o = V(d, 97.); gC = c; gG = .75; } return o; }
/** Which of n things spaced d apart is nearest, and how far off its middle we are. */
float nth(float x, float d, float n) { return clamp(round(x / d + (n - 1.) / 2.), 0., n - 1.); }
float rep(float x, float d, float n) { return x - (nth(x, d, n) - (n - 1.) / 2.) * d; }
V win(V o, vec3 p, vec3 c, vec2 gap, vec2 n, vec2 h, float pane) {
  vec3 q = p - c; q.x = rep(q.x, gap.x, n.x); q.y = rep(q.y, gap.y, n.y); if (box(q, vec3(h + .4, .4), 0.) > o.x) return o;
  float f = max(box(q, vec3(h + .11, .09), .02), -box(q, vec3(h, .3), .01));
  f = min(f, min(box(q - vec3(0., h.y + .15, .05), vec3(h.x + .27, .07, .14), .02), box(q + vec3(0., h.y + .14, -.05), vec3(h.x + .2, .06, .13), .02)));
  f = min(f, min(box(q, vec3(.035, h.y, .05), 0.), box(q - vec3(0., h.y * .3, 0.), vec3(h.x, .03, .05), 0.)));
  o = pick(o, V(f, 82.)); return pick(o, V(box(q + vec3(0., 0., .01), vec3(h, .05), 0.), pane));
}
V doorway(V o, vec3 p, vec3 c, vec2 h) { vec3 q = p - c - vec3(0., h.y, 0.); float f = max(box(q, vec3(h + .16, .14), .03), -box(q + vec3(0., .1, 0.), vec3(h.x, h.y + .1, .4), .01)); o = pick(o, V(f, 82.)); return pick(o, V(box(q, vec3(h, .07), 0.), 91.)); }
float rail(vec3 q, float hw, float h, float gap) { float n = floor(hw * 2. / gap) + 1.; return min(box(q - vec3(0., h, 0.), vec3(hw, .05, .05), .02), box(vec3(rep(q.x, gap, n), q.y - h * .5, q.z), vec3(.035, h * .5, .035), .01)); }
/** A pagoda roof: hollowed slopes, corners lifting, a gilt edge. */
V pagoda(V o, vec3 p, vec2 w, float h, float id) {
  vec2 q = abs(p.xz) / w; float m = max(q.x, q.y), c = min(q.x, q.y), lift = .09 * w.x * pow(sat(c * m), 5.), low = min(w.x, w.y);
  float y = h * pow(sat(1. - m), 1.22) + lift; o = pick(o, V(max(abs(p.y - y + .12) - .12, (m - 1.) * low) / sqrt(1. + 1.7 * h * h / (low * low)) * .85, id));
  return pick(o, V(max(abs(m - 1.) * low - .08, abs(p.y - lift + .1) - .17) * .7, 84.));
}
float gajur(vec3 p, float s) { return min(egg(p - vec3(0., .14, 0.) * s, vec3(.46, .2, .46) * s), min(ball(p, vec3(0., .5, 0.) * s, .24 * s), cone(p, vec3(0., .5, 0.) * s, vec3(0., 1.3, 0.) * s, .15 * s, .015))); }
float struts(vec3 p, float gap, float n, vec2 a, vec2 b) { return cap(vec3(rep(p.x, gap, n), p.yz), vec3(0., a), vec3(0., b), .075); }
/** Prayer flags on a sagging line. */
V strung(V o, vec3 p, vec3 a, vec3 b, float n, float sag, float s) { // measured along x, so a steep line keeps its flags
  vec3 ba = b - a; float t = sat((p.x - a.x) / ba.x), lean = .75 / sqrt(1. + dot(ba.yz, ba.yz) / (ba.x * ba.x)); vec3 c = a + ba * t; c.y -= sin(t * PI) * sag; o = pick(o, V((length(p - c) - .035) * lean, 82.));
  float i = clamp(floor(t * n), 0., n - 1.), u = (i + .5) / n; vec3 q = p - a - ba * u; q.y += sin(u * PI) * sag + s * .55; q.z -= .12 * s * sin(q.x * 5. / s + i * 2.); q.y += .1 * s * sin(i * 3.) * q.x / s;
  float d = box(q, vec3(min(s * .42, abs(ba.x) / n * .46), s * .5, .03), .01) * .6; if (d < o.x) { o = V(d, 90.); gI = i; } return o;
}
/** Eyes, crown and thirteen steps to heaven, from the top of a dome. */
V crown(V o, vec3 p, float w, bool turned) {
  float d = box(p - vec3(0., w * .3, 0.), vec3(.5, .42, .5) * w, .04); if (d < o.x) { o = V(d, 100.); gQ = (p - vec3(0., w * .3, 0.)) / w; }
  o = pick(o, V(box(p - vec3(0., w * .76, 0.), vec3(.62, .06, .62) * w, .03), 92.));
  float h = w * .13, i = clamp(floor((p.y - w * .82) / h), 0., 12.), s = w * (.5 - i * .031); vec3 q = p - vec3(0., w * .82 + (i + .5) * h, 0.);
  o = pick(o, V((turned ? tubeY(q, s, h * .3) - h * .1 : box(q, vec3(s, h * .42, s), h * .12)) * .7, 84.));
  q = p - vec3(0., w * 2.52, 0.); o = pick(o, V(min(tubeY(q - vec3(0., w * .12, 0.), w * (.4 - .5 * sat(q.y / w)), w * .06) * .8, gajur(q - vec3(0., w * .16, 0.), w * .42)), 84.));
  return o;
}
V thatch(V o, vec3 p, float hw, float hd, float h) { // ridge along x, straw hanging over the eaves
  float s = dot(vec2(abs(p.z), p.y - h), normalize(vec2(h, hd))), sag = .05 * sin(p.x * 1.7) + .06 * noise(vec3(p.x * 5., 1., 1.)); o = pick(o, V(max(max(abs(s + .16) - .17, abs(p.x) - hw - .05 * noise(p * 6.)), -p.y - .12 - sag * 2.) * .8, 95.));
  return pick(o, V(box(p - vec3(0., h + .02, 0.), vec3(hw + .04, .12, .2), .1) - .03 * sin(p.x * 9.), 95.));
}
float gableRoof(vec3 p, float hw, float hd, float h) { float s = dot(vec2(abs(p.z), p.y - h), normalize(vec2(h, hd))); return max(max(abs(s + .07) - .08, abs(p.x) - hw), -p.y - .05); }
/** A Tibetan wall, leaning in as it rises, firewood stacked along the top. c is its foot, h half width, height, half depth. */
V mud(V o, vec3 p, vec3 c, vec3 h, float id) { vec3 q = p - c; float in1 = 1. - .07 * sat(q.y / h.y); vec3 u = vec3(q.x / in1, q.y - h.y * .5, q.z / in1); o = pick(o, V(box(u, vec3(h.x, h.y * .5, h.z), .08) * .93 - .02 * noise(p * 2.), id)); return pick(o, V(box(q - vec3(0., h.y + .12, 0.), vec3(h.x * .95 + .1, .17, h.z * .95 + .1), .05), 101.)); }
float stairs(vec3 p, float hw, float z, float top, float rise, float run) { float h = min((floor((z - p.z) / run) + 1.) * rise, top); return max(max(abs(p.x) - hw, max(p.y - h, -p.y)), max(p.z - z, z - p.z - top / rise * run - 1.)) * .55; }
float tuft(vec3 p, vec3 c, vec3 r) { float d = egg(p - c, r); return d < .9 ? (d - (noise(p * 1.7) - .4) * .55 - (noise(p * 4.5) - .5) * .3 - (noise(p * 10.) - .5) * .13) * .55 : d * .8; }
V bushy(V o, vec3 p, vec3 c, vec3 r) { return pick(o, V(tuft(p, c, r), 87.)); }
/** A round tree h tall. */
V grown(V o, vec3 p, vec3 c, float h) { vec3 q = p - c; if (length(q - vec3(0., h * .55, 0.)) - h * .75 > o.x) return o; o = pick(o, V(cone(q, vec3(0.), vec3(h * .03, h * .6, 0.), h * .055, h * .03), 82.)); float d = min(tuft(q, vec3(0., h * .75, 0.), vec3(.3, .25, .28) * h), min(tuft(q, vec3(-.2, .56, .05) * h, vec3(.22, .18, .2) * h), tuft(q, vec3(.21, .58, 0.) * h, vec3(.21, .19, .2) * h))); return pick(o, V(d, 87.)); }
/** A rock with broken faces. */
float crag(vec3 p, vec3 c, vec3 r, float k) { vec3 q = (p - c) / r; float d = length(q) - 1.; for (int i = 0; i < 14; i++) { vec3 a = normalize(vec3(hash(vec3(k, float(i), 1.)), hash(vec3(k, float(i), 2.)), hash(vec3(k, float(i), 3.))) * 2. - 1.); d = smax(d, dot(q, a) - .5 - .26 * hash(vec3(k, float(i), 5.)), .015); } return (d * min(r.x, min(r.y, r.z)) - .1 * min(1., min(r.x, r.y)) * (noise(p * 2.6) + .5 * noise(p * 7.))) * .75; }
V person(V o, vec3 p, vec3 c, vec3 top, vec3 low) { vec3 q = p - c, m = vec3(abs(q.x), q.yz); if (length(q - vec3(0., .85, 0.)) - 1.1 > o.x) return o; o = paint(o, cone(m, vec3(.09, .08, 0.), vec3(.08, .8, 0.), .07, .1), low); o = paint(o, min(egg(q - vec3(0., 1.08, 0.), vec3(.22, .33, .15)), cap(m, vec3(.22, 1.28, 0.), vec3(.29, .82, .08), .06)), top); o = paint(o, egg(q - vec3(0., 1.56, .01), vec3(.105, .14, .12)), hex(0xb87a50)); return paint(o, egg(q - vec3(0., 1.62, -.03), vec3(.125, .12, .13)), hex(0x1c1418)); }
V board(V o, vec3 p, vec2 h) { o = pick(o, V(max(box(p, vec3(h + .09, .07), .02), -box(p - vec3(0., 0., .1), vec3(h, .08), 0.)), 84.)); return pick(o, V(box(p, vec3(h, .045), 0.), 93.)); }

/** A Himalayan shrine s times three metres tall: red plinth, white pot, ringed spire. */
V chorten(V o, vec3 p, float s) {
  vec3 q = p / s; if (box(q - vec3(0., 1.9, 0.), vec3(1.1, 2.1, 1.1), 0.) * s > o.x) return o;
  o = pick(o, V(s * min(box(q - vec3(0., .5, 0.), vec3(.95, .5, .85), .03), box(q - vec3(0., 1.03, 0.), vec3(1.03, .07, .93), .03)), 92.)); o = pick(o, V(s * min(box(q - vec3(0., 1.2, 0.), vec3(.72, .12, .66), .03), box(q - vec3(0., 1.4, 0.), vec3(.58, .1, .54), .03)), 80.));
  o = pick(o, V(s * cone(q, vec3(0., 1.72, 0.), vec3(0., 2.05, 0.), .5, .56), 80.)); o = paint(o, s * box(q - vec3(0., 1.95, .5), vec3(.16, .22, .08), .03), hex(0x4a2018)); o = pick(o, V(s * box(q - vec3(0., 2.66, 0.), vec3(.24, .1, .24), .02), 80.));
  float i = clamp(floor((q.y - 2.76) / .11), 0., 7.); o = paint(o, s * (tubeY(q - vec3(0., 2.81 + i * .11, 0.), .2 - i * .018, .03) - .02) * .7, hex(0xb8502c)); return pick(o, V(s * gajur(q - vec3(0., 3.62, 0.), .3), 84.));
}
/** A brick town house with carved windows, w half wide, h to the eaves; its foot at the origin. */
V townhouse(V o, vec3 p, float w, float h, float wall) {
  if (box(p - vec3(0., h * .6, 0.), vec3(w + .7, h * .75, 2.4), 0.) > o.x) return o; float d = 1.3, st = h / 3.;
  o = pick(o, V(box(p - vec3(0., h * .5, 0.), vec3(w, h * .5, d), .03), wall)); o = pick(o, V(box(vec3(p.x, abs(p.y - st * 1.5) - st * .5, p.z), vec3(w + .08, .07, d + .08), .02), 82.));
  o = pick(o, V(struts(p, w * .5, 5., vec2(h - .75, d), vec2(h - .05, d + .5)), 82.)); o = pick(o, V(gableRoof(p - vec3(0., h - .1, 0.), w + .45, d + .75, 1.15), 85.)); o = pick(o, V(box(p - vec3(0., h + 1.06, 0.), vec3(w + .5, .09, .13), .05), 85.));
  o = win(o, p, vec3(0., st * 2.45, d + .03), vec2(w * .5, 1.), vec2(3., 1.), vec2(w * .17, st * .27), 83.); o = win(o, p, vec3(0., st * 1.5, d + .03), vec2(w * .66, 1.), vec2(3., 1.), vec2(w * .16, st * .26), 83.);
  o = pick(o, V(box(p - vec3(0., st * .45, d), vec3(w * .85, st * .4, .04), .01), 91.)); return pick(o, V(box(vec3(rep(p.x, w * .425, 5.), p.y - st * .45, p.z - d - .06), vec3(.08, st * .45, .09), .02), 82.));
}
/** A mud and thatch hut of the plains, long along x. */
V hut(V o, vec3 p, float w, float h) { o = pick(o, V(box(p - vec3(0., h * .5, 0.), vec3(w, h * .5, 1.2), .08) - .02 * noise(p * 3.), 96.)); o = paint(o, box(p - vec3(0., .22, 0.), vec3(w + .04, .24, 1.24), .06), hex(0x7a4028)); o = doorway(o, p, vec3(0., 0., 1.2), vec2(.4, .8)); return thatch(o, p - vec3(0., h - .15, 0.), w + .5, 1.85, 1.35); }
/** Blades of tall grass between -w and w, h tall. */
float reeds(vec3 p, float w, float h, float gap) { float d = 9.; for (int k = 0; k < 2; k++) { float f = float(k), n = floor(2. * w / gap), i = nth(p.x + f * gap * .5, gap, n); vec3 q = vec3(rep(p.x + f * gap * .5, gap, n), p.y, p.z - f * .35); float r = hash(vec3(i, f, 1.)), l = hash(vec3(i, f, 2.)) - .5; d = min(d, cone(q, vec3(0.), vec3(l * .5 * h * .5, h * (.6 + .4 * r), .1), .045, .012)); } return d * .6; }

float relief(vec3 p, float id) {
  if (id == 87.) return (noise(p * 5.) + noise(p * 12.) * .6) * .13; if (id == 86. || id == 99. || id == 103.) return noise(p * 4.) * .05; if (id == 95.) return noise(vec3(p.x * 16., p.y * 1.5, p.z * 1.5)) * .06; if (id == 89.) return fbm(p * 3.) * .2;
  if (id == 96. || id == 80. || id == 92.) return fbm(p * 2.5) * .035; if (id == 82. || id == 101.) return noise(p * vec3(14., 3., 14.)) * .02; return noise(p * 9.) * .008; }
vec3 flagC(float i) { i = mod(i, 5.); return i < .5 ? hex(0x2c62c0) : i < 1.5 ? hex(0xf2ede0) : i < 2.5 ? hex(0xc8262e) : i < 3.5 ? hex(0x2a8a50) : hex(0xecb42a); }
Skin mat(vec3 p, vec3 n, float id) {
  float g = fbm(p * .9), f = noise(p * 5.), along = abs(n.x) > abs(n.z) ? p.z : p.x, run = smoothstep(.55, .85, noise(vec3(p.x * 3., p.y * .35, p.z * 3.)));
  if (id == 90. || id == 97. || id == 100.) map(p); // to know which one it was
  if (id == 80.) return Skin(mix(hex(0xf6eee0), hex(0xcbb9a2), smoothstep(.42, .75, g)) * (1. - .3 * run), .1, 0., 0., 1.);
  if (id == 81.) { vec2 u = vec2(along * 2.4, p.y * 5.5); u.x += .5 * mod(floor(u.y), 2.); vec2 e = abs(fract(u) - .5); float t = noise(vec3(floor(u) * 3.7, 2.)); vec3 c = mix(hex(0x86341f), hex(0xb8583a), t); c = mix(c, hex(0xc9a084), smoothstep(.4, .47, max(e.x, e.y)) * .55); return Skin(c * (1. - .35 * run), .08, 0., 0., 0.); }
  if (id == 82.) return Skin(mix(hex(0x3c2118), hex(0x7a4a2e), noise(p * vec3(12., 3., 12.))), .2, 0., 0., 1.);
  if (id == 83.) return Skin(mix(hex(0xffc25a), hex(0xf09030), noise(p * 2.5)), .1, 0., .85, 0.);
  if (id == 84.) return Skin(mix(hex(0xe0962c), hex(0x8f561c), smoothstep(.45, .8, g)), .75, .35, .06, 0.);
  if (id == 85.) { float r = abs(fract(along * 3.8) - .5), k = noise(vec3(floor(along * 3.8), floor(p.y * 5.), 3.)); return Skin(mix(hex(0x8a3a24), hex(0xbc6240), k) * (.62 + .76 * r) * (1. - .28 * step(.84, fract(p.y * 5.))) , .16, 0., 0., 0.); }
  if (id == 86.) { float w = floor(p.y * 2.6); vec2 u = vec2(along * 1.25 + w * .43 + noise(vec3(w)), p.y * 2.6), e = abs(fract(u) - .5); float t = noise(vec3(floor(u) * 5.7, 3.)); vec3 c = mix(hex(0x82756e), hex(0xb5a592), t); c = mix(c, hex(0x66744a), smoothstep(.55, .8, fbm(p * 1.7)) * .55); return Skin(mix(c, hex(0x2c2330), smoothstep(.4, .48, max(e.x, e.y)) * .7), .08, 0., 0., 1.); }
  if (id == 87.) { float k = noise(p * 4.) * .55 + noise(p * 11.) * .45; vec3 c = mix(hex(0x1a3824), hex(0x3f6a2e), smoothstep(.25, .6, k)); return Skin(mix(c, hex(0x9aa840), smoothstep(.55, .8, k) * sat(n.y + .3)), .12, 0., 0., 1.); }
  if (id == 88.) { float k = noise(vec3(floor(along * 1.8), floor(p.y * 3.), 2.)); return Skin(mix(hex(0x4e4c64), hex(0x8a8496), k) * (1. - .3 * step(.84, fract(p.y * 3.))), .25, 0., 0., 0.); }
  if (id == 89.) { float k = fbm(p * 2.); return Skin(mix(mix(hex(0x3c5a2a), hex(0x7a8c3c), k), hex(0x80603c), smoothstep(.58, .75, g) * .7), .05, 0., 0., 1.); }
  if (id == 90.) { return Skin(flagC(gI) * (.85 + .25 * f), .1, 0., .12, 0.); }
  if (id == 91.) return Skin(mix(hex(0x22131a), hex(0x3a2024), f), .1, 0., 0., 0.);
  if (id == 92.) return Skin(mix(hex(0x9c2c22), hex(0x6a1d1c), smoothstep(.4, .75, g)) * (1. - .25 * run), .1, 0., 0., 1.);
  if (id == 95.) { float k = noise(vec3(p.x * 13., p.y * 1.4, p.z * 1.4)); return Skin(mix(hex(0x8a6430), hex(0xdcb45e), k) * (1. - .25 * step(.8, fract(p.y * 1.7 + .1 * f))), .08, 0., 0., 1.); }
  if (id == 96.) return Skin(mix(hex(0xd49a68), hex(0xa06840), smoothstep(.35, .75, g)) * (1. - .22 * run), .05, 0., 0., 1.);
  if (id == 97.) { return Skin(gC * (.8 + .35 * f), gG, 0., 0., 0.); }
  if (id == 98.) return Skin(mix(hex(0xb4b4c0), hex(0x7a6458), smoothstep(.5, .8, g)), .6, .4, 0., 0.);
  if (id == 99.) return Skin(mix(mix(hex(0x6e6260), hex(0xa89884), f * .5 + g * .5), hex(0x66744a), smoothstep(.5, .75, fbm(p * 1.3)) * sat(n.y) * .8), .1, 0., 0., 1.);
  if (id == 100.) { vec2 u = gQ.xy; vec3 c = mix(hex(0xf2c040), hex(0xd09428), g); if (n.z < .5) return Skin(c, .3, 0., 0., 0.); float x = abs(u.x) - .24, al = length(vec2(x / .19, (u.y - .02 - .12 * x) / .085)), br = abs(length(vec2(x / .22, (u.y - .04) / .19)) - 1.);
    vec3 k = hex(0x1c1420), red = hex(0xb8242c); c = mix(c, red, step(br, .13) * step(.1, u.y)); c = mix(c, k, step(al, 1.22)); c = mix(c, hex(0xf8f2e4), step(al, .96)); float iris = length(vec2(x, u.y - .035)); c = mix(c, hex(0x2456b0), step(iris, .07) * step(al, .96)); c = mix(c, k, step(iris, .035) * step(al, .96)); c = mix(c, hex(0x2456b0), step(.055, u.y) * step(al, .96));
    float curl = max(abs(length(u - vec2(0., -.13)) - .05) - .015, -max(u.x, -u.y - .13)); curl = min(curl, length(vec2(u.x - .05 + .35 * (-.13 - u.y) * step(u.y, -.13), max(abs(u.y + .22) - .09, 0.))) - .015); c = mix(c, red, step(curl, 0.)); c = mix(c, red, step(length(u - vec2(0., .2)), .028)); return Skin(c, .3, 0., .1, 0.); }
  if (id == 103.) { float y = p.y * 1.5 + noise(p * .5) * 1.4, k = noise(vec3(floor(y * 2.) * 1.7, 1., 1.)); vec3 c = mix(hex(0xa8522e), hex(0xd99a62), k * .6 + .4 * fbm(p * 1.5)); return Skin(mix(c, hex(0x7a3424), .35 * run), .06, 0., 0., 1.); } // the banded ochre cliffs of Mustang
  if (id == 104.) return Skin(mix(hex(0xc04a34), hex(0x8a2c24), smoothstep(.35, .7, g)) * (1. - .3 * run), .06, 0., 0., 1.);
  if (id == 105.) return Skin(mix(hex(0x5a7a2c), hex(0xa8b84a), noise(p * vec3(6., 2., 6.))), .12, 0., 0., 0.);
  if (id == 101.) { vec2 u = vec2(along * 5., p.y * 7.); vec2 e = fract(u + vec2(.5 * floor(u.y), 0.)) - .5; return Skin(mix(hex(0x34201a), hex(0x94643c), smoothstep(.45, .2, length(e)) * noise(vec3(floor(u), 1.))), .08, 0., 0., 0.); }
  if (id == 102.) return Skin(mix(hex(0xc4c0c0), hex(0x9a7a68), smoothstep(.5, .75, fbm(p * 1.7))) * (1. - .3 * smoothstep(.5, .8, g)), .4, .2, 0., 0.); // corrugated iron
  return Skin(vec3(.5), .2, 0., 0., 0.);
}
`;
export type Built = Shot & { panels: number[][] };
type More = { /** Colour of the blank sign. */ sign?: string; skin?: string; fns?: string; panels?: number[][]; ink?: number };
/** big: metres to a studio unit. size: room across, up, and below the foot. body adds to o. */
export const built = (key: string, big: number, ppm: number, size: [number, number, number], body: string, more: More = {}): Built => ({
  sculpture: { key, big, map: `V map(vec3 p);\n${KIT}\n${more.fns ?? ""}\nV map(vec3 p) { V o = V(99., 0.); vec3 m = vec3(abs(p.x), p.yz);\n${body}\nreturn o; }\nSkin skinAt(vec3 p, vec3 n, float id) { if (id == 93.) return Skin(hex(${more.sign ?? "0x7d1519"}) * (.9 + .2 * noise(p * 3.)), .3, 0., .05, 0.);\n${more.skin ?? ""}\nreturn mat(p, n, id); }` },
  values: {}, room: size, ppm, ink: more.ink ?? 0.85, panels: more.panels ?? [],
});
