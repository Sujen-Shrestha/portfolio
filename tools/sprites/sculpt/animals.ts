/** The beasts that own the road. Each is modelled facing +z and turned to walk across the picture. */
import type { Shot } from "./studio";

const COMMON = /* glsl */ `
vec3 qA; vec3 turned(vec3 p) { float s = sin(TURN), c = cos(TURN); return vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c); }
/** A leg: down from the shoulder or hip, through knee and fetlock, to the ground. */
float leg(vec3 p, vec3 a, vec3 b, vec3 c, float ra, float rb, float rc) { return smin(cone(p, a, b, ra, rb), cone(p, b, c, rb, rc), rb * .6); }
float hair(vec3 q, float along, float across) { return noise(vec3(q.x * across, q.y * along, q.z * across)); }
Skin eye() { return Skin(hex(0x120a0c), 1., 0., 0., 0.); }
Skin hoof(vec3 p) { return Skin(mix(hex(0x2c2426), hex(0x5c4c42), noise(p * 14.)), .35, 0., 0., 0.); }
Skin horn(float t) { return Skin(mix(hex(0xb8a488), hex(0x3a2c2a), t), .6, 0., 0., 0.); }
`;
const make = (key: string, turn: number, body: string, room: [number, number, number], ppm: number): Shot => ({ sculpture: { key, map: `#define TURN ${turn.toFixed(2)}\n${COMMON}${body}` }, values: {}, room, ppm, ink: 0.85 });

export const rhinoWith = (legs: string) => rhino.replace(/float l = min\(leg[^;]+;/, legs);
export { COMMON as BEASTLY };

const cow = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., 1.02, -.1), vec3(.3, .34, .62)), egg(q - vec3(0., 1.05, .42), vec3(.25, .34, .32)), .15);
  b = smin(b, egg(m - vec3(.13, 1.12, -.62), vec3(.17, .27, .24)), .12); b = smin(b, egg(q - vec3(0., 1.44, .38), vec3(.1, .16, .2)), .12); // hips, hump
  b = smin(b, cone(q, vec3(0., 1.16, .55), vec3(0., 1.4, .98), .21, .125), .12); b = smin(b, egg(q - vec3(0., .92, .72), vec3(.045, .3, .22)), .1); // neck, dewlap
  b = smin(b, egg(q - vec3(0., .72, -.4), vec3(.13, .12, .16)), .06);
  float l = min(leg(m, vec3(.17, .9, .5), vec3(.17, .47, .52), vec3(.16, .1, .5), .13, .058, .042), leg(m, vec3(.18, .95, -.62), vec3(.18, .5, -.72), vec3(.17, .1, -.64), .16, .06, .042));
  l = min(l, leg(q, vec3(.17, .9, .5), vec3(.17, .5, .62), vec3(.16, .12, .6), .13, .058, .042)); b = smin(b, l, .07);
  vec3 h = q - vec3(0., 1.47, 1.08); h.yz *= rot(-.35); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h - vec3(0., .02, .0), vec3(.115, .13, .16)), egg(h - vec3(0., -.03, .22), vec3(.075, .075, .14)), .1); b = smin(b, hd, .06);
  b = smin(b, egg((n - vec3(.2, .03, -.05)) * mat3(.95, -.3, 0., .3, .95, 0., 0., 0., 1.), vec3(.13, .045, .03)), .03);
  V o = V(b, 80.);
  o = pick(o, V(egg(h - vec3(0., -.045, .325), vec3(.072, .062, .05)), 83.));
  o = pick(o, V(min(cone(n, vec3(.06, .12, -.05), vec3(.17, .25, -.04), .035, .026), cone(n, vec3(.17, .25, -.04), vec3(.15, .42, .02), .026, .006)), 81.));
  o = pick(o, V(ball(n, vec3(.098, .035, .075), .024), 82.));
  o = pick(o, V(box(m - vec3(.165, .05, q.z > 0. ? .52 : -.64), vec3(.052, .055, .065), .02), 84.));
  o = pick(o, V(box(q - vec3(.16, .06, .61), vec3(.05, .055, .065), .02), 84.));
  float tl = min(cone(q, vec3(0., 1.2, -.83), vec3(.03, .75, -.92), .03, .018), egg(q - vec3(.03, .62, -.92), vec3(.045, .15, .045))); o = pick(o, V(tl, 85.));
  float a = atan(q.x, q.y - 1.12), ring = length(vec2(length((q - vec3(0., 1.16, .74)).xy * vec2(1., .82)) - .235, (q.z - .74) + (q.y - 1.16) * .55)); o = pick(o, V((ring - .045 - .018 * sin(a * 26.)) * .7, 86.)); // marigolds
  return o;
}
float relief(vec3 p, float id) { return id == 80. ? hair(qA, 26., 44.) * .008 + noise(qA * 7.) * .012 : noise(p * 40.) * .004; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 80.) { vec3 c = mix(hex(0xa8683a), hex(0xc99058), smoothstep(.3, .7, fbm(q * 3.))); float white = smoothstep(.52, .56, fbm(q * 2.3 + 5.)); c = mix(c, hex(0xe9dcc6), white * step(q.z, .9)); c = mix(c, hex(0xe4d4bc), smoothstep(.82, .7, q.y)); c = mix(c, hex(0x5a3524), smoothstep(.45, .2, q.y) * .5 + smoothstep(1.42, 1.6, q.y) * step(q.z, .7) * .5);
    vec3 h = q - vec3(0., 1.47, 1.08); h.yz *= rot(-.35); c = mix(c, hex(0xc22a24), step(length((h - vec3(0., .11, .11)).xy), .03) * step(0., h.z)); return Skin(c, .16, 0., 0., 1.); }
  if (id == 81.) return horn(smoothstep(1.7, 1.95, p.y)); if (id == 82.) return eye(); if (id == 83.) return Skin(hex(0x6a4a48), .7, 0., 0., 1.); if (id == 84.) return hoof(p);
  if (id == 85.) return Skin(hex(0x3a2824), .1, 0., 0., 0.); return Skin(mix(hex(0xe8761a), hex(0xf2bc30), step(.5, fract(atan(q.x, q.y - 1.12) * 2.1))), .1, 0., .1, 0.); }`;

const yak = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., 1.12, -.2), vec3(.42, .44, .72)), egg(q - vec3(0., 1.36, .38), vec3(.34, .42, .4)), .2);
  float skirt = max(egg(q - vec3(0., .82, -.05), vec3(.47, .5, .86)), .34 + .1 * noise(vec3(q.x * 14., 1., q.z * 14.)) - q.y); b = smin(b, skirt, .1);
  float strands = hair(q, 1.5, 17.) * .6 + hair(q, 3., 38.) * .4; b -= strands * .07 * smoothstep(1.75, .9, q.y);
  float l = min(leg(m, vec3(.22, .7, .42), vec3(.22, .4, .44), vec3(.21, .1, .42), .13, .09, .075), leg(m, vec3(.23, .7, -.6), vec3(.23, .4, -.66), vec3(.22, .1, -.6), .14, .09, .075)); b = smin(b, l, .05);
  vec3 h = q - vec3(0., 1.2, .98); h.yz *= rot(-.55); vec3 n = vec3(abs(h.x), h.yz);
  b = smin(b, egg(h, vec3(.18, .21, .22)) - .03 * hair(q, 5., 30.), .08); b = smin(b, egg((n - vec3(.23, .0, -.05)), vec3(.12, .04, .04)), .03);
  V o = V(b * .7, 80.);
  o = pick(o, V(smin(egg(h - vec3(0., -.05, .22), vec3(.1, .085, .11)), egg(h - vec3(0., -.07, .3), vec3(.09, .07, .05)), .03), 83.));
  o = pick(o, V(min(cone(n, vec3(.12, .14, -.03), vec3(.4, .2, -.02), .055, .044), smin(cone(n, vec3(.4, .2, -.02), vec3(.52, .4, .03), .044, .03), cone(n, vec3(.52, .4, .03), vec3(.45, .66, .08), .03, .006), .03)), 81.));
  o = pick(o, V(ball(n, vec3(.13, .03, .15), .026), 82.));
  o = pick(o, V(box(m - vec3(.215, .06, q.z > 0. ? .43 : -.59), vec3(.08, .06, .09), .03), 84.));
  o = pick(o, V((egg(q - vec3(0., .85, -.98), vec3(.12, .5, .12)) - .05 * hair(q, 3., 30.)) * .7, 80.));
  o = pick(o, V(max(abs(egg(q - vec3(0., 1.14, -.22), vec3(.45, .5, .74))) - .02, max(abs(q.z + .3) - .32, 1.12 + .02 * sin(q.z * 60.) - q.y)), 87.)); // saddle blanket
  o = pick(o, V(length(vec2(length(h.xy - vec2(0., .02)) - .19, h.z - .02)) - .022 - .008 * sin(atan(h.x, h.y) * 22.), 86.));
  o = pick(o, V(egg(q - vec3(0., .82, .86), vec3(.06, .075, .06)), 88.)); // bell
  return o;
}
float relief(vec3 p, float id) { return id == 80. ? hair(qA, 3.5, 46.) * .022 : noise(p * 40.) * .004; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 80.) return Skin(mix(mix(hex(0x241a1e), hex(0x5a4238), hair(q, 3., 26.) * .9), hex(0x8a6a50), smoothstep(.6, .25, q.y) * .45), .3, 0., 0., 1.);
  if (id == 81.) return horn(smoothstep(1.6, 1.95, p.y)); if (id == 82.) return eye(); if (id == 83.) return Skin(hex(0x9a8478), .5, 0., 0., 1.); if (id == 84.) return hoof(p); if (id == 88.) return Skin(hex(0xc89a3c), .85, .7, 0., 0.);
  if (id == 87.) { float z = fract(q.z * 6.2), y = fract(q.y * 7.); vec3 c = mix(hex(0xa8242a), hex(0x23467e), step(.66, fract(q.y * 3.5))); c = mix(c, hex(0xe0a83a), step(abs(abs(z - .5) + abs(y - .5) - .3), .09)); return Skin(c, .05, 0., 0., 0.); }
  float a = fract(atan(p.x, p.y - 1.2) * 3.); return Skin(a < .33 ? hex(0xb8282a) : a < .66 ? hex(0xe8dcc4) : hex(0x2a5aa0), .1, 0., 0., 0.); }`;

const tiger = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., .86, -.12), vec3(.2, .23, .62)), egg(q - vec3(0., .9, .46), vec3(.22, .28, .32)), .15); b = smin(b, egg(m - vec3(.1, .88, -.62), vec3(.14, .25, .24)), .1);
  b = smin(b, cone(q, vec3(0., .98, .6), vec3(0., 1.06, .95), .2, .16), .1);
  // stalking: each leg at its own moment
  float l = leg(q, vec3(.13, .8, .5), vec3(.14, .45, .7), vec3(.14, .1, .84), .12, .075, .06); l = min(l, leg(q, vec3(-.13, .8, .46), vec3(-.14, .46, .38), vec3(-.14, .12, .2), .12, .075, .06));
  l = min(l, leg(q, vec3(.13, .82, -.62), vec3(.15, .48, -.62), vec3(.15, .12, -.86), .15, .08, .058)); l = min(l, leg(q, vec3(-.13, .82, -.6), vec3(-.15, .46, -.38), vec3(-.15, .1, -.4), .15, .08, .058)); b = smin(b, l, .08);
  float paws = min(min(egg(q - vec3(.14, .06, .9), vec3(.085, .06, .12)), egg(q - vec3(-.14, .06, .25), vec3(.085, .06, .12))), min(egg(q - vec3(.15, .06, -.8), vec3(.08, .06, .11)), egg(q - vec3(-.15, .06, -.34), vec3(.08, .06, .11)))); b = smin(b, paws, .04);
  vec3 h = (q - vec3(0., 1.1, 1.14)) / 1.25; h.xz *= rot(-.6); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h, vec3(.18, .165, .17)), egg(h - vec3(0., -.05, .15), vec3(.1, .08, .1)), .06); hd = smin(hd, egg(n - vec3(.12, -.06, .02), vec3(.09, .1, .08)), .05); hd = smin(hd, max(length((n - vec3(.12, .15, -.03)) * vec3(1., 1., 2.)) - .065, -length(n - vec3(.125, .16, .03)) + .05), .02); b = smin(b, hd, .06);
  float t = smin(cone(q, vec3(0., .98, -.82), vec3(0., .62, -1.2), .055, .045), smin(cone(q, vec3(0., .62, -1.2), vec3(0., .66, -1.46), .045, .042), cone(q, vec3(0., .66, -1.46), vec3(0., .95, -1.6), .042, .035), .05), .05);
  V o = V(smin(b, t, .05), 80.); o = pick(o, V(egg(h - vec3(0., -.015, .245), vec3(.036, .024, .02)), 83.)); o = pick(o, V(ball(n, vec3(.073, .035, .145), .022), 82.));
  return o;
}
float relief(vec3 p, float id) { return id == 80. ? noise(qA * vec3(60., 60., 24.)) * .008 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 82.) return Skin(mix(hex(0xd8a020), hex(0x0c0808), step(length(p - p) + noise(p * 90.), .35)), 1., 0., .1, 0.); if (id == 83.) return Skin(hex(0xb05a58), .5, 0., 0., 0.);
  vec3 c = mix(hex(0xc8661c), hex(0xe08e34), fbm(q * 5.)); vec3 h = (q - vec3(0., 1.1, 1.14)) / 1.25; h.xz *= rot(-.6); bool hd = length(h) < .3;
  if (hd) { c = mix(c, hex(0xf0e4d0), max(smoothstep(-.02, -.07, h.y), smoothstep(.03, .02, length((vec2(abs(h.x), h.y) - vec2(.075, .085)) * vec2(.7, 1.3))))); float s = sin(atan(h.y + .02, abs(h.x)) * 9. + noise(q * 9.) * 2. + length(h.xy) * 22.); c = mix(c, hex(0x17100f), step(.45, s) * step(.1, length(h.xy + vec2(0., .02)))); }
  else { float legy = smoothstep(.62, .5, q.y); c = mix(c, hex(0xf0e4d0), smoothstep(.76, .66, q.y + abs(q.x) * .3) * (1. - legy) + legy * smoothstep(.3, .0, q.y) * .5);
    float tail = step(q.z, -.92); float s = mix(sin(q.z * 36. + (noise(q * vec3(5., 4., 5.)) - .5) * 9. + abs(q.y - .95) * 7.), sin((q.y - q.z * tail) * 34. + noise(q * 8.) * 4.), max(legy, tail)); c = mix(c, hex(0x17100f), smoothstep(.42, .55, s) * (1. - .6 * legy * step(q.y, .3))); }
  return Skin(c, .22, 0., 0., 1.); }`;

const deer = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., 1.03, -.08), vec3(.165, .2, .44)), egg(q - vec3(0., 1.06, .3), vec3(.15, .21, .2)), .1); b = smin(b, egg(m - vec3(.07, 1.06, -.4), vec3(.11, .19, .17)), .08);
  b = smin(b, smin(cone(q, vec3(0., 1.12, .36), vec3(0., 1.45, .58), .12, .075), cone(q, vec3(0., 1.45, .58), vec3(0., 1.68, .66), .075, .068), .05), .08);
  float l = min(leg(m, vec3(.09, .96, .32), vec3(.09, .52, .35), vec3(.085, .07, .33), .075, .033, .021), leg(m, vec3(.1, .98, -.4), vec3(.1, .56, -.54), vec3(.09, .07, -.46), .1, .036, .021)); b = smin(b, l, .05);
  vec3 h = q - vec3(0., 1.74, .72); h.xz *= rot(-.7); h.yz *= rot(-.3); vec3 n = vec3(abs(h.x), h.yz);
  b = smin(b, smin(egg(h, vec3(.075, .08, .1)), egg(h - vec3(0., -.02, .13), vec3(.04, .042, .1)), .05), .04);
  b = smin(b, egg((n - vec3(.13, .05, -.05)) * mat3(.85, -.5, 0., .5, .85, 0., 0., 0., 1.), vec3(.095, .04, .018)), .02); b = smin(b, egg(q - vec3(0., 1.04, -.6), vec3(.04, .1, .04)), .03);
  V o = V(b, 80.); o = pick(o, V(egg(h - vec3(0., -.015, .225), vec3(.022, .02, .018)), 82.)); o = pick(o, V(ball(n, vec3(.065, .02, .04), .017), 82.));
  float a = min(cone(n, vec3(.035, .07, -.02), vec3(.13, .28, -.14), .018, .015), cone(n, vec3(.13, .28, -.14), vec3(.19, .66, -.06), .015, .005)); a = min(a, min(cone(n, vec3(.05, .11, -.04), vec3(.075, .25, .08), .013, .004), cone(n, vec3(.165, .48, -.11), vec3(.09, .64, -.13), .012, .004))); o = pick(o, V(a, 81.));
  return pick(o, V(box(m - vec3(.087, .035, q.z > 0. ? .335 : -.455), vec3(.024, .035, .035), .01), 84.));
}
float relief(vec3 p, float id) { return id == 80. ? noise(qA * 45.) * .006 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA; if (id == 81.) return Skin(mix(hex(0x7a5a3c), hex(0xd8c4a0), smoothstep(2., 2.4, p.y)), .4, 0., 0., 0.); if (id == 82.) return eye(); if (id == 84.) return hoof(p);
  vec3 c = mix(hex(0xa85c2a), hex(0xc88040), fbm(q * 5.)); c = mix(c, hex(0x5c3018), smoothstep(1.17, 1.24, q.y) * step(q.z, .4)); vec2 g = vec2(q.z * 13., q.y * 14.); g.x += floor(g.y) * .5; vec2 f = fract(g) - .5; f += (vec2(noise(vec3(floor(g), 1.)), noise(vec3(floor(g), 5.))) - .5) * .4; c = mix(c, hex(0xf2e6d0), step(length(f), .2) * step(.93, q.y) * step(q.y, 1.23) * step(q.z, .46));
  c = mix(c, hex(0xf2e6d0), smoothstep(.92, .86, q.y) * step(.75, q.y) + step(.45, q.z) * smoothstep(1.55, 1.4, q.y - (q.z - .6)) * step(.03, q.z - .5) * step(1.2, q.y) * .7); return Skin(c, .16, 0., 0., 1.); }`;

const elephant = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., 2.02, -.25), vec3(.78, .82, 1.2)), egg(q - vec3(0., 2.1, .55), vec3(.68, .78, .6)), .3); b = smin(b, egg(q - vec3(0., 1.95, -.95), vec3(.66, .78, .5)), .2);
  float l = min(leg(q, vec3(.42, 1.7, .75), vec3(.44, .85, .82), vec3(.43, .16, .8), .34, .24, .23), leg(q, vec3(-.42, 1.7, .75), vec3(-.44, .85, .95), vec3(-.43, .16, .98), .34, .24, .23)); l = min(l, min(leg(q, vec3(.42, 1.7, -.95), vec3(.44, .85, -.8), vec3(.43, .16, -1.05), .38, .25, .22), leg(q, vec3(-.42, 1.7, -.95), vec3(-.44, .85, -.85), vec3(-.43, .16, -.75), .38, .25, .22))); b = smin(b, l, .15);
  vec3 h = q - vec3(0., 2.5, 1.35); h.xz *= rot(.15); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h - vec3(0., 0., 0.), vec3(.46, .55, .48)), egg(n - vec3(.17, .33, .0), vec3(.24, .26, .28)), .12); b = smin(b, hd, .2);
  float t = smin(cone(h, vec3(0., -.12, .34), vec3(0., -.75, .56), .25, .17), smin(cone(h, vec3(0., -.75, .56), vec3(.03, -1.42, .5), .17, .115), cone(h, vec3(.03, -1.42, .5), vec3(.1, -1.74, .72), .115, .07), .08), .1); b = smin(b, t + .008 * sin(h.y * 60.), .12);
  vec3 e = n - vec3(.62, -.1, -.12); e.xz *= rot(.5); float ear = max(length(e.xy * vec2(1.1, .82) + vec2(0., .05 * sin(e.x * 6.))) - .42, abs(e.z + .05 * sin(e.y * 7.)) - .025) * .8; b = smin(b, ear, .05);
  V o = V(b, 80.); o = pick(o, V(smin(cone(n, vec3(.2, -.38, .34), vec3(.25, -.72, .72), .075, .06), cone(n, vec3(.25, -.72, .72), vec3(.22, -.72, 1.05), .06, .02), .05), 81.)); o = pick(o, V(ball(n, vec3(.35, .06, .3), .045), 82.));
  o = pick(o, V(max(abs(egg(q - vec3(0., 2.02, -.25), vec3(.8, .85, 1.22))) - .025, max(abs(q.z + .25) - .72, 1.75 - q.y)), 87.));
  o = pick(o, V(box(q - vec3(0., 2.98, -.25), vec3(.5, .1, .6), .06), 89.)); vec3 w = vec3(abs(q.x) - .46, q.y - 3.3, abs(q.z + .25) - .55); o = pick(o, V(min(cap(w, vec3(0., -.3, 0.), vec3(0., .1, 0.), .035), min(length(w.xy - vec2(0., .1)), length(w.zy - vec2(0., .1))) - .035 + max(0., max(abs(q.x) - .5, abs(q.z + .25) - .6)) * 3.), 90.));
  o = pick(o, V(cone(q, vec3(0., 2.2, -1.4), vec3(.05, 1.2, -1.55), .05, .02), 80.));
  return o;
}
float relief(vec3 p, float id) { vec3 q = qA; return id == 80. ? (fbm(q * vec3(6., 11., 6.)) - .5) * .06 + abs(noise(q * vec3(9., 24., 9.)) - .5) * .035 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA; if (id == 81.) return Skin(hex(0xe9dcc0), .5, 0., 0., 0.); if (id == 82.) return eye();
  if (id == 87.) { vec2 u = vec2(q.z + .25, q.y); vec3 c = hex(0xa8242a); float ed = max(step(.62, abs(u.x)), step(u.y, 1.9)); c = mix(c, hex(0x1f5a50), ed); vec2 f = fract(u * 6.) - .5; c = mix(c, hex(0xe8b03c), step(abs(abs(f.x) + abs(f.y) - .28), .07)); return Skin(c, .1, 0., 0., 0.); }
  if (id == 89.) return Skin(mix(hex(0xd8a030), hex(0xa8242a), step(.5, fract(q.z * 4.))), .1, 0., 0., 0.); if (id == 90.) return Skin(hex(0x6a4024), .3, 0., 0., 0.);
  vec3 h = q - vec3(0., 2.5, 1.35); vec3 c = mix(hex(0x68626c), hex(0x948a8c), fbm(q * 3.)); c = mix(c, hex(0x7a6450), smoothstep(.9, .1, q.y) * .6); c = mix(c, hex(0xc09088), smoothstep(.5, .75, noise(q * 16.)) * step(.7, q.z) * .4);
  if (q.z > 1.3 && h.y > -.3) { float d = length(h.xy * vec2(1., .8) - vec2(0., .1)); c = mix(c, hex(0xe8b03c), step(abs(d - .24), .02)); c = mix(c, hex(0xc02a28), step(abs(d - .17), .025)); c = mix(c, hex(0xf0e4d0), step(d, .06)); } return Skin(c, .16, 0., 0., 1.); }`;

const rhino = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., 1.08, -.15), vec3(.5, .5, .85)), egg(q - vec3(0., 1.15, .58), vec3(.44, .5, .42)), .2); b = smin(b, egg(q - vec3(0., 1.12, -.72), vec3(.46, .5, .4)), .12);
  float l = min(leg(m, vec3(.27, .85, .62), vec3(.28, .45, .66), vec3(.27, .12, .62), .22, .145, .13), leg(m, vec3(.27, .85, -.72), vec3(.28, .45, -.74), vec3(.27, .12, -.72), .25, .15, .13)); b = smin(b, l, .1);
  // armour: the hide hangs in plates with deep folds between
  b += .05 * (exp(-pow((q.z - .28 - q.y * .1) * 16., 2.)) + exp(-pow((q.z + .5 + q.y * .06) * 16., 2.))) * smoothstep(.5, .8, q.y) + .035 * exp(-pow((q.y - .72) * 18., 2.));
  b = smin(b, cone(q, vec3(0., 1.18, .85), vec3(0., 1.02, 1.2), .33, .24), .1) + .025 * exp(-pow((q.z - .98) * 20., 2.));
  vec3 h = q - vec3(0., .98, 1.42); h.yz *= rot(-.3); vec3 n = vec3(abs(h.x), h.yz); b = smin(b, smin(egg(h, vec3(.21, .22, .3)), egg(h - vec3(0., -.05, .28), vec3(.15, .15, .17)), .1), .08);
  b = smin(b, max(egg(n - vec3(.15, .27, -.15), vec3(.065, .12, .045)), -egg(n - vec3(.155, .29, -.11), vec3(.04, .09, .035))), .02);
  V o = V(b * .85, 80.); o = pick(o, V(cone(h, vec3(0., .08, .3), vec3(0., .36, .42), .085, .012), 81.)); o = pick(o, V(ball(n, vec3(.175, .05, .1), .026), 82.));
  o = pick(o, V(smin(egg(q - vec3(-.05, 1.69, -.1), vec3(.045, .06, .09)), ball(q, vec3(-.05, 1.77, -.02), .04), .03), 91.)); // an egret along for the ride
  o = pick(o, V(cone(q, vec3(-.05, 1.77, .01), vec3(-.05, 1.755, .09), .012, .003), 92.));
  return o;
}
float relief(vec3 p, float id) { vec3 q = qA; if (id != 80.) return 0.; vec2 f = fract(q.zy * 13. + noise(q * 5.)) - .5; return smoothstep(.36, .1, length(f)) * .03 + fbm(q * 9.) * .05; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); if (id == 81.) return Skin(mix(hex(0x5a4c48), hex(0x9a8878), noise(p * 14.)), .3, 0., 0., 0.); if (id == 82.) return eye(); if (id == 91.) return Skin(hex(0xf2ece0), .2, 0., .05, 0.); if (id == 92.) return Skin(hex(0xe8a020), .3, 0., 0., 0.);
  vec3 c = mix(hex(0x443c40), hex(0x776c6a), fbm(qA * 3.)); return Skin(mix(c, hex(0x86684a), smoothstep(.75, .15, qA.y) * .75 + smoothstep(.55, .75, fbm(qA * 4. + 9.)) * .4), .18, 0., 0., 1.); }`;

const croc = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p); q.x += .12 * sin(q.z * 1.6) * smoothstep(.3, -1.5, q.z); vec3 m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., .25, .1), vec3(.33, .2, .85)), cone(q, vec3(0., .22, -.5), vec3(0., .1, -2.2), .2, .03), .15); b = smin(b, egg(q - vec3(0., .28, 1.), vec3(.22, .15, .34)), .12);
  float jaw = box(q - vec3(0., .3 + (q.z - 1.6) * .06, 1.62), vec3(mix(.17, .08, sat((q.z - 1.2) / .9)), .045, .5), .04), low = box(q - vec3(0., .15 - (q.z - 1.2) * .06, 1.6), vec3(mix(.16, .07, sat((q.z - 1.2) / .9)), .035, .48), .03); b = smin(b, min(jaw, low), .05);
  b = smin(b, egg(m - vec3(.1, .41, 1.1), vec3(.05, .055, .07)), .03); b = smin(b, egg(q - vec3(0., .37, 2.05), vec3(.05, .03, .06)), .03);
  float l = min(leg(m, vec3(.24, .22, .55), vec3(.46, .2, .62), vec3(.5, .05, .74), .1, .065, .05), leg(m, vec3(.22, .2, -.42), vec3(.46, .2, -.46), vec3(.5, .05, -.3), .11, .07, .05)); b = smin(b, l, .06);
  float sc = max(0., cos(q.z * 24.)) * (exp(-pow((m.x - .09) * 22., 2.)) + exp(-pow((m.x - .2) * 22., 2.)) * .6) * smoothstep(.2, .3, q.y + .12 * smoothstep(-.5, -2., q.z)) * smoothstep(1.05, .8, q.z); b -= sc * .055;
  V o = V(b * .75, 80.); float z = q.z * 15., tooth = max(length(vec2(fract(z) - .5, 0.)) / 15. - .017 + abs(q.y - .235) * .25, max(abs(m.x - mix(.155, .075, sat((q.z - 1.2) / .9))) - .012, max(abs(q.y - .235) - .06, max(1.25 - q.z, q.z - 2.08)))); o = pick(o, V(tooth * .7, 81.));
  return pick(o, V(ball(m, vec3(.13, .425, 1.13), .028), 82.));
}
float relief(vec3 p, float id) { vec3 q = qA; vec2 f = abs(fract(vec2(q.z * 13., q.x * 13. + q.y * 13.)) - .5); return id == 80. ? smoothstep(.5, .3, max(f.x, f.y)) * .014 + noise(q * 20.) * .01 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); if (id == 81.) return Skin(hex(0xe9dfc4), .5, 0., 0., 0.); if (id == 82.) return Skin(hex(0xd8a828), 1., 0., .15, 0.);
  vec3 c = mix(hex(0x4a5230), hex(0x7c7a48), fbm(qA * 5.)); c = mix(c, hex(0x2a2c20), step(.55, noise(vec3(qA.z * 5., 1., 2.))) * .5); return Skin(mix(hex(0xc8bc8c), c, max(smoothstep(.1, .2, qA.y), step(.3, abs(qA.x)))), .5, 0., 0., 1.); }`;

const monkey = /* glsl */ `
float ape(vec3 p, out V o) { vec3 m = vec3(abs(p.x), p.yz);
  float b = smin(egg(p - vec3(0., .34, 0.), vec3(.2, .27, .18)), egg(p - vec3(0., .55, .02), vec3(.15, .15, .13)), .1); b = smin(b, min(smin(cone(m, vec3(.12, .16, .02), vec3(.23, .3, .22), .1, .07), cone(m, vec3(.23, .3, .22), vec3(.17, .04, .26), .06, .04), .04), smin(cone(m, vec3(.15, .56, .02), vec3(.25, .36, .1), .06, .045), cone(m, vec3(.25, .36, .1), vec3(.05, .34, .27), .045, .035), .03)), .05);
  b -= .02 * noise(p * 34.); b = smin(b, egg(p - vec3(0., .78, .04), vec3(.13, .135, .125)) - .015 * noise(p * 40.), .05);
  o = V(b * .8, 80.); float fc = smin(egg(vec3(m.x - .035, p.y - .8, p.z - .12), vec3(.06, .06, .05)), egg(p - vec3(0., .735, .16), vec3(.055, .045, .05)), .03); fc = min(fc, egg(m - vec3(.14, .79, .03), vec3(.025, .045, .03))); o = pick(o, V(fc, 83.)); o = pick(o, V(ball(m, vec3(.04, .805, .165), .016), 82.)); return o.x; }
V map(vec3 p) { qA = p; V o = V((box(p - vec3(.05, .2, -.1), vec3(.82, .24, .34), .12) - .05 * noise(p * 4.) - .02 * noise(p * 13.)) * .8, 93.); V a;
  vec3 u = p - vec3(-.32, .44, .0); u.xz *= rot(-.45); ape(u / 1.02, a); a.x *= 1.02; o = pick(o, a); vec3 w = p - vec3(.45, .44, .02); w.xz *= rot(.55); ape(w / .68, a); a.x *= .68; o = pick(o, a);
  o = pick(o, V(smin(cone(p, vec3(-.5, .5, -.1), vec3(-.8, .3, .1), .035, .03), cone(p, vec3(-.8, .3, .1), vec3(-.86, -.02, .24), .03, .022), .05), 80.)); vec3 b = p - vec3(-.17, .82, .27); b.xy *= rot(.6); return pick(o, V(egg(b + vec3(0., b.x * b.x * 3., 0.), vec3(.1, .026, .026)), 94.)); }
float relief(vec3 p, float id) { return id == 80. ? noise(p * vec3(60., 26., 60.)) * .012 : noise(p * 16.) * .02; }
Skin skinAt(vec3 p, vec3 n, float id) { if (id == 80.) return Skin(mix(hex(0x6a4a30), hex(0xb08c60), noise(p * vec3(30., 12., 30.)) * .8 + .1), .12, 0., 0., 1.); if (id == 82.) return eye(); if (id == 83.) return Skin(hex(0xc08070), .25, 0., 0., 0.); if (id == 94.) return Skin(hex(0xe8c030), .3, 0., .1, 0.); return Skin(mix(mix(hex(0x8a7c78), hex(0xb4a494), fbm(p * 4.)), hex(0x66743e), smoothstep(.55, .75, fbm(p * 3. + 4.)) * .7), .1, 0., 0., 1.); }`;

/** A hill goat, head up or grazing; three coats. */
const goat = `uniform float coat; uniform float graze;\n${COMMON}` + /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = turned(p), m = vec3(abs(q.x), q.yz);
  float b = smin(egg(q - vec3(0., .64, .2), vec3(.17, .21, .25)), egg(q - vec3(0., .63, -.16), vec3(.19, .22, .3)), .12); b = smin(b, egg(m - vec3(.08, .66, -.36), vec3(.1, .16, .14)), .06);
  float l = min(leg(m, vec3(.1, .56, .3), vec3(.1, .3, .31), vec3(.1, .04, .3), .065, .034, .026), leg(m, vec3(.11, .58, -.36), vec3(.115, .32, -.44), vec3(.115, .04, -.39), .085, .036, .026)); b = smin(b, l, .05);
  vec3 hp = mix(vec3(0., 1.04, .6), vec3(0., .2, .74), graze); b = smin(b, cone(q, vec3(0., .72, .34), hp - vec3(0., .02, .05), .14, .075), .09);
  vec3 h = q - hp; h.yz *= rot(mix(-.4, -1.05, graze)); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h, vec3(.075, .085, .11)), cone(h, vec3(0., -.01, .06), vec3(0., -.035, .2), .062, .04), .04); b = smin(b, hd, .04);
  b = smin(b, egg((n - vec3(.12, -.02, -.04)) * mat3(.8, .6, 0., -.6, .8, 0., 0., 0., 1.), vec3(.085, .028, .042)), .02);
  b = smin(b, cone(q, vec3(0., .78, -.44), vec3(0., .9, -.54), .04, .018), .04); b = smin(b, cone(h, vec3(0., -.07, .14), vec3(0., -.21, .13), .026, .006), .02);
  V o = V(b * .85, 80.); o = pick(o, V(smin(cone(n, vec3(.035, .07, -.01), vec3(.06, .19, -.09), .024, .018), cone(n, vec3(.06, .19, -.09), vec3(.09, .23, -.2), .018, .006), .02), 81.));
  o = pick(o, V(ball(n, vec3(.066, .02, .055), .016), 82.)); o = pick(o, V(egg(h - vec3(0., -.03, .235), vec3(.024, .016, .014)), 83.)); return pick(o, V(box(m - vec3(.108, .03, q.z > 0. ? .3 : -.385), vec3(.026, .03, .032), .01), 84.));
}
float relief(vec3 p, float id) { return id == 80. ? hair(qA, 30., 70.) * .016 + noise(qA * 14.) * .012 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 81.) return horn(smoothstep(.75, 1.25, p.y)); if (id == 82.) return Skin(mix(hex(0xd8a030), hex(0x0c0808), step(noise(p * 90.), .55)), 1., 0., .1, 0.); if (id == 83.) return Skin(hex(0x4a2c2c), .5, 0., 0., 0.); if (id == 84.) return hoof(p);
  float f = fbm(q * 6.), low = smoothstep(.5, .3, q.y), front = smoothstep(.1, .24, q.z + (f - .5) * .3); vec3 c;
  if (coat < .5) { c = mix(hex(0x8a4a22), hex(0xb87038), f); c = mix(c, hex(0x2a1810), max(low * .8, smoothstep(.8, .86, q.y) * step(q.z, .3) * .7)); }
  else if (coat < 1.5) { c = mix(hex(0xe2d8c4), hex(0xf8f2e4), f); c = mix(c, hex(0x5a3018), front * step(.55, q.y) * .9); }
  else { c = mix(hex(0x1e1a1c), hex(0x3c3436), f); c = mix(c, hex(0xeae0d0), max(smoothstep(.55, .6, fbm(q * 3. + 4.)) * step(q.z, .25), low * .7)); }
  return Skin(c, .16, 0., 0., 1.); }`;
const goats = Object.fromEntries([0, 1, 2].flatMap((coat) => [0, 1].map((graze) => [`goat${coat}${graze ? "-graze" : ""}`, { sculpture: { key: "goat", map: `#define TURN ${(1.2).toFixed(2)}\n${goat}` }, values: { coat, graze }, room: [2, 2.1, .4], ppm: 112, ink: 0.85 } as Shot])));

export const ANIMALS: Record<string, Shot> = {
  ...goats,
  cow: make("cow", 1.15, cow, [3.2, 2.7, 0.6], 96), yak: make("yak", 1.1, yak, [3.6, 2.8, 0.6], 92), tiger: make("tiger", 1.15, tiger, [4, 2.2, 0.6], 92), deer: make("deer", 1.2, deer, [2.6, 3.1, 0.5], 88),
  elephant: make("elephant", 0.85, elephant, [5.6, 4.8, 0.9], 60), rhino: make("rhino", 1.05, rhino, [4, 2.8, 0.7], 86), croc: make("croc", 1.3, croc, [5.2, 1.6, 0.7], 70), monkey: make("monkey", 0, monkey, [2.4, 2, 0.5], 92),
};
