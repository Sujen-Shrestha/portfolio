/** The view from the saddle: bars, levers, clocks, tank and a phone, with everything that moves left blank for the game to draw. */
import type { Shot } from "./studio";

/** Laid out in the drawing's own units, a hundred to a metre: 1200 across, from 140 above its top edge to 260 at the foot. */
const map = /* glsl */ `
vec3 flatOn(vec3 p) { float c = cos(.2), s = sin(.2); return vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); } // square to the eye, so it lines up with what is drawn over it
vec2 at(float x, float y) { return vec2(x / 100. - 6., 2.6 - y / 100.); }
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
/** A flat shape given thickness, with its edge rounded over. */
float slab(float d, float z, float h, float r) { vec2 w = vec2(d + r, abs(z) - h + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
float ringZ(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
/** A rod bent in one smooth curve from a to c. */
float bend(vec3 p, vec3 a, vec3 b, vec3 c, float r0, float r1) { float d = 1e3; vec3 u = a; for (int i = 1; i <= 14; i++) { float t = float(i) / 14.; vec3 v = mix(mix(a, b, t), mix(b, c, t), t); d = min(d, cap(p, u, v, mix(r0, r1, t))); u = v; } return d; }
vec3 phone(vec3 q) { vec3 c = q - vec3(at(950., 160.), .28); c.xy *= rot(.0873); return c; }
float shell(vec2 p) { return rbox(vec2(p.x * (1. + .035 * (1.38 - p.y)), p.y - 1.38), vec2(2.45, 1.06), .42); }
V map(vec3 p) {
  vec3 q = flatOn(p), m = vec3(-abs(q.x), q.yz); V o;
  // mirrors and their arms
  vec2 mc = at(150., -72.); o = V(slab(rbox(m.xy - mc, vec2(.8, .52), .36), m.z + .1, .12, .09), 100.);
  o = pick(o, V(bend(m, vec3(at(240., 52.), -.12), vec3(at(212., -2.), -.16), vec3(at(156., -34.), -.16), .052, .042), 101.));
  o = pick(o, V(tubeY(m - vec3(at(240., 44.), -.12), .085, .07), 102.));
  // the bar, clamped to the cluster
  o = pick(o, V(bend(m, vec3(at(440., 100.), -.1), vec3(at(335., 98.), -.05), vec3(at(236., 64.), 0.), .115, .112), 101.));
  vec3 g = m - vec3(at(118., 65.), .02); g.xy *= rot(.07); float ribs = abs(fract(g.x * 8.5) - .5);
  o = pick(o, V(slab(length(g.yz) - .2 - .022 * smoothstep(.12, .3, ribs) - .03 * smoothstep(.72, .86, g.x), g.x, .87, .05), 103.));
  o = pick(o, V(slab(length(g.yz) - .235, g.x + .93, .075, .03), 101.));
  // lever, with its ball end, in front of the grip and beyond it
  o = pick(o, V(min(bend(m, vec3(at(240., 42.), -.12), vec3(at(130., -2.), 0.), vec3(at(38., 42.), .06), .066, .044), ball(m, vec3(at(36., 43.), .06), .078)), 102.));
  o = pick(o, V(bend(m, vec3(at(424., 152.), -.15), vec3(at(318., 148.), -.1), vec3(at(256., 78.), -.05), .034, .034), 104.));
  // switches
  vec3 s = m - vec3(at(232., 63.), .08); o = pick(o, V(box(s, vec3(.265, .275, .22), .08), 105.));
  o = pick(o, V(tubeZ(s - vec3(-.1, .1, .23), .07, .04) - .012, 106.)); o = pick(o, V(box(s - vec3(.1, .1, .23), vec3(.09, .06, .05), .025), 102.)); o = pick(o, V(box(s - vec3(0., -.11, .22), vec3(.17, .055, .05), .03), 104.));
  // indicators
  vec3 b = m - vec3(at(291., 41.), .02); o = pick(o, V(slab(rbox(b.xy, vec2(.3, .205), .15), b.z, .13, .08), 104.)); o = pick(o, V(cap(b, vec3(0., -.15, -.05), vec3(-.03, -.42, -.05), .045), 104.));
  o = pick(o, V(slab(rbox(b.xy, vec2(.245, .15), .12), b.z - .12, .06, .05) - .008 * cos(b.y * 80.), 107.));
  // tank
  o = pick(o, V(egg(q - vec3(0., -.75, -.7), vec3(2.95, 1.32, 1.)), 108.));
  // cluster
  float sh = shell(q.xy), body = slab(sh, q.z, .24, .1); body = max(body, -slab(sh + .12, q.z - .25, .07, .02)); o = pick(o, V(body, 109.));
  vec3 d = q; d.x = abs(d.x) - 1.42; d.y -= 1.38; float r = length(d.xy);
  o = pick(o, V(slab(r - .86, d.z - .2, .1, .04), 105.)); // cup
  o = pick(o, V(min(ringZ(d - vec3(0., 0., .32), .82, .062), ringZ(d - vec3(0., 0., .27), .885, .035)), 101.));
  o = pick(o, V(slab(r - .8, d.z - .27, .045, .01), 110.));
  vec3 l = q - vec3(at(600., 117.), .2); float bez = slab(rbox(l.xy, vec2(.56, .59), .1), l.z, .1, .04); bez = max(bez, -slab(rbox(l.xy, vec2(.5, .53), .04), l.z - .1, .05, .01)); o = pick(o, V(bez, 104.)); o = pick(o, V(box(l - vec3(0., 0., .03), vec3(.52, .55, .02), .01), 111.));
  for (int i = 0; i < 4; i++) { vec3 k = q - vec3(at(i == 0 ? 556. : i == 1 ? 585. : i == 2 ? 615. : 644., 40.), .2); o = pick(o, V(ringZ(k - vec3(0., 0., .02), .105, .02), 101.)); o = pick(o, V(egg(k, vec3(.095, .095, .05)), 112.)); }
  vec3 k = vec3(abs(q.x) - 2.26, abs(q.y - 1.36) - .84, q.z - .21); o = pick(o, V(max(egg(k, vec3(.07, .07, .045)), -box(vec3((k.xy) * rot(.6), k.z - .05), vec3(.08, .011, .03), .003)), 102.));
  // key and tassel
  vec3 y = q - vec3(at(600., 201.), .24); o = pick(o, V(slab(length(y.xy) - .13, y.z, .08, .03), 101.)); o = pick(o, V(box(y - vec3(0., -.06, .14), vec3(.032, .13, .07), .015), 113.));
  o = pick(o, V(min(ball(y, vec3(0., -.22, .14), .05), cone(y, vec3(0., -.26, .13), vec3(.01, -.5, .13), .05, .1) - .008 * sin(atan(y.x, y.z - .13) * 16.)), 114.));
  // phone, in a holder clamped to the bar: collar and bolt, ball joint, arm, back plate, two sprung jaws and two feet
  vec3 f = phone(q), h = vec3(abs(f.x), f.yz); o = pick(o, V(cone(q, vec3(at(868., 93.), -.07), vec3(at(894., 86.), -.05), .175, .175), 105.)); o = pick(o, V(tubeZ(q - vec3(at(881., 89.), .12), .06, .05) - .01, 101.));
  o = pick(o, V(cap(q, vec3(at(884., 98.), -.02), vec3(at(918., 130.), -.02), .085), 105.)); o = pick(o, V(ball(q, vec3(at(897., 107.), .02), .125), 101.)); o = pick(o, V(box(f - vec3(0., 0., .02), vec3(.62, .4, .08), .04), 105.));
  o = pick(o, V(slab(rbox(f.xy, vec2(.88, .47), .12), f.z - .16, .075, .035), 115.)); o = pick(o, V(slab(rbox(f.xy, vec2(.835, .425), .08), f.z - .235, .008, .003), 116.));
  o = pick(o, V(min(box(f - vec3(.42, .475, .16), vec3(.12, .02, .03), .01), box(f - vec3(.14, .475, .16), vec3(.07, .02, .03), .01)), 102.));
  o = pick(o, V(box(h - vec3(.93, 0., .12), vec3(.05, .24, .16), .03), 105.)); o = pick(o, V(box(h - vec3(.9, 0., .265), vec3(.055, .2, .035), .025), 117.));
  o = pick(o, V(box(h - vec3(.46, -.52, .12), vec3(.12, .045, .16), .03), 105.)); o = pick(o, V(box(h - vec3(.46, -.49, .265), vec3(.1, .05, .035), .025), 117.));
  return o;
}
float relief(vec3 p, float id) { return id == 109. || id == 105. ? noise(p * 46.) * .003 : id == 103. || id == 104. ? noise(p * 60.) * .006 : 0.; }
Skin skinAt(vec3 p, vec3 n, float id) { vec3 q = flatOn(p);
  if (id == 101.) return Skin(hex(0xc4cad8) * (.86 + .14 * noise(p * vec3(6., 40., 6.))), .9, .82, 0., 0.);
  if (id == 102.) return Skin(hex(0xa9b0c0), .7, .55, 0., 0.);
  if (id == 100.) return Skin(hex(0x2c2834), .75, .15, 0., 0.);
  if (id == 103.) return Skin(mix(hex(0x1c1920), hex(0x322c36), noise(p * 9.)), .3, 0., 0., 1.);
  if (id == 104.) return Skin(hex(0x1e1a22), .35, 0., 0., 1.);
  if (id == 105.) return Skin(hex(0x332d3c), .4, .1, 0., 1.);
  if (id == 106.) return Skin(q.x > 0. ? hex(0xd8262a) : hex(0xe8a820), .7, 0., .08, 0.);
  if (id == 107.) return Skin(hex(0xb8540e) * (.8 + .3 * sin(q.y * 80.)), .9, 0., .05, 0.);
  if (id == 108.) { vec2 u = q.xy; float edge = length((u - vec2(0., -.75)) / vec2(2.95, 1.32)); vec3 c = hex(0xb8161e); c = mix(c, hex(0xf4e6c8), step(abs(edge - .872), .014)); c = mix(c, hex(0xf0a81c), step(abs(edge - .91), .02)); return Skin(c, .92, .06, 0., 0.); }
  if (id == 109.) { float d = shell(q.xy); vec3 c = hex(0x2c2634); c = mix(c, hex(0xe8a424), step(abs(d + .19), .012)); vec2 z = q.xy - vec2(0., 1.38); return Skin(mix(c, hex(0x4a4254), smoothstep(-.02, -.06, d) * step(-.1, d) * .5), .45, 0., 0., 1.); }
  if (id == 110.) { float x = abs(q.x) - 1.42, y = q.y - 1.38, r = length(vec2(x, y)); vec3 c = mix(hex(0x1a1420), hex(0x332a3c), smoothstep(.8, .1, r)); c *= .94 + .1 * sin(r * 260.); c = mix(c, hex(0x0c090f), smoothstep(.72, .8, r)); return Skin(c, .3, 0., .22, 0.); }
  if (id == 111.) return Skin(hex(0xa8b87c) * (.94 + .06 * step(.5, fract(q.y * 50.))), .2, 0., .55, 0.);
  if (id == 112.) return Skin(hex(0x2a2432), .95, 0., 0., 0.);
  if (id == 113.) return Skin(hex(0xc89838), .8, .6, 0., 0.);
  if (id == 114.) return Skin(mix(hex(0xc01c24), hex(0xe8a424), step(.5, fract(q.y * 9. + .2)) * step(q.y, .3)), .2, 0., 0., 0.);
  if (id == 115.) return Skin(hex(0x8f96a8), .9, .6, 0., 0.); if (id == 116.) return Skin(hex(0x141c18), .5, 0., 0., 0.);
  return Skin(hex(0xe06818), .35, 0., 0., 0.); }`;

export const DASH: Shot = { sculpture: { key: "dash", map }, values: {}, room: [12.4, 4.5, 0.3], ppm: 160, ink: 0.7 };
/** The part of the drawing it fills, in metres. */
export const DASH_SIZE = [12, 4] as const;
