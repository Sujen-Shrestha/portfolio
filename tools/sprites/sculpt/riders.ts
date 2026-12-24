/** The gang from behind, on real machines. */
import * as THREE from "three";
import { DIRT, GANG, SCOOTER, WALKERS, type Kind, type Outfit } from "./gang";
import type { Sculpture, Shot, Values } from "./studio";

type V3 = [number, number, number];
type Pose = { armL?: V3; armR?: V3; footL?: V3; footR?: V3; tilt?: number; twist?: number; pitch?: number; shift?: number; rise?: number; head?: number; turnHead?: number; weapon?: number; wDir?: V3; fist?: number };
type Look = Outfit;
const BAR: Record<Kind, V3> = { sport: [0.375, 1.06, -0.45], classic: [0.42, 1.11, -0.42], scooter: [0.36, 1.07, -0.39], dirt: [0.42, 1.17, -0.4] }, PEG: Record<Kind, [number, number, number]> = { sport: [0.235, 0.47, 0.2], classic: [0.235, 0.47, 0.2], scooter: [0.17, 0.44, 0.0], dirt: [0.26, 0.5, 0.16] };

const SHARED = /* glsl */ `
uniform vec3 J[15]; uniform mat4 mT, mH, mB, mR; uniform float showBike, showMan, weapon;
#define PEL J[0]
vec3 qT, qH, qB;
float limbT(vec3 p, vec3 a, vec3 b) { return dot(p - a, normalize(b - a)); }
/** Creases: rings that bunch at a joint, broken up so no two match. */
float crease(vec3 p, vec3 a, vec3 b, float at, float reach) {
  float t = limbT(p, a, b); vec3 q = p * 9.;
  return sin((t + noise(q) * .045) * 150.) * exp(-abs(t - at) / reach) * noise(q * .8 + 5.);
}
float arm(vec3 p, vec3 s, vec3 e, vec3 h, float up, float low) { return smin(cone(p, s, e, up, up * .8), cone(p, e, h, up * .82, low), .03); }
float hand(vec3 p, vec3 e, vec3 h) { // a closed fist
  vec3 d = normalize(h - e); float a = egg(p - h - d * .02, vec3(.062, .055, .064));
  for (int i = 0; i < 4; i++) { float x = (float(i) - 1.5) * .021; a = smin(a, length(p - h - d * .035 - vec3(x * 1.25, .024, .024)) - .02, .012); }
  return a;
}
float boot(vec3 p, vec3 k, vec3 f) {
  vec3 q = (mR * vec4(p, 1.)).xyz - (mR * vec4(f, 1.)).xyz;
  float d = smin(cone(p, mix(k, f, .52), f, .068, .058), egg(q - vec3(0., -.045, -.07), vec3(.052, .048, .125)), .05);
  float sole = box(q - vec3(0., -.088, -.055), vec3(.05, .014, .135), .012);
  return min(d, sole);
}
V wheel(vec3 q, float r, float w) {
  float rad = length(q.yz), a = atan(q.y, q.z);
  float t = length(vec2(max(0., abs(rad - r + .062) - .012), max(0., abs(q.x) - w + .05))) - .05;
  float groove = smoothstep(.35, .6, abs(fract(a * 14. / 6.2832 * 2. + abs(q.x) * 5.) - .5) * 2.) * smoothstep(.03, .05, rad - r + .075);
  V o = V(t + (1. - groove) * .006 * smoothstep(w * .15, w * .2, abs(q.x)), 1.);
  float rim = max(abs(rad - r + .125) - .02, abs(q.x) - w * .62) - .004;
  float spoke = max(abs(sin(a * 2.5)) * rad - .02, max(abs(q.x) - .022, rad - r + .12));
  o = pick(o, V(min(rim, spoke), 2.));
  o = pick(o, V(tubeX(q, .05, w * .9), 3.));
  o = pick(o, V(max(tubeX(q + vec3(.085, 0., 0.), .125, .004), -tubeX(q + vec3(.085, 0., 0.), .07, .01)), 3.)); // brake disc
  return o;
}
`;

/** Materials: 1 rubber 2 rim 3 steel 4 paint 5 black plastic 6 seat 7 tail lamp 8 plate 9 indicator 10 mirror glass 11 engine | 20 jacket 21 trousers 22 boots 23 gloves 24 skin 25 headgear 26 hair 27 trim | 30 weapon wood 31 weapon steel 32 weapon cloth */
const SPORT = /* glsl */ `
V bike(vec3 p) {
  vec3 q = qB = (mB * vec4(p, 1.)).xyz; float far = box(q - vec3(0., .7, 0.), vec3(.56, .78, 1.15), .05); if (far > .25) return V(far, 0.);
  vec3 m = vec3(abs(q.x), q.yz); // both sides at once
  V o = wheel(q - vec3(0., .35, .6), .35, .1);
  o = pick(o, wheel(q - vec3(0., .35, -.7), .35, .07));
  // swingarm, chain run, shock
  o = pick(o, V(min(cone(m, vec3(.135, .35, .62), vec3(.12, .44, .05), .026, .036), box(m - vec3(.135, .35, .63), vec3(.018, .035, .06), .01)), 3.));
  o = pick(o, V(box(q - vec3(-.12, .43, .33), vec3(.012, .035, .27), .01), 5.));
  // engine, frame, pegs
  o = pick(o, V(box(q - vec3(0., .43, -.12), vec3(.19, .15, .2), .05) + .006 * step(.5, fract(q.y * 28.)), 11.));
  o = pick(o, V(tubeX(q - vec3(0., .4, -.06), .1, .215) - .01, 11.));
  o = pick(o, V(cap(m, vec3(.17, .4, .16), vec3(.29, .385, .16), .014), 5.));
  // exhaust: header, then a fat can on the right
  float can = cone(q, vec3(.2, .44, .34), vec3(.255, .6, .8), .052, .066), mouth = cone(q, vec3(.255, .6, .74), vec3(.262, .62, .86), .044, .044);
  o = pick(o, V(min(cap(q, vec3(.14, .3, -.1), vec3(.2, .44, .34), .03), smax(can, dot(q - vec3(.255, .6, .8), normalize(vec3(.055, .16, .46))), .01)), 3.));
  o = pick(o, V(max(mouth, .02 - length((q - vec3(.262, .62, .86)).xy)), 5.));
  // tank, tail and side panels, drawn out to a sharp end
  float tank = egg(q - vec3(0., .92, -.2), vec3(.19, .165, .33));
  float tail = smax(box(vec3(q.x / mix(1., .5, sat((q.z - .25) / .62)), q.y - .82 - (q.z - .2) * .16, q.z - .5), vec3(.17, .075, .36), .045), -box(q - vec3(0., .72, .72), vec3(.055, .055, .3), .02), .02) * .55;
  float side = box(vec3(m.x - .165 + (m.z - .1) * .12, m.y - .7 - m.z * .2, m.z - .16), vec3(.022, .1, .2), .02);
  float cowl = smax(egg(q - vec3(0., .98, -.62), vec3(.25, .24, .24)), q.z + .5, .03);
  o = pick(o, V(min(min(tank, tail), min(side, cowl)), 4.));
  // seat, hugger, undertray
  o = pick(o, V(smin(box(q - vec3(0., .885, .2), vec3(.15, .035, .2), .035), box(q - vec3(0., .955, .53), vec3(.105, .028, .17), .028), .06), 6.));
  o = pick(o, V(min(max(abs(length(q.yz - vec2(.35, .6)) - .385) - .008, max(abs(q.x) - .085, .12 - (q.y - .35))), box(q - vec3(0., .72, .83), vec3(.035, .11, .02), .015)), 5.));
  // lamps and plate
  o = pick(o, V(smin(box(vec3(q.x, q.y - .865 + abs(q.x) * .22, q.z - .855), vec3(.085, .026, .022), .014), 9., .01), 7.));
  o = pick(o, V(cap(m, vec3(.05, .79, .84), vec3(.165, .795, .84), .008), 5.));
  o = pick(o, V(egg(m - vec3(.19, .795, .845), vec3(.036, .02, .022)), 9.));
  o = pick(o, V(box(vec3(q.x, (q.yz - vec2(.625, .865)) * rot(-.18)), vec3(.1, .066, .005), .008), 8.));
  // bars, levers, mirrors
  o = pick(o, V(cap(m, vec3(.1, 1.03, -.5), vec3(.43, 1.05, -.44), .015), 3.));
  o = pick(o, V(cap(m, vec3(.3, 1.045, -.46), vec3(.43, 1.05, -.44), .026), 5.));
  o = pick(o, V(cap(m, vec3(.26, 1.06, -.5), vec3(.47, 1.33, -.52), .011), 5.));
  vec3 g = m - vec3(.49, 1.36, -.52);
  o = pick(o, V(egg(g, vec3(.092, .058, .04)), 5.));
  o = pick(o, V(egg(g - vec3(0., 0., .022), vec3(.08, .047, .024)), 10.));
  // screen
  o = pick(o, V(max(abs(egg(q - vec3(0., 1.12, -.66), vec3(.2, .22, .2))) - .004, max(q.z + .56, 1.1 - q.y)), 10.));
  return o;
}`;

const CLASSIC = /* glsl */ `
V bike(vec3 p) {
  vec3 q = qB = (mB * vec4(p, 1.)).xyz; float far = box(q - vec3(0., .7, 0.), vec3(.6, .78, 1.15), .05); if (far > .25) return V(far, 0.);
  vec3 m = vec3(abs(q.x), q.yz);
  V o = wheel(q - vec3(0., .35, .6), .35, .1);
  o = pick(o, wheel(q - vec3(0., .35, -.72), .35, .07));
  o = pick(o, V(min(cap(m, vec3(.13, .35, .62), vec3(.12, .42, .02), .024), cap(m, vec3(.155, .4, .58), vec3(.15, .78, .42), .014)), 3.));
  float a = atan(q.z - .6, q.y - .35);
  o = pick(o, V(cone(m, vec3(.155, .47, .555), vec3(.15, .72, .445), .034, .034) + .007 * step(.5, fract(q.y * 26.)), 3.)); // sprung shocks
  o = pick(o, V(box(q - vec3(0., .43, -.12), vec3(.18, .17, .19), .05) + .007 * step(.5, fract(q.y * 26.)), 11.));
  o = pick(o, V(tubeX(q - vec3(0., .38, -.06), .11, .21) - .012, 3.));
  o = pick(o, V(cap(m, vec3(.17, .36, .16), vec3(.31, .355, .16), .015), 5.));
  // long twin pipes, cut like a fishtail
  o = pick(o, V(smax(cone(m, vec3(.2, .3, -.1), vec3(.245, .335, .92), .038, .062), q.z - .9, .008), 3.));
  o = pick(o, V(tubeZ(m - vec3(.245, .336, .89), .043, .016), 5.));
  // tank and deep mudguard with its rolled edge
  float rr = length(q.yz - vec2(.35, .6)), guard = max(abs(rr - .405) - .008, max(abs(q.x) - .125 + (rr - .4) * .5, -.3 - a * sign(1.) + 0.)), cut = max(guard, .02 - (q.y - .35) - (q.z - .6) * .02);
  o = pick(o, V(min(cut, egg(q - vec3(0., .93, -.22), vec3(.2, .17, .34))), 4.));
  o = pick(o, V(box(m - vec3(.165, .64, .2), vec3(.03, .11, .13), .03), 4.));
  o = pick(o, V(smin(box(q - vec3(0., .885, .16), vec3(.165, .04, .2), .04), box(q - vec3(0., .915, .52), vec3(.13, .04, .18), .035), .05), 6.));
  o = pick(o, V(min(cap(m, vec3(.14, .87, .3), vec3(.13, .93, .74), .011), cap(m, vec3(.13, .93, .74), vec3(0., .94, .78), .011)), 3.)); // grab rail
  // round lamp in a chrome shell
  o = pick(o, V(tubeZ(q - vec3(0., .795, .87), .058, .03) - .008, 3.));
  o = pick(o, V(egg(q - vec3(0., .795, .905), vec3(.052, .052, .024)), 7.));
  o = pick(o, V(cap(m, vec3(.05, .77, .86), vec3(.17, .77, .86), .01), 3.));
  o = pick(o, V(egg(m - vec3(.195, .77, .865), vec3(.034, .034, .03)), 9.));
  o = pick(o, V(box(vec3(q.x, (q.yz - vec2(.615, .945)) * rot(-.2)), vec3(.105, .068, .005), .008), 8.));
  o = pick(o, V(cap(m, vec3(.06, 1.02, -.5), vec3(.3, 1.12, -.5), .015), 3.));
  o = pick(o, V(cap(m, vec3(.3, 1.12, -.5), vec3(.47, 1.08, -.4), .016), 3.));
  o = pick(o, V(cap(m, vec3(.36, 1.105, -.46), vec3(.47, 1.08, -.4), .027), 5.));
  o = pick(o, V(cap(m, vec3(.33, 1.12, -.5), vec3(.47, 1.36, -.52), .009), 3.));
  vec3 g = m - vec3(.48, 1.39, -.52);
  o = pick(o, V(tubeZ(g, .066, .012) - .008, 3.));
  o = pick(o, V(tubeZ(g - vec3(0., 0., .02), .058, .005), 10.));
  return o;
}`;

/** The rider, but for what each one wears on the head and back. */
const MAN = /* glsl */ `
V man(vec3 p) {
  vec3 q = qT = (mT * vec4(p, 1.)).xyz; qH = (mH * vec4(p, 1.)).xyz;
  vec3 f = vec3(q.x / BULK, q.y, q.z * 1.32);
  // back: waist, ribs, shoulder blades, and the slope up to the neck
  float t = smin(egg(f - vec3(0., .09, 0.), vec3(.15, .15, .15)), egg(f - vec3(0., .32, .0), vec3(.19, .22, .165)), .1);
  t = smin(t, cap(f, vec3(-.15, .47, -.01), vec3(.15, .47, -.01), .075), .1);
  t = smin(t, egg(vec3(abs(f.x) - .09, f.y - .37, f.z - .1), vec3(.085, .12, .06)), .07);
  t += .012 * exp(-f.x * f.x * 900.) * smoothstep(.1, .2, f.y) * step(0., f.z); // spine
  t *= .78;
  float ar = ARM, up = min(arm(p, J[1], J[2], J[3], .073 * ar, .043 * ar), arm(p, J[4], J[5], J[6], .073 * ar, .043 * ar));
  V o = V(9., 0.);
  #ifdef BARE
    vec3 bl = mix(J[1], J[2], .55), br = mix(J[4], J[5], .55), fl = mix(J[2], J[3], .28), fr = mix(J[5], J[6], .28);
    up = smin(up, min(ball(p, J[1], .084 * ar), ball(p, J[4], .084 * ar)), .05); // delts
    up = smin(up, min(ball(p, bl + vec3(0., .012, .02), .064 * ar), ball(p, br + vec3(0., .012, .02), .064 * ar)), .05);
    up = smin(up, min(ball(p, fl, .058 * ar), ball(p, fr, .058 * ar)), .05);
    o = pick(o, V(min(up, cone(q, vec3(0., .46, -.02), vec3(0., .62, -.03), .085, .066)), 24.));
    float torn = noise(q * 38.) * .02;
    o = pick(o, V(max(t - .014, max(abs(f.x) - .2 - torn, .0 - q.y)), 20.));
    o = pick(o, V(min(cone(p, mix(J[2], J[3], .72), mix(J[2], J[3], .95), .068, .064), cone(p, mix(J[5], J[6], .72), mix(J[5], J[6], .95), .068, .064)), 27.)); // cuffs
    o = pick(o, V(min(hand(p, J[2], J[3]), hand(p, J[5], J[6])), 24.));
  #else
    o = pick(o, V(smin(t, up, .055), 20.));
    float hem = max(abs(q.y - .015) - .03, length(vec2(q.x / BULK, q.z * 1.25)) - .158) * .8; // ribbed waistband
    o = pick(o, V(hem, 27.));
    o = pick(o, V(cone(q, vec3(0., .5, -.02), vec3(0., .575, -.03), .088, .078), 27.)); // collar
    o = pick(o, V(cone(q, vec3(0., .5, -.02), vec3(0., .66, -.04), .06, .06), 24.));
    float cuff = min(cone(p, mix(J[2], J[3], .74), mix(J[2], J[3], .97), .05, .054), cone(p, mix(J[5], J[6], .74), mix(J[5], J[6], .97), .05, .054));
    o = pick(o, V(smin(cuff, min(hand(p, J[2], J[3]), hand(p, J[5], J[6])), .02), 23.));
  #endif
  // seat of the trousers, thighs and calves
  float seat = min(ball(q, vec3(-.068 * BULK, -.005, .015), .125), ball(q, vec3(.068 * BULK, -.005, .015), .125));
  float l = smin(cone(p, J[7], J[8], .107 * LEG, .074 * LEG), cone(p, J[8], J[9], .074 * LEG, .052), .05), r = smin(cone(p, J[10], J[11], .107 * LEG, .074 * LEG), cone(p, J[11], J[12], .074 * LEG, .052), .05);
  o = pick(o, V(smin(smin(seat, l, .06), r, .09), 21.));
  o = pick(o, V(min(boot(p, J[8], J[9]), boot(p, J[11], J[12])), 22.));
  #ifdef FUR
    if (o.y == 20. || o.y == 21. || o.y == 27.) { o.x = (o.x - .06 * noise(vec3(p.x * 30., p.y * 8., p.z * 30.))) * .7; o.y = 20.; }
  #endif
  return o;
}
V arms(vec3 p) {
  if (weapon < .5) return V(9., 0.);
  vec3 a = J[13], b = J[14], d = normalize(b - a); float t = dot(p - a, d);
  if (weapon < 1.5) return V(cone(p, a, b, .021, .027) + .0025 * sin(t * 46.) * smoothstep(.8, 1., sin(t * 24.)), 30.);
  if (weapon < 2.5) { // chain links, hanging in a curve
    float s = clamp(t, 0., length(b - a)); float past = max(-t, t - length(b - a)); if (past > .02) return V(past, 31.); vec3 q = p - a - d * s; q.y += sin(s / length(b - a) * 3.14) * .1;
    float k = fract(s / .062) - .5, w = mod(floor(s / .062), 2.); vec3 n1 = normalize(cross(d, vec3(0., 0., 1.))), n2 = cross(d, n1);
    vec2 e = vec2(dot(q, n1), dot(q, n2)); if (w > .5) e = e.yx;
    return V((length(vec2(length(vec2(k * .062, e.x)) - .03, e.y)) - .0105) * .6, 31.);
  }
  float r = mix(.05, .026, sat(t / .6)) + .006 * sin(atan(dot(p - a, vec3(0., 0., 1.)), dot(p - a, vec3(d.y, -d.x, 0.))) * 6. + t * 14.);
  V o = V(max(length(p - a - d * t) - r, abs(t - .4) - .3) * .7, 32.);
  return pick(o, pick(V(cap(p, a, b, .009), 31.), V(cone(p, a - d * .02, a + d * .1, .02, .017), 30.)));
}`;

const LAST = /* glsl */ `
V map(vec3 p) {
  V o = V(9., 0.);
  if (showBike > .5) o = pick(o, bike(p));
  if (showMan > .5) { float far = length(p - (inverse(mT) * vec4(0., .3, 0., 1.)).xyz) - 1.5; if (far > .3) o = pick(o, V(far, 0.)); else { o = pick(o, man(p)); o = pick(o, head(p)); o = pick(o, arms(p)); } }
  return o;
}
float cloth(vec3 p) { // where the sleeve and trouser leg gather
  return max(max(crease(p, J[1], J[2], .3, .09), crease(p, J[4], J[5], .3, .09)), max(crease(p, J[2], J[3], .03, .1), crease(p, J[5], J[6], .03, .1)));
}
float denim(vec3 p) { float a = max(crease(p, J[7], J[8], .02, .1), crease(p, J[10], J[11], .02, .1)); return a + max(max(crease(p, J[7], J[8], .38, .1), crease(p, J[10], J[11], .38, .1)), max(crease(p, J[8], J[9], .06, .1), crease(p, J[11], J[12], .06, .1))); }
float relief(vec3 p, float id) {
  if (id == 20.) { vec3 q = (mT * vec4(p, 1.)).xyz; return cloth(p) * .006 + (fbm(vec3(q.x * 5., q.y * 16. + abs(q.x) * 14., q.z * 4.)) - .5) * .026 * smoothstep(.5, .1, q.y); }
  if (id == 21.) return denim(p) * .007 + noise(p * 24.) * .004;
  if (id == 22.) return noise(p * 40.) * .003;
  if (id == 24.) return noise(p * 14.) * .006;
  if (id == 26.) { vec3 q = (mH * vec4(p, 1.)).xyz; return sin(q.x * 190. + noise(q * 18.) * 7.) * .0035; }
  if (id == 6.) return noise(p * 60.) * .002;
  return noise(p * 30.) * .002;
}
float seam(float x) { return line(x, .006); }
Skin basics(vec3 p, vec3 n, float id) {
  float grime = fbm(p * 7.), low = smoothstep(.55, .1, qB.y);
  if (id == 1.) return Skin(mix(hex(0x2c2930), hex(0x6d5c50), grime * .5), .18, 0., 0., 0.);
  if (id == 2.) return Skin(hex(0x5a5a64), .6, .35, 0., 0.);
  if (id == 3.) return Skin(mix(hex(0xc9ccd6), hex(0x7d6a5c), grime * .55 * (.4 + low)), .85, .72, 0., 0.);
  if (id == 5.) return Skin(hex(0x2b2830), .45, .05, 0., 0.);
  if (id == 6.) { float s = seam(abs(qB.x) - .1) * step(0., n.y); return Skin(mix(hex(0x2c2628), hex(0x8a7a6a), s * .6), .4, 0., 0., 1.); }
  if (id == 7.) { float cells = .8 + .2 * step(.25, abs(fract(qB.x * 40.) - .5)); return Skin(hex(0xe01a1c) * cells * 1.2, .8, 0., .35, 0.); }
  if (id == 8.) { // a red private plate in white figures, small enough to be only a suggestion of them
    vec2 u = vec2(qB.x, qB.y - PLATE); float edge = step(.092, abs(u.x)) + step(.057, abs(u.y)); vec2 c = vec2(u.x / .034, (u.y - .002) / .05);
    vec2 f = fract(c + .5) - .5; float ch = step(abs(c.y), 1.) * step(abs(c.x), 2.45) * step(.5, noise(vec3(floor(c * vec2(3.2, 3.6)) * 3.7, 2.))) * step(abs(f.x), .36) * step(.1, abs(f.y));
    return Skin(mix(hex(0xb51a22), hex(0xf4efe4), sat(edge + ch)), .4, 0., .06, 0.);
  }
  if (id == 9.) return Skin(hex(0xe88a1a) * 1.2, .8, 0., .2, 0.);
  if (id == 10.) return Skin(hex(0x9fb6cc), .95, .8, 0., 0.);
  if (id == 11.) return Skin(mix(hex(0x77747c), hex(0x4a4038), grime), .5, .3, 0., 0.);
  if (id == 24.) return Skin(mix(SKIN, SKIN * vec3(.72, .5, .45), smoothstep(.45, .75, grime) * .5), .38, 0., 0., 1.);
  if (id == 30.) return Skin(mix(hex(0xc68b45), hex(0x7a4a1e), noise(p * vec3(60., 60., 60.)) * .7), .4, 0., 0., 0.);
  if (id == 31.) return Skin(hex(0xb8bcc8), .85, .7, 0., 0.);
  if (id == 32.) return Skin(hex(0x23263a), .35, 0., 0., 0.);
  return Skin(vec3(1., 0., 1.), 0., 0., 0., 0.);
}
`;

const LOOKS: Record<string, Look> = {
  player: {
    bulk: 1, bike: "sport", ppm: 150,
    defs: `#define BULK 1.\n#define ARM 1.\n#define LEG 1.\n#define SKIN hex(0xc98a5c)`,
    skins: /* glsl */ `
V head(vec3 p) {
  vec3 q = qH;
  float h = smin(egg(q - vec3(0., .02, 0.), vec3(.148, .16, .178)), egg(q - vec3(0., -.07, -.05), vec3(.128, .1, .14)), .07);
  h = smax(h, -(q.y + .135), .03);
  V o = V(h - .006 * line(q.y + .055 - q.z * .25, .012), 25.);
  o = pick(o, V(box(vec3(q.x, (q.yz - vec2(.115, .1)) * rot(.5)), vec3(.06, .012, .055), .01), 5.)); // vent
  o = pick(o, V(cone(q, vec3(0., -.13, 0.), vec3(0., -.19, .02), .115, .1), 27.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  float grime = fbm(p * 7.); map(p);
  if (id == 4.) { // red paint, a white flash and gold pinstripe
    float s = qB.y - .82 - (qB.z - .2) * .16; vec3 c = hex(0xc4161f);
    c = mix(c, hex(0xf1ece2), step(abs(s + .012), .017)); c = mix(c, hex(0xf0a020), step(abs(s + .035), .0055));
    if (qB.z < 0.) c = mix(hex(0xc4161f), hex(0xf1ece2), step(abs(qB.x), .03));
    return Skin(mix(c, hex(0x7a5a4a), smoothstep(.55, .8, grime) * .35), .9, .06, 0., 0.);
  }
  if (id == 20.) { // navy racing jacket, worn at the seams
    vec3 q = qT; vec3 c = hex(0x1f3f86);
    float sl = min(min(cone(p, J[1], J[2], .09, .08), cone(p, J[2], J[3], .08, .07)), min(cone(p, J[4], J[5], .09, .08), cone(p, J[5], J[6], .08, .07)));
    bool right = distance(p, J[5]) < distance(p, J[2]); vec3 s = right ? J[4] : J[1], e = right ? J[5] : J[2], hd = right ? J[6] : J[3];
    float ta = limbT(p, s, e), tf = limbT(p, e, hd); bool fore = tf > 0. && distance(p, hd) < distance(e, hd) + .02;
    float hole = abs(q.x) - .185 - .05 * smoothstep(.3, .1, q.y); bool sleeve = hole > 0. && q.y > .0;
    if (sleeve) { float t = fore ? tf + .33 : ta; c = hex(0xb9242a);
      c = mix(c, hex(0xf0a63a), step(abs(t - .12), .022)); c = mix(c, hex(0x1f3f86), step(abs(t - .2), .034)); c = mix(c, hex(0xefe6d2), step(abs(t - .2), .008));
      c = mix(c, hex(0xf0a63a), step(abs(t - .44), .016)); c = mix(c, hex(0x1f3f86), step(.5, t)); }
    else {
      if (q.y > .36 + abs(q.x) * .25) c = hex(0xb9242a); // yoke
      c = mix(c, hex(0xefe6d2), step(abs(q.y - .352 - abs(q.x) * .25), .0085));
      float d = length((q.xy - vec2(0., .235)) * vec2(1., 1.)); // a sun on the back, sixteen rays
      float ray = step(.0, sin(atan(q.x, q.y - .235) * 12.)); c = mix(c, hex(0xf0a63a), step(d, .062) + ray * step(d, .092) * step(.07, d)); c = mix(c, hex(0xb9242a), step(d, .03));
      c = mix(c, c * .45, max(max(seam(abs(q.x) - .135) * step(q.y, .34), seam(q.y - .09)), line(hole, .009)));
    }
    c = mix(c, hex(0x8b8494), smoothstep(.6, .85, fbm(p * 13.)) * .3);
    return Skin(c, .42, 0., 0., 1.);
  }
  if (id == 21.) { vec3 c = mix(hex(0x34507e), hex(0x8196b4), smoothstep(.4, .75, fbm(p * 9.)) * .55 + .12 * noise(p * 90.)); vec3 q = qT;
    vec2 u = vec2(abs(q.x) - .078, q.y + .02); float pk = abs(max(abs(u.x) - .046, abs(u.y) - .05)); c = mix(c, hex(0xa07a4e), line(pk, .004) * step(.0, q.z) * .5); c = mix(c, c * .4, seam(q.x) * step(0., q.z)); return Skin(c, .1, 0., 0., 1.); }
  if (id == 22.) return Skin(mix(hex(0x6a4228), hex(0x3a2418), grime), .5, 0., 0., 1.);
  if (id == 23.) return Skin(hex(0x33272a), .4, 0., 0., 1.);
  if (id == 25.) { vec3 q = qH; vec3 c = hex(0xc4161f);
    c = mix(c, hex(0xf1ece2), step(abs(q.x), .03) * step(-.03, q.y)); c = mix(c, hex(0x1f3f86), step(abs(abs(q.x) - .04), .0055) * step(-.03, q.y));
    c = mix(c, hex(0x221d28), step(abs(q.y + .055 - q.z * .25), .008));
    vec2 u = (q.xy - vec2(.082, .06)) * rot(.7); c = mix(c, hex(0xe8b98a), step(max(abs(u.x) - .042, abs(u.y) - .013), 0.)); // the plaster
    vec2 v = (q.xy - vec2(.082, .06)) * rot(-.85); c = mix(c, hex(0xdca878), step(max(abs(v.x) - .042, abs(v.y) - .013), 0.));
    return Skin(mix(c, hex(0x5a3a38), smoothstep(.62, .8, fbm(q * 16.)) * .4), .92, .05, 0., 0.); }
  if (id == 27.) { return Skin(mix(hex(0x221f33), hex(0x3b3752), step(.5, fract(qT.x * 60.))), .15, 0., 0., 0.); }
  return basics(p, n, id);
}`,
  },
  dai: {
    bulk: 1.16, bike: "classic", ppm: 124,
    defs: `#define BULK 1.16\n#define ARM 1.22\n#define LEG 1.08\n#define BARE\n#define SKIN hex(0xb5723f)`,
    skins: /* glsl */ `
V head(vec3 p) {
  vec3 q = qH; float w = noise(q * 26.) * .012;
  V o = V(egg(q - vec3(0., .0, -.01), vec3(.112, .15, .135)), 24.);
  o = pick(o, V(egg(vec3(abs(q.x) - .118, q.y + .02, q.z + .01), vec3(.018, .036, .026)), 24.));
  float hr = smin(egg(q - vec3(0., .035, .015), vec3(.127, .14, .146)), cone(q, vec3(0., -.02, .07), vec3(0., -.2, .1), .1, .062), .06);
  hr = smin(hr, min(cone(q, vec3(-.05, -.1, .1), vec3(-.065, -.27, .12), .04, .012), cone(q, vec3(.045, -.1, .1), vec3(.075, -.25, .12), .04, .012)), .03);
  o = pick(o, V((hr - w) * .8, 26.));
  float band = max(abs(egg(q - vec3(0., .035, .012), vec3(.137, .15, .155))) - .007, abs(q.y - .045 - q.z * .12) - .036);
  o = pick(o, V(band, 25.));
  o = pick(o, V(egg(q - vec3(.012, .055, .172), vec3(.03, .022, .018)), 25.)); // the knot and its tails
  o = pick(o, V(min(box((q - vec3(.05, .0, .18)) * mat3(.86,-.5,0.,.5,.86,0.,0.,0.,1.), vec3(.017, .062, .005), .004), box((q - vec3(-.018, -.015, .182)) * mat3(.97,.24,0.,-.24,.97,0.,0.,0.,1.), vec3(.015, .07, .005), .004)), 25.));
  o = pick(o, V(min(cone(vec3(abs(q.x), q.yz), vec3(.07, -.055, -.13), vec3(.155, -.045, -.1), .02, .012), cone(vec3(abs(q.x), q.yz), vec3(.155, -.045, -.1), vec3(.175, .0, -.09), .012, .003)), 26.)); // moustache, seen past the cheeks
  o = pick(o, V(length(vec2(length((vec3(abs(q.x) - .125, q.y + .075, q.z + .005)).xy) - .019, q.z + .005)) - .0045, 31.)); // earrings
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  float grime = fbm(p * 7.); map(p);
  if (id == 4.) { vec3 c = hex(0xc4501a); float s = abs(qB.x); c = mix(c, hex(0xf0c060), step(abs(s - .07), .006) + step(abs(s - .055), .003)); return Skin(mix(c, hex(0x5a4438), smoothstep(.5, .8, grime) * .5), .8, .05, 0., 0.); }
  if (id == 20.) { // an army vest, mended more often than washed
    vec3 q = qT, c = mix(hex(0x5e5233), hex(0x3c3a26), smoothstep(.35, .7, grime)); c = mix(c, hex(0x857850), smoothstep(.55, .8, fbm(p * 19.)) * .45);
    vec2 a = (q.xy - vec2(-.095, .16)) * rot(.15), b = (q.xy - vec2(.115, .1)) * rot(-.2), e = (q.xy - vec2(.12, .4)) * rot(.1);
    float pa = max(abs(a.x), abs(a.y)) - .042, pb = max(abs(b.x) - .036, abs(b.y) - .045), pe = max(abs(e.x) - .036, abs(e.y) - .028);
    c = mix(c, mix(hex(0xa23428), hex(0xd8b060), step(.5, fract(a.x * 42.)) * step(.5, fract(a.y * 42.))), step(pa, 0.)); c = mix(c, hex(0x6a3f7c), step(pb, 0.)); c = mix(c, hex(0xc98f35), step(pe, 0.));
    float st = step(.45, fract((q.x + q.y) * 75.)); c = mix(c, hex(0xe8d8b0), st * (line(pa - .005, .005) + line(pb - .005, .005) + line(pe - .005, .005)));
    // the leader's flame, painted by hand
    vec2 u = (q.xy - vec2(0., .29)) / vec2(.085, .115); float fl = length(vec2(u.x + sin(u.y * 5. + 1.) * .18, u.y * .85 + .1)) + max(0., u.y) * abs(sin(u.x * 7.)) * .7;
    c = mix(c, hex(0xc8281c), step(fl, .85)); c = mix(c, hex(0xf08a1e), step(fl, .6)); c = mix(c, hex(0xffd45a), step(fl, .33));
    c = mix(c, c * .4, max(seam(q.y - .435 + abs(q.x) * .12), seam(q.y - .055)));
    return Skin(c, .16, 0., 0., 1.);
  }
  if (id == 21.) { vec3 c = mix(hex(0x2f3340), hex(0x5d6474), smoothstep(.4, .8, fbm(p * 9.)) * .6 + .1 * noise(p * 90.)); vec3 q = qT;
    vec2 u = vec2(abs(q.x) - .086, q.y + .02); c = mix(c, hex(0x8a7048), line(abs(max(abs(u.x) - .048, abs(u.y) - .05)), .004) * step(0., q.z) * .45); c = mix(c, c * .4, seam(q.x) * step(0., q.z)); return Skin(c, .1, 0., 0., 1.); }
  if (id == 22.) return Skin(mix(hex(0x3a3032), hex(0x5c4838), grime), .5, 0., 0., 1.);
  if (id == 25.) { vec3 q = qH; float a = atan(q.x, q.z); vec3 c = hex(0x8e2a2c); vec2 f = fract(vec2(a * 5.5, (q.y - q.z * .12) * 28.)) - .5; c = mix(c, hex(0xe6cfae), step(abs(abs(f.x) + abs(f.y) - .3), .075)); return Skin(c, .1, 0., 0., 0.); }
  if (id == 26.) return Skin(mix(hex(0x1d171c), hex(0x4a3a38), pow(noise(vec3(qH.x * 70., qH.y * 5., qH.z * 9.)), 3.)), .62, 0., 0., 1.);
  if (id == 27.) { bool right = distance(p, J[6]) < distance(p, J[3]); vec3 e = right ? J[5] : J[2], h = right ? J[6] : J[3]; float t = limbT(p, e, h) / distance(e, h); vec3 u = cross(normalize(h - e), vec3(0., 0., 1.)); float a = atan(dot(p - e, u), p.z - mix(e, h, t).z);
    float stud = step(length(vec2(fract(a * 2.2) - .5, (t - .835) * 7.)), .3); return Skin(mix(hex(0x4a2c1c), hex(0xe0d8c8), stud), mix(.45, .9, stud), stud * .5, 0., 0.); }
  return basics(p, n, id);
}`,
  },
};
Object.assign(LOOKS, GANG);
export const SCULPTED = Object.keys(LOOKS);
Object.assign(LOOKS, WALKERS);

const sculptures = new Map<string, Sculpture>();
const sculptureOf = (name: string): Sculpture => {
  let s = sculptures.get(name);
  if (!s) { const l = LOOKS[name]; sculptures.set(name, (s = { key: name, map: [l.defs + `\n#define PLATE ${{ sport: ".625", classic: ".615", scooter: ".55", dirt: ".76" }[l.bike]}` + (l.fur ? "\n#define FUR" : ""), SHARED, { sport: SPORT, classic: CLASSIC, scooter: SCOOTER, dirt: DIRT }[l.bike].replace(/  return o;\n}\s*$/, `  ${l.more ?? ""}\n  return o;\n}`), MAN, l.skins.slice(0, l.skins.indexOf("Skin skinAt")), LAST, l.skins.slice(l.skins.indexOf("Skin skinAt"))].join("\n") })); }
  return s;
};

const v = (a: V3) => new THREE.Vector3(...a);
const frame = (p: V3, r: V3) => new THREE.Matrix4().compose(v(p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), v([1, 1, 1]));
/** Two bones from a to b, bending toward a pole; a reach too far is cut to the length of the limb. */
function bend(a: THREE.Vector3, b: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3) {
  const d = b.clone().sub(a), far = Math.min(d.length(), (l1 + l2) * 0.995), dir = d.normalize(), end = a.clone().addScaledVector(dir, far);
  const x = (far * far + l1 * l1 - l2 * l2) / (2 * far), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
  return { mid: a.clone().addScaledVector(dir, x).addScaledVector(side, h), end };
}

/** Work out every joint of a rider in a pose, in a root frame that may itself be tipped over. */
function posed(look: Look, root: THREE.Matrix4, pose: Pose, bike: THREE.Matrix4 | null, man = true): Values {
  const b = look.bulk, hips = v([pose.shift ?? 0, 0.985 + (pose.rise ?? 0), 0.27]);
  const T = new THREE.Matrix4().compose(hips, new THREE.Quaternion().setFromEuler(new THREE.Euler(pose.pitch ?? -0.42, pose.twist ?? 0, pose.tilt ?? 0, "ZYX")), v([1, 1, 1]));
  const inT = (p: V3) => v(p).applyMatrix4(T);
  const H = T.clone().multiply(frame([0, 0.7, -0.045], [0.34, pose.turnHead ?? 0, pose.head ?? 0]));
  const bar = BAR[look.bike], peg = PEG[look.bike];
  const J: THREE.Vector3[] = [hips];
  let hr = v([0, 0, 0]), er = hr;
  for (const s of [-1, 1]) {
    const sh = inT([s * 0.185 * b, 0.47, -0.01]), want = (s < 0 ? pose.armL : pose.armR) ?? ([s * bar[0], bar[1], bar[2]] as V3);
    const { mid, end } = bend(sh, v(want), 0.33, 0.31, v([s * 0.75, -0.7, 0.35]));
    J.push(sh, mid, end);
    if (s > 0) { hr = end; er = mid; }
  }
  for (const s of [-1, 1]) {
    const hip = inT([s * 0.095 * b, 0, 0]), foot = (s < 0 ? pose.footL : pose.footR) ?? ([s * peg[0], peg[1], peg[2]] as V3);
    const { mid, end } = bend(hip, v(foot), 0.45, 0.43, v([s * 0.62, 0.35, -1]));
    J.push(hip, mid, end);
  }
  void er;
  const d = v(pose.wDir ?? [0, 1, 0]).normalize(), long = [0, 1.0, 0.92, 0.86][pose.weapon ?? 0];
  J.push(hr.clone().addScaledVector(d, -0.14), hr.clone().addScaledVector(d, long));
  for (const j of J) j.applyMatrix4(root);
  const inv = (m: THREE.Matrix4) => new Float32Array(root.clone().multiply(m).invert().elements), I = new THREE.Matrix4();
  return { J: J.flatMap((j) => j.toArray()), mT: inv(T), mH: inv(H), mR: inv(I), mB: new Float32Array((bike ?? I).clone().invert().elements), showBike: bike ? 1 : 0, showMan: man ? 1 : 0, weapon: pose.weapon ?? 0 };
}

export function sculptPoses(name: string): Record<string, Shot> {
  const look = LOOKS[name], out: Record<string, Shot> = {}, I = new THREE.Matrix4();
  const put = (pose: string, values: Values) => { out[pose] = { sculpture: sculptureOf(name), values, room: [4.6, 3.6, 0.7], ppm: pose === "front" ? 60 : look.ppm }; };
  const ride = (angle: number, p: Pose = {}) => { const m = frame([0, 0, 0], [0, 0, angle]); return posed(look, m, p, m); };
  const alone = (at: V3, r: V3, p: Pose) => posed(look, frame(at, r), p, null);
  const bikeAt = (at: V3, r: V3) => posed(look, I, {}, frame(at, r), false);

  // Leaning, the rider hangs off toward the corner, the inside knee out.
  for (const n of [-2, -1, 0, 1, 2]) put(`lean${n}`, ride(-n * 0.24, { tilt: -n * 0.1, shift: n * 0.045, head: n * 0.15, turnHead: -n * 0.12 }));
  put("stagger", ride(0.24, { armR: [0.62, 1.7, 0.1], tilt: 0.4, head: 0.4, shift: -0.05, pitch: -0.1 }));
  /** A blow in five drawings: each keeps its three keys, and the two in between are worked out. */
  const mixed = (a: Pose, b: Pose): Pose => {
    const p: Record<string, unknown> = { ...a, ...b }, rest: Pose = { armR: BAR[look.bike], footR: PEG[look.bike], pitch: -0.42 };
    for (const k of Object.keys(p) as (keyof Pose)[]) { if (k === "weapon") continue; const x = a[k] ?? rest[k] ?? 0, y = b[k] ?? rest[k] ?? 0; p[k] = Array.isArray(x) && Array.isArray(y) ? x.map((n, i) => (n + y[i]) / 2) : ((x as number) + (y as number)) / 2; }
    return p as Pose;
  };
  const blow = (kind: string, keys: [number, Pose][]) => keys.forEach(([angle, p], i) => { put(`${kind}-${i}`, ride(angle, p)); const next = keys[i + 1]; if (next) put(`${kind}-${i}h`, ride((angle + next[0]) / 2, mixed(p, next[1]))); });
  const flail: Pose = { armL: [-0.75, 1.75, 0.1], armR: [0.75, 1.6, 0.2], footL: [-0.5, 0.35, 0.3], footR: [0.45, 0.25, -0.1], pitch: -0.1 };
  blow("punch", [[0.1, { armR: [0.42, 1.4, 0.5], twist: -0.6, tilt: 0.12, head: -0.1, turnHead: -0.5, pitch: -0.3 }], [-0.02, { armR: [0.78, 1.55, 0.2], twist: 0.05, tilt: -0.18, turnHead: -0.6, pitch: -0.25 }], [-0.12, { armR: [1.5, 1.55, -0.1], twist: 0.5, tilt: -0.42, shift: 0.07, turnHead: -0.7, pitch: -0.25 }]]);
  blow("kick", [[0.1, { footR: [0.42, 0.95, -0.12], tilt: 0.2, turnHead: -0.5 }], [0.16, { footR: [0.78, 0.98, 0.02], tilt: 0.34, head: -0.2, turnHead: -0.7, shift: -0.03 }], [0.2, { footR: [1.6, 1.08, 0.05], tilt: 0.5, head: -0.35, turnHead: -0.7, shift: -0.06 }]]);
  put("tumble-0", alone([-0.6, 0.45, 0], [0, 0, -1.0], flail));
  put("tumble-1", alone([0.2, 1.9, 0], [0.2, 0.3, -2.7], flail));
  put("tumble-2", alone([0.8, 0.5, 0], [0.2, 0.2, 1.5], flail));
  put("tumble-3", alone([0.8, 0.06, 0.1], [-0.2, 0.1, 1.35], { armL: [-0.65, 1.3, 0.3], armR: [0.7, 1.3, 0.3], footL: [-0.3, 0.1, 0.2], footR: [0.3, 0.1, 0.2], pitch: -0.05 }));
  const run = (L: V3, R: V3, l: V3, r: V3, twist: number, up: number) => alone([0, up, -0.27], [-0.1, 0, 0], { armL: L, armR: R, footL: l, footR: r, twist, pitch: -0.2 });
  put("run-0", run([-0.36, 1.3, -0.2], [0.36, 1.1, 0.6], [-0.1, 0.12, 0.62], [0.12, 0.45, -0.1], 0.3, 0));
  put("run-1", run([-0.38, 1.15, 0.1], [0.38, 1.15, 0.3], [-0.11, 0.5, 0.66], [0.11, 0.1, 0.25], 0, 0.05));
  put("run-2", run([-0.36, 1.1, 0.6], [0.36, 1.3, -0.2], [-0.12, 0.45, -0.1], [0.1, 0.12, 0.62], -0.3, 0));
  put("run-3", run([-0.38, 1.15, 0.3], [0.38, 1.15, 0.1], [-0.11, 0.1, 0.25], [0.11, 0.5, 0.66], 0, 0.05));
  put("caught", alone([0, 0, 0], [0, 0, 0], { armL: [-0.42, 2.2, 0.1], armR: [0.42, 2.2, 0.1], footL: [-0.16, 0.1, 0.27], footR: [0.16, 0.1, 0.27], head: 0.12, pitch: -0.04 }));
  const by = (tip: number, p: Pose) => posed(look, I, p, frame([0, 0, 0], [0, 0, tip]));
  put("start-0", by(0.1, { shift: -0.12, rise: 0.12, footL: [-0.42, 0.1, 0.25], footR: [0.32, 0.72, 0.4], tilt: 0.05 }));
  put("start-1", by(0.03, { shift: -0.02, rise: 0.04, footL: [-0.4, 0.1, 0.25], footR: [0.32, 0.3, 0.25], tilt: -0.1, head: 0.1 }));
  put("cheer-0", ride(0.03, { armR: [0.45, 2.3, 0.1], tilt: 0.05, head: -0.1, pitch: -0.2 }));
  put("cheer-1", ride(-0.03, { armR: [0.55, 2.15, 0.12], armL: [-0.5, 2.25, 0.1], tilt: -0.05, head: 0.1, pitch: -0.12 }));
  put("bike-0", bikeAt([0.45, 0.2, 0.1], [0, 0.55, 1.4]));
  put("bike-1", bikeAt([0, 0.5, 0], [0.9, 0.5, 0.5]));
  put("bike-2", bikeAt([0.4, 1.3, 0], [0.4, 0.9, 2.4]));
  put("bike-3", bikeAt([-0.5, 0.9, 0], [-0.5, 1.1, -1.2]));
  ["lathi", "chain", "umbrella"].forEach((w, i) => {
    const weapon = i + 1;
    blow(w, [[0.12, { armR: [0.35, 1.95, 0.35], weapon, wDir: [-0.7, 0.62, 0.3], twist: -0.5, tilt: 0.14, turnHead: -0.4, pitch: -0.2 }], [0, { armR: [0.72, 1.95, 0.1], weapon, wDir: [0.5, 0.86, 0.05], tilt: -0.12, turnHead: -0.6, pitch: -0.2 }], [-0.14, { armR: [1.3, 1.4, 0], weapon, wDir: [0.9, -0.42, 0.1], twist: 0.45, tilt: -0.4, shift: 0.05, turnHead: -0.7, pitch: -0.25 }]]);
  });
  if (name !== "player") put("front", posed(look, frame([0, 0, 0], [0, Math.PI, 0]), {}, frame([0, 0, 0], [0, Math.PI, 0])));
  return out;
}

/** Someone on foot: strolling, or leaping clear. */
export function walkerPoses(): Record<string, Shot> {
  const out: Record<string, Shot> = {};
  for (const [name, look] of Object.entries(WALKERS)) {
    const put = (to: string, root: THREE.Matrix4, p: Pose) => { out[to] = { sculpture: sculptureOf(name), values: posed(look, root, p, null), room: [3.4, 3.2, 0.7], ppm: look.ppm }; };
    put(name, frame([0, -0.02, -0.27], [0, 0.25, 0]), { armL: [-0.32, 0.95, 0.05], armR: [0.32, 0.98, 0.5], footL: [-0.1, 0.1, 0.48], footR: [0.1, 0.12, 0.08], pitch: -0.04 });
    put(`${name}-jump`, frame([0, 0.12, -0.27], [0, 0, 0.3]), { armL: [-0.75, 1.9, 0.1], armR: [0.75, 1.75, 0.2], footL: [-0.5, 0.25, 0.3], footR: [0.42, 0.4, 0.0], pitch: -0.05, head: -0.15 });
  }
  return out;
}
