/** What stands along the Pokhara road: pipal trees on their stone seats, pines, mud-and-slate houses, bamboo, walls. */
import type { Shot } from "./studio";

const LEAF = /* glsl */ `
float relief(vec3 p, float id) { if (id == 60.) return (noise(p * 9.) + noise(p * 21.) * .6) * .09; if (id == 61.) return noise(vec3(p.x * 9., p.y * 2., p.z * 9.)) * .07; if (id == 62.) return noise(p * 7.) * .06; if (id == 66.) return noise(p * vec3(5., 9., 5.)) * .05; return noise(p * 12.) * .015; }
Skin leaf(vec3 p, vec3 n, vec3 dark, vec3 mid, vec3 sun) { float k = noise(p * 11.) * .6 + noise(p * 27.) * .4; vec3 c = mix(dark, mid, smoothstep(.25, .6, k)); return Skin(mix(c, sun, smoothstep(.55, .8, k) * sat(n.y + .3)), .16, 0., 0., 1.); }
/** Dry stone: courses of uneven blocks. */
Skin stone(vec3 p, vec3 n) { vec2 u = vec2(abs(n.z) > .5 ? p.x : p.z, p.y) * vec2(2.3, 5.); u.x += floor(u.y) * .47 + noise(vec3(floor(u.y))) ; vec2 f = abs(fract(u) - .5); float gap = smoothstep(.4, .48, max(f.x, f.y)), t = noise(vec3(floor(u), 3.) * 7.7);
  vec3 c = mix(hex(0x8b7c76), hex(0xb7a694), t); c = mix(c, hex(0x6d7a4c), smoothstep(.55, .8, fbm(p * 5.)) * .6); return Skin(mix(c, hex(0x2c2330), gap * .85), .08, 0., 0., 1.); }
`;
const tree = LEAF + /* glsl */ `
V map(vec3 p) {
  float crown = 9.; vec3 c[9]; c[0] = vec3(0., 4.35, 0.); c[1] = vec3(-1.1, 3.85, .1); c[2] = vec3(1.15, 3.95, -.1); c[3] = vec3(-.6, 4.85, -.1); c[4] = vec3(.65, 4.95, .0); c[5] = vec3(-1.5, 3.35, -.3); c[6] = vec3(1.6, 3.35, .1); c[7] = vec3(.25, 3.6, .7); c[8] = vec3(-.45, 3.5, .65);
  for (int i = 0; i < 9; i++) crown = smin(crown, length((p - c[i]) * vec3(1., 1.2, 1.)) - (i < 5 ? .82 : .56), .12);
  if (crown < .5) crown -= (noise(p * 3.2) - .35) * .34 + (noise(p * 8.) - .5) * .2 + (noise(p * 19.) - .5) * .09;
  V o = V(crown * .55, 60.);
  float tr = smin(cone(p, vec3(0., .5, 0.), vec3(.05, 2.4, 0.), .27, .17), min(cone(p, vec3(.02, 2., 0.), vec3(-1., 3.5, 0.), .13, .06), cone(p, vec3(.05, 2.1, 0.), vec3(1.05, 3.5, 0.), .13, .06)), .2);
  tr = smin(tr, min(cone(vec3(abs(p.x), p.yz), vec3(.1, .95, .05), vec3(.5, .5, .2), .13, .06), cone(p, vec3(0., .95, .1), vec3(.05, .5, .45), .12, .06)), .15);
  o = pick(o, V(tr - .03 * noise(vec3(p.x * 12., p.y * 2., p.z * 12.)), 61.));
  o = pick(o, V(tubeY(p - vec3(.02, 1.42, 0.), .235, .07), 63.)); // the red thread tied for luck
  o = pick(o, V(min(box(p - vec3(0., .28, 0.), vec3(1.05, .3, .9), .05), box(p - vec3(0., .11, .1), vec3(1.4, .15, 1.15), .05)), 64.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  if (id == 60.) return leaf(p, n, hex(0x1c3a26), hex(0x3f6a2e), hex(0x9aa840));
  if (id == 61.) return Skin(mix(hex(0x4a3630), hex(0x8a6e58), noise(vec3(p.x * 14., p.y * 3., p.z * 14.))), .1, 0., 0., 1.);
  if (id == 63.) return Skin(mix(hex(0xc0222a), hex(0xe8a030), step(.7, fract(p.y * 22.))), .1, 0., .05, 0.);
  return stone(p, n);
}`;
const pine = LEAF + /* glsl */ `
V map(vec3 p) {
  float r = length(p.xz), a = atan(p.x, p.z), d = 9.;
  for (int i = 0; i < 8; i++) { float y = .95 + float(i) * .56, w = 1.32 * (1. - float(i) / 8.6), droop = .16 + .1 * sin(a * (6. + float(i)) + float(i) * 2.); vec2 q = vec2(r, p.y - y + r * .42); float len = w * (.84 + .2 * sin(a * (7. + float(i) * 2.) + float(i) * 1.7) + .12 * noise(vec3(a * 5., float(i), 1.))); d = min(d, max(abs(q.y) - .2 * (1. - r / (len + .05)) - .05, r - len) + droop * .0); }
  if (d < .3) d -= (noise(p * 13.) - .5) * .13;
  V o = V(d * .45, 62.);
  return pick(o, V(cone(p, vec3(0.), vec3(0., 4.9, 0.), .13, .02), 61.));
}
Skin skinAt(vec3 p, vec3 n, float id) { if (id == 62.) return leaf(p, n, hex(0x14302c), hex(0x2c5a3c), hex(0x7a9a48)); return Skin(mix(hex(0x3c2c2a), hex(0x7a5c48), noise(p * 12.)), .1, 0., 0., 1.); }`;
const house = LEAF + /* glsl */ `
float gable(vec3 p) { return max(dot(vec2(abs(p.x), p.y - 4.55), normalize(vec2(.62, 1.))), max(abs(p.z) - 1.55, 2.95 - p.y)); }
V map(vec3 p) {
  vec3 q = vec3(abs(p.x), p.yz);
  float wall = max(box(p - vec3(0., 1.8, -.2), vec3(1.85, 1.85, 1.2), .03), dot(vec2(abs(p.x), p.y - 4.4), normalize(vec2(.62, 1.)))); wall = min(wall, max(box(p - vec3(0., 3.6, -.2), vec3(1.85, .9, 1.2), .02), dot(vec2(abs(p.x), p.y - 4.4), normalize(vec2(.62, 1.)))));
  float holes = min(box(q - vec3(1.05, 2.62, 1.), vec3(.3, .4, .32), .01), min(box(p - vec3(0., 2.62, 1.), vec3(.3, .4, .32), .01), min(box(p - vec3(.0, .85, 1.), vec3(.4, .8, .32), .01), box(q - vec3(1.15, 1.05, 1.), vec3(.3, .35, .32), .01))));
  V o = V(max(wall, -holes), 65.);
  // slates, laid in steps down each side
  float s = abs(p.x) * .85 - (p.y - 4.55) * .53, step1 = fract(s * 3.4) * .05; float roof = max(abs(dot(vec2(abs(p.x), p.y - 4.55), normalize(vec2(.62, 1.)))) - .05 - step1, max(abs(p.z + .1) - 1.6, max(abs(p.x) - 2.25, 0.) ));
  o = pick(o, V(roof * .7, 66.));
  // carved frames, shutters, balcony and posts
  float fr = 9.; for (int i = 0; i < 3; i++) { vec3 w = p - vec3(float(i - 1) * 1.05, 2.62, 1.); fr = min(fr, max(box(w, vec3(.38, .48, .06), .01), -box(w, vec3(.29, .39, .2), .01))); fr = min(fr, max(abs(w.x) - .015, max(abs(w.y) - .4, abs(w.z)- .03))); }
  vec3 d = p - vec3(0., .85, 1.); fr = min(fr, max(box(d, vec3(.48, .88, .06), .01), -box(d, vec3(.39, .79, .2), .01)));
  vec3 g = q - vec3(1.15, 1.05, 1.); fr = min(fr, max(box(g, vec3(.37, .42, .05), .01), -box(g, vec3(.29, .34, .2), .01)));
  float bal = min(box(p - vec3(0., 1.93, 1.25), vec3(1.9, .05, .32), .01), box(p - vec3(0., 2.32, 1.53), vec3(1.9, .035, .035), .01));
  bal = min(bal, max(box(p - vec3(0., 2.12, 1.53), vec3(1.88, .2, .02), .005), abs(fract(p.x * 5.) - .5) / 5. - .022));
  bal = min(bal, min(box(q - vec3(1.8, 1.65, 1.5), vec3(.055, 1.65, .055), .01), box(q - vec3(.62, 1.65, 1.5), vec3(.05, 1.65, .05), .01)));
  o = pick(o, V(min(fr, bal), 67.));
  o = pick(o, V(box(p - vec3(0., 1.8, .72), vec3(1.7, 1.7, .05), .01), 68.)); // what the openings look in on
  o = pick(o, V(box(p - vec3(0., .1, .3), vec3(2.05, .12, 1.35), .03), 64.));
  // maize hung to dry, and pots of marigold
  float cob = 9.; for (int i = 0; i < 4; i++) cob = min(cob, egg(p - vec3(-1.5 + float(i) * .27, 2.86, 1.5), vec3(.09, .22, .08))); o = pick(o, V(cob - .02 * noise(p * 30.), 69.));
  o = pick(o, V(min(ball(q, vec3(.85, .48, 1.4), .17), ball(q, vec3(1.5, .46, 1.42), .15)) - .05 * noise(p * 14.), 70.));
  o = pick(o, V(min(tubeY(q - vec3(.85, .28, 1.4), .12, .1), tubeY(q - vec3(1.5, .28, 1.42), .11, .1)), 71.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  float g = fbm(p * 3.);
  if (id == 65.) { vec3 top = mix(hex(0xe9dcc4), hex(0xb8a084), smoothstep(.4, .75, g)), low = mix(hex(0xa8482c), hex(0x74301f), smoothstep(.35, .75, g)); vec3 c = mix(low, top, step(1.38 + noise(p * 6.) * .03, p.y)); return Skin(c * (1. - .35 * smoothstep(.62, .8, fbm(p * vec3(5., .8, 5.)))), .05, 0., 0., 0.); }
  if (id == 66.) { float s = abs(p.x) * .85 - (p.y - 4.55) * .53; float t = noise(vec3(floor(s * 3.4) * 3.1, floor(p.z * 3.) + floor(p.x * 2.), 2.)); return Skin(mix(mix(hex(0x54506a), hex(0x8a8290), t), hex(0x5c6844), smoothstep(.55, .8, g) * .5), .25, 0., 0., 1.); }
  if (id == 67.) return Skin(mix(hex(0x4a2a1e), hex(0x7e4c30), noise(p * vec3(18., 4., 18.))), .25, 0., 0., 0.);
  if (id == 68.) { bool lamp = p.y > 2.; return Skin(lamp ? hex(0xffb24a) * (1.1 - .5 * length((p.xy - vec2(round(p.x / 1.05) * 1.05, 2.6)) * vec2(1.4, 1.2))) : mix(hex(0x33467a), hex(0x1c2440), step(.85, fract(p.x * 5.))), .1, 0., lamp ? .8 : 0., 0.); }
  if (id == 69.) return Skin(mix(hex(0xe8a828), hex(0xb87418), noise(p * 40.)), .2, 0., 0., 0.);
  if (id == 70.) return Skin(mix(hex(0x33602c), hex(0xf09a20), step(.5, noise(p * 16.))), .1, 0., 0., 0.);
  if (id == 71.) return Skin(hex(0xa85432), .1, 0., 0., 0.);
  return stone(p, n);
}`;
const bamboo = LEAF + /* glsl */ `
V map(vec3 p) {
  V o = V(9., 0.);
  for (int i = 0; i < 13; i++) { float f = float(i), a = f * 2.4, lean = (hash(vec3(f, 1., 2.)) - .5) * 1.5 + (f - 6.) * .16, h = 3.3 + hash(vec3(f, 4., 1.)) * 1.5; vec3 foot = vec3(cos(a) * .42, 0., sin(a) * .3); float t = clamp(p.y / h, 0., 1.);
    vec3 at = foot + vec3(lean * t * t * 1.25, p.y, sin(a) * t * .4); float d = length(p.xz - at.xz) - mix(.05, .022, t) - .012 * step(.93, fract(p.y * 2.6)); o = pick(o, V(max(d, max(p.y - h, -p.y)) * .7, 72.));
    for (int j = 0; j < 4; j++) { float u = .5 + float(j) * .165; vec3 c = foot + vec3(lean * u * u * 1.25 + (hash(vec3(f, float(j), 6.)) - .5) * .7, u * h, sin(a) * u * .4 + .1); float b = egg(p - c, vec3(.44, .3, .34)); if (b < .3) b -= (noise(vec3(p.x * 9., p.y * 6. + p.x * 5., p.z * 9.)) - .5) * .42 + (noise(p * 21.) - .5) * .14; o = pick(o, V(b * .45, 60.)); } }
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) { if (id == 60.) return leaf(p, n, hex(0x24401f), hex(0x5c7c2c), hex(0xc0c050)); return Skin(mix(hex(0x8a9038), hex(0x4c6428), noise(p * 5.)) * (1. - .5 * step(.94, fract(p.y * 2.6))), .4, 0., 0., 0.); }`;
const wall = LEAF + /* glsl */ `
V map(vec3 p) {
  float w = box(p - vec3(0., .5, 0.), vec3(1.9, .52 + .05 * sin(p.x * 3.), .28), .06) - .04 * noise(p * 6.); V o = V(w * .8, 64.);
  float b = 9.; for (int i = 0; i < 6; i++) { float f = float(i); b = smin(b, ball(p, vec3(-1.6 + f * .63, 1.05 + .12 * sin(f * 2.), -.1), .27), .1); } if (b < .3) b -= (noise(p * 9.) - .5) * .25 + (noise(p * 22.) - .5) * .1;
  return pick(o, V(b * .5, 60.));
}
Skin skinAt(vec3 p, vec3 n, float id) { if (id == 60.) { Skin s = leaf(p, n, hex(0x1c3a26), hex(0x3f6a2e), hex(0x9aa840)); float f = noise(p * 13. + 4.); s.c = mix(s.c, hex(0xe0507c), step(.74, f)); return s; } return stone(p, n); }`;
const bush = LEAF + /* glsl */ `
V map(vec3 p) { float b = 9.; for (int i = 0; i < 7; i++) { float f = float(i); b = smin(b, ball(p, vec3(-1.45 + f * .48, .42 + .2 * sin(f * 1.9), .15 * cos(f * 3.)), .46), .12); } if (b < .4) b -= (noise(p * 6.) - .5) * .3 + (noise(p * 17.) - .5) * .14; return V(b * .5, 60.); }
Skin skinAt(vec3 p, vec3 n, float id) { Skin s = leaf(p, n, hex(0x1c3a26), hex(0x3f6a2e), hex(0x9aa840)); s.c = mix(s.c, mix(hex(0xd83c50), hex(0xf0b040), step(.5, noise(p * 3.))), step(.76, noise(p * 12. + 4.))); return s; }`;

const shot = (key: string, map: string, room: [number, number, number], ppm: number): Shot => ({ sculpture: { key, map }, values: {}, room, ppm, ink: 0.8 });
export const SCENERY: Record<string, Shot> = {
  tree: shot("tree", tree, [6, 7, 0.7], 60), pine: shot("pine", pine, [4, 6.4, 0.7], 60), house: shot("house", house, [5.6, 6, 0.8], 64), bamboo: shot("bamboo", bamboo, [7, 6.4, 0.6], 58), wall: shot("wall", wall, [4.6, 2.4, 0.6], 60), bush: shot("bush", bush, [4.6, 2.2, 0.6], 56),
};
