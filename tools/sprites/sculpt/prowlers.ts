/** The ones that come after you: street dogs, a tiger, and a rhino in a temper. Each has a gallop of four drawings, and dogs and tigers a leap. */
import { BEASTLY, rhinoWith } from "./animals";
import type { Shot } from "./studio";

const COMMON = `uniform float facing; uniform float coat; uniform vec4 legs; uniform vec4 pose; // swing of each leg; pitch, bend of the lifted feet, mouth, crouch\n#define TURN facing\n${BEASTLY}` + /* glsl */ `
vec3 swung(vec3 from, float a, float l) { return from + l * vec3(0., -cos(a), sin(a)); }
/** A leg that swings from the shoulder or hip and bends once on the way down. */
float limb(vec3 p, vec3 top, float a, float bend, float l1, float l2, vec3 r) { vec3 k = swung(top, a, l1), f = swung(k, a + bend, l2); float d = smin(cone(p, top, k, r.x, r.y), cone(p, k, f, r.y, r.z), r.y * .7); return smin(d, egg(p - f - vec3(0., .0, r.z * .7), vec3(r.z * 1.25, r.z, r.z * 1.8)), r.z * .6); }
vec3 posed(vec3 p, float mid) { vec3 q = turned(p); q.y += pose.w; q.y -= mid; q.yz *= rot(pose.x); q.y += mid; return q; }
`;

const dog = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = posed(p, .55), m = vec3(abs(q.x), q.yz); float arch = .05 * (legs.z - legs.x) * exp(-q.z * q.z * 20.);
  vec3 s = q - vec3(0., arch, 0.);
  float b = smin(egg(s - vec3(0., .565, .17), vec3(.125, .165, .23)), egg(s - vec3(0., .615, -.13), vec3(.092, .105, .25)), .1); b = smin(b, egg(q - vec3(0., .6, -.31), vec3(.108, .125, .15)), .08);
  b = smin(b, cone(q, vec3(0., .64, .28), vec3(0., .83, .47), .105, .075), .08);
  float l = min(limb(q, vec3(.085, .54, .24), legs.x, -pose.y * step(legs.x, .4), .22, .27, vec3(.062, .034, .026)), limb(q, vec3(-.085, .54, .24), legs.y, -pose.y * step(legs.y, .4), .22, .27, vec3(.062, .034, .026)));
  l = min(l, min(limb(q, vec3(.08, .58, -.32), legs.z + .3, -.75, .25, .3, vec3(.085, .04, .026)), limb(q, vec3(-.08, .58, -.32), legs.w + .3, -.75, .25, .3, vec3(.085, .04, .026)))); b = smin(b, l, .05);
  vec3 h = q - vec3(0., .89, .53); h.yz *= rot(pose.x * -.6 + .1); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h, vec3(.083, .08, .1)), cone(h, vec3(0., -.015, .06), vec3(0., -.028, .19), .05, .034), .04); hd = smin(hd, egg(n - vec3(.05, -.03, .03), vec3(.045, .045, .05)), .03);
  vec3 j = h - vec3(0., -.045, .03); j.yz *= rot(pose.z * -.75); hd = smin(hd, cone(j, vec3(0., 0., 0.), vec3(0., -.008, .135), .036, .021), .012); b = smin(b, hd, .05);
  vec3 e = n - vec3(.058, .1, -.03); e.xy *= rot(-.3); if (coat > 1.5) { e = n - vec3(.09, .035, .0); e.xy *= rot(-2.5); } b = smin(b, max(egg(e, vec3(.036, .075, .022)), -egg(e - vec3(0., -.005, .018), vec3(.02, .05, .012))), .018);
  float t = smin(cone(q, vec3(0., .67, -.42), vec3(.0, .83, -.56), .034, .036), cone(q, vec3(0., .83, -.56), vec3(.05, .94, -.45), .036, .022), .04); b = smin(b, t, .03);
  V o = V(b, 80.); o = pick(o, V(ball(h, vec3(0., -.012, .222), .019), 82.)); o = pick(o, V(ball(n, vec3(.043, .024, .078), .0135), 82.));
  if (pose.z > .2) { o = pick(o, V(egg(j - vec3(0., .022, .09), vec3(.019, .008, .065)), 83.)); vec3 i = vec3(abs(h.x) - .022, h.y + .062, h.z - .17); o = pick(o, V(cone(i, vec3(0.), vec3(0., -.03, 0.), .008, .002), 81.)); vec3 u = vec3(abs(j.x) - .016, j.y - .018, j.z - .125); o = pick(o, V(cone(u, vec3(0.), vec3(0., .025, 0.), .007, .002), 81.)); }
  return o;
}
float relief(vec3 p, float id) { return id == 80. ? hair(qA, 34., 80.) * .013 + noise(qA * 16.) * .012 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 81.) return Skin(hex(0xf4ecd8), .6, 0., .1, 0.); if (id == 82.) return eye(); if (id == 83.) return Skin(hex(0xd8586a), .7, 0., .05, 0.);
  vec3 h = q - vec3(0., .89, .53); float f = fbm(q * 7.), muzzle = smoothstep(.09, .13, h.z) * step(-.12, h.y), under = smoothstep(.52, .44, q.y + abs(q.x) * .3); vec3 c;
  if (coat < .5) { c = mix(hex(0xa8642c), hex(0xd0924c), f); c = mix(c, hex(0xf0dfc0), max(under * .75, smoothstep(.36, .46, q.z + (f - .5) * .16) * smoothstep(.84, .7, q.y) * .75)); c = mix(c, hex(0x3a261c), muzzle * .85); }
  else if (coat < 1.5) { c = mix(hex(0x1c181c), hex(0x3c3436), f); c = mix(c, hex(0xb8743a), max(under * .8, muzzle * step(h.y, .0) * .8)); }
  else { c = mix(hex(0xe4d8c4), hex(0xf6eedc), f); c = mix(c, mix(hex(0x5a3a26), hex(0x84583a), f), smoothstep(.5, .54, fbm(q * 3.4 + 2.)) * step(.42, q.y)); c = mix(c, hex(0x5a3a26), step(.03, abs(h.x)) * step(-.03, h.y) * step(-.12, h.z) * step(h.z, .06) * step(.8, q.y)); }
  c = mix(c, hex(0x5c1c22), step(.2, pose.z) * step(.075, h.z) * step(h.z, .2) * step(h.y, -.05) * step(-.075, h.y) * step(abs(h.x), .024));
  return Skin(c, .2, 0., 0., 1.); }`;

const tiger = /* glsl */ `
V map(vec3 p) {
  vec3 q = qA = posed(p, .85), m = vec3(abs(q.x), q.yz); vec3 s = q - vec3(0., .07 * (legs.z - legs.x) * exp(-q.z * q.z * 7.), 0.);
  float b = smin(egg(s - vec3(0., .86, -.12), vec3(.2, .23, .62)), egg(q - vec3(0., .9, .46), vec3(.22, .28, .32)), .15); b = smin(b, egg(m - vec3(.1, .88, -.62), vec3(.14, .25, .24)), .1);
  b = smin(b, cone(q, vec3(0., .98, .6), vec3(0., 1.06, .95), .2, .16), .1);
  float l = min(limb(q, vec3(.13, .82, .48), legs.x, -pose.y * step(legs.x, .4), .36, .38, vec3(.125, .08, .066)), limb(q, vec3(-.13, .82, .48), legs.y, -pose.y * step(legs.y, .4), .36, .38, vec3(.125, .08, .066)));
  l = min(l, min(limb(q, vec3(.13, .84, -.64), legs.z + .3, -.7, .38, .44, vec3(.155, .085, .064)), limb(q, vec3(-.13, .84, -.64), legs.w + .3, -.7, .38, .44, vec3(.155, .085, .064)))); b = smin(b, l, .08);
  vec3 h = (q - vec3(0., 1.1, 1.14)) / 1.25; h.yz *= rot(-pose.x * .7); h.xz *= rot(.35); vec3 n = vec3(abs(h.x), h.yz);
  float hd = smin(egg(h, vec3(.18, .165, .17)), egg(h - vec3(0., -.03, .15), vec3(.1, .065, .1)), .06); hd = smin(hd, egg(n - vec3(.12, -.06, .02), vec3(.09, .1, .08)), .05); vec3 j = h - vec3(0., -.075, .06); j.yz *= rot(pose.z * -.6); hd = smin(hd, egg(j - vec3(0., -.02, .07), vec3(.075, .038, .1)), .015);
  hd = smin(hd, max(length((n - vec3(.12, .15, -.03)) * vec3(1., 1., 2.)) - .065, -length(n - vec3(.125, .16, .03)) + .05), .02); b = smin(b, hd, .06);
  float t = smin(cone(q, vec3(0., .98, -.82), vec3(0., .95, -1.2), .055, .045), cone(q, vec3(0., .95, -1.2), vec3(.05, 1.16, -1.55), .045, .035), .05);
  V o = V(smin(b, t, .05), 80.); o = pick(o, V(egg(h - vec3(0., .005, .245), vec3(.036, .024, .02)), 83.)); o = pick(o, V(ball(n, vec3(.073, .035, .145), .022), 82.));
  if (pose.z > .2) { o = pick(o, V(cone(n, vec3(.045, -.075, .2), vec3(.043, -.14, .205), .014, .003), 84.)); o = pick(o, V(cone(vec3(abs(j.x), j.yz), vec3(.038, .01, .14), vec3(.037, .055, .145), .012, .003), 84.)); o = pick(o, V(egg(j - vec3(0., .012, .08), vec3(.04, .012, .075)), 85.)); }
  return o;
}
float relief(vec3 p, float id) { return id == 80. ? noise(qA * vec3(60., 60., 24.)) * .008 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { map(p); vec3 q = qA;
  if (id == 82.) return Skin(mix(hex(0xe8b020), hex(0x0c0808), step(noise(p * 90.), .3)), 1., 0., .3, 0.); if (id == 83. || id == 85.) return Skin(hex(0xc05a60), .5, 0., 0., 0.); if (id == 84.) return Skin(hex(0xf6eed8), .6, 0., .1, 0.);
  vec3 c = mix(hex(0xc8661c), hex(0xe08e34), fbm(q * 5.)); vec3 h = (q - vec3(0., 1.1, 1.14)) / 1.25; h.yz *= rot(-pose.x * .7); h.xz *= rot(.35);
  if (length(h) < .3) { c = mix(c, hex(0xf0e4d0), max(smoothstep(-.02, -.07, h.y), smoothstep(.03, .02, length((vec2(abs(h.x), h.y) - vec2(.075, .085)) * vec2(.7, 1.3))))); float s = sin(atan(h.y + .02, abs(h.x)) * 9. + noise(q * 9.) * 2. + length(h.xy) * 22.); c = mix(c, hex(0x17100f), step(.45, s) * step(.1, length(h.xy + vec2(0., .02)))); c = mix(c, hex(0x5c1c22), step(.2, pose.z) * step(.12, h.z) * step(h.y, -.075) * step(-.13, h.y) * step(abs(h.x), .06)); }
  else { float legy = smoothstep(.62, .5, q.y); c = mix(c, hex(0xf0e4d0), smoothstep(.74, .64, q.y + abs(q.x) * .3) * .7);
    float s = mix(sin(q.z * 36. + (noise(q * vec3(5., 4., 5.)) - .5) * 9. + abs(q.y - .95) * 7.), sin((q.y + q.z) * 30. + noise(q * 8.) * 4.), legy); c = mix(c, hex(0x17100f), smoothstep(.42, .55, s) * (1. - .5 * legy)); }
  return Skin(c, .22, 0., 0., 1.); }`;

const rhino = rhinoWith(/* glsl */ `float l = min(limb(q, vec3(.27, .85, .6), legs.x, -pose.y * step(legs.x, .1), .36, .36, vec3(.22, .15, .13)), limb(q, vec3(-.27, .85, .6), legs.y, -pose.y * step(legs.y, .1), .36, .36, vec3(.22, .15, .13))); l = min(l, min(limb(q, vec3(.27, .87, -.72), legs.z + .15, -.35, .37, .37, vec3(.25, .155, .13)), limb(q, vec3(-.27, .87, -.72), legs.w + .15, -.35, .37, .37, vec3(.25, .155, .13))));`).replaceAll("qA = turned(p)", "qA = posed(p, 1.)").split("\n").filter((l) => !/V\(.*9[12]\.\)/.test(l)).join("\n");

type Move = { legs: number[]; pose: number[]; facing: number };
/** A gallop: stretched out, landing, gathered up, and pushing off. */
const GALLOP = [[1.0, 0.75, -1.05, -0.8], [0.25, -0.15, -0.35, 0.1], [-0.75, -0.95, 0.75, 0.95], [0.1, 0.55, 0.2, -0.3]], PITCH = [-0.02, -0.09, 0, 0.09];
const beast = (key: string, map: string, room: [number, number, number], ppm: number, { legs, pose, facing }: Move, coat = 0): Shot => ({ sculpture: { key, map: COMMON + map }, values: { legs, pose, facing, coat }, room, ppm, ink: 0.85 });
const run = (k: number, reach: number, facing: number, mouth: number, crouch: number): Move => ({ legs: GALLOP[k].map((v) => v * reach), pose: [PITCH[k], 1.1, mouth, crouch], facing });

const dogs = Object.fromEntries([0, 1, 2].flatMap((coat) => {
  const at = (m: Move) => beast("dog", dog, [2, 1.7, 0.4], 128, m, coat);
  return [
    [`dog${coat}/stand`, at({ legs: [0.02, -0.04, 0.05, -0.02], pose: [0, 0.05, 0, 0], facing: 1.15 })],
    [`dog${coat}/lie`, at({ legs: [1.45, 1.35, 1.35, 1.2], pose: [0.04, 0.1, 0, 0.4], facing: 1.3 })],
    [`dog${coat}/bark`, at({ legs: [0.3, 0.2, -0.05, -0.12], pose: [-0.08, 0.05, 0.75, 0.03], facing: 1.05 })],
    ...[0, 1, 2, 3].map((k) => [`dog${coat}/run-${k}`, at(run(k, 0.95, 2.2, k % 2 ? 0.6 : 0.25, 0.04))]),
    [`dog${coat}/leap`, at({ legs: [1.35, 1.1, -0.9, -0.7], pose: [0.3, 0.3, 0.9, 0], facing: 1.75 })],
  ] as [string, Shot][];
}));
const tigers = Object.fromEntries([
  ...[0, 1, 2, 3].map((k) => [`tiger/run-${k}`, beast("tiger-run", tiger, [4, 2.4, 0.6], 96, run(k, 0.9, 2.15, 0.3, 0.05))]),
  [`tiger/leap`, beast("tiger-run", tiger, [4, 2.8, 0.7], 96, { legs: [1.45, 1.15, -0.9, -0.65], pose: [0.3, 0.3, 0.95, 0], facing: 1.6 })],
] as [string, Shot][]);
const rhinos = Object.fromEntries([0, 1, 2, 3].map((k) => [`rhino/run-${k}`, beast("rhino-run", rhino, [3.4, 3, 0.7], 100, run(k, 0.55, 0.32, 0, 0.02))] as [string, Shot]));

/** Kept on the sheets of the maps they live in. */
export const PROWLERS: Record<string, Record<string, Shot>> = { kathmandu: dogs, chitwan: { ...dogs, ...tigers, ...rhinos } };
