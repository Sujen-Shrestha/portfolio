/** The old town: brick and black carved timber, tiled roofs on struts, shrines and rest houses. */
import { built, type Built } from "./masonry";

const FNS = /* glsl */ `
/** A carved lattice window with its wide lintel and wings, n in a row; lit from behind. */
V jhya(V o, vec3 p, vec3 c, float gap, float n, vec2 h) {
  vec3 q = p - c; q.x = rep(q.x, gap, n); if (box(q, vec3(h + .5, .5), 0.) > o.x) return o;
  float f = max(box(q, vec3(h + .13, .13), .02), -box(q, vec3(h, .4), .01));
  f = min(f, min(box(q - vec3(0., h.y + .19, .03), vec3(h.x + .34, .07, .16), .02), box(q + vec3(0., h.y + .17, -.03), vec3(h.x + .28, .06, .16), .02)));
  f = min(f, box(vec3(abs(q.x) - h.x - .24, q.y - h.y * .35, q.z), vec3(.1, h.y * .55, .06), .04));
  vec2 g = abs(fract(vec2(q.x + q.y, q.x - q.y) * 4.2) - .5); f = min(f, max(box(q, vec3(h, .055), 0.), .1 - min(g.x, g.y) * .5 - .02) * .7);
  o = pick(o, V(f, 82.)); return pick(o, V(box(q, vec3(h, .025), 0.), 83.));
}
/** The great window: a bay leaning out, three arched lights. */
V bay(V o, vec3 p, vec3 c, float w, float h) {
  vec3 q = p - c; q.z -= q.y * .22; if (box(q, vec3(w + .4, h + .4, .7), 0.) > o.x) return o;
  vec3 a = q; a.x = rep(q.x, w * .64, 3.); float hole = max(min(box(a - vec3(0., -.05, .2), vec3(w * .22, h * .5, .3), .01), length(vec2(a.x, max(a.y - h * .4, 0.))) - w * .22), -a.y - h * .55);
  float f = max(box(q, vec3(w, h, .26), .02), -hole); f = min(f, box(vec3(q.x, abs(q.y) - h, q.z), vec3(w + .2, .09, .36), .03)); f = min(f, box(vec3(rep(q.x, w * .64, 4.), q.y, q.z - .27), vec3(.05, h, .05), .02));
  o = pick(o, V(f - .012 * sin(q.x * 30.) * step(h * .6, abs(q.y)), 82.)); return pick(o, V(box(q - vec3(0., 0., -.02), vec3(w * .94, h * .8, .06), 0.), 83.));
}
/** Two slopes of small tiles over a row of struts, a pleated cloth below. */
V eaves(V o, vec3 p, float w, float d, float h) {
  o = pick(o, V(struts(p + vec3(0., .75, 0.), w * .42, 5., vec2(0., d - .85), vec2(.72, d - .16)), 82.)); o = pick(o, V(box(p + vec3(0., .02, 0.), vec3(w - .06, .06, d - .06), .02), 82.));
  o = pick(o, V(gableRoof(p, w, d, h), 85.)); o = pick(o, V(box(p - vec3(0., h + .06, 0.), vec3(w + .05, .1, .13), .05), 85.));
  return paint(o, box(p - vec3(0., -.2 - .04 * abs(sin(p.x * 9.)), d - .1), vec3(w - .1, .11, .02), .01), fract(p.x * 1.6) < .5 ? hex(0xc0202c) : hex(0xeedcb8));
}
V bands(V o, vec3 p, vec3 b, float y) { o = pick(o, V(box(p - vec3(0., y, b.z), vec3(b.x + .08, .08, b.y + .1), .02), 82.)); vec3 q = p - vec3(0., y - .13, b.z + b.y + .06); q.x = rep(q.x, .26, floor(b.x * 7.6)); return pick(o, V(box(q, vec3(.06, .06, .06), .01), 82.)); }
V lions(V o, vec3 p, vec3 c) { vec3 q = vec3(abs(p.x), p.yz) - c; float d = min(box(q - vec3(0., .16, 0.), vec3(.24, .16, .3), .03), smin(egg(q - vec3(0., .62, 0.), vec3(.17, .32, .2)), egg(q - vec3(0., 1., .08), vec3(.19, .2, .18)), .08)); return pick(o, V(min(d, cone(q, vec3(.08, .8, .14), vec3(.09, .34, .22), .06, .07)), 86.)); }
`;
const more = (m: Parameters<typeof built>[5] = {}) => ({ fns: FNS, ...m });

export const NEWARI: Record<string, Built> = {
  // Four floors: the family's great window on the third
  newahouse: built("newahouse", 2.9, 54, [6.6, 11.6, .9], /* glsl */ `
    vec3 b = vec3(2.35, 1.3, -.7); o = pick(o, V(box(p - vec3(0., 4.1, -.7), vec3(2.35, 4.1, 1.3), .03), 81.)); o = pick(o, V(box(p - vec3(0., .18, -.6), vec3(2.55, .2, 1.45), .03), 86.));
    o = bands(o, p, b, 2.35); o = bands(o, p, b, 4.35); o = bands(o, p, b, 6.75);
    o = doorway(o, p, vec3(-.1, .3, .6), vec2(.46, .82)); o = jhya(o, p, vec3(-1.55, 1.35, .62), 1., 1., vec2(.3, .38)); o = jhya(o, p, vec3(1.45, 1.35, .62), 1., 1., vec2(.42, .38));
    o = jhya(o, p, vec3(0., 3.3, .62), 1.5, 3., vec2(.33, .5)); o = bay(o, p, vec3(0., 5.55, .85), 1.35, .72); o = jhya(o, vec3(m.x, p.yz), vec3(1.95, 5.5, .62), 1., 1., vec2(.16, .42)); o = jhya(o, p, vec3(0., 7.4, .62), .95, 5., vec2(.22, .3));
    o = eaves(o, p - vec3(0., 8.35, -.7), 2.95, 2.15, 1.45);
    vec3 g = p - vec3(0., 2.12 + .2 * abs(sin(p.x * 1.9)), .78); g.x = rep(p.x, .16, 28.); o = paint(o, ball(g, vec3(0.), .07), mod(nth(p.x, .16, 28.), 2.) < 1. ? hex(0xf08a18) : hex(0xe8b81c)); ${"o = person(o, p, vec3(-.95, .1, 1.15), hex(0x9c1c2c), hex(0x201820));"}`, more()),
  // Three floors over an open arcade: brass pots and cloth for sale
  newashop: built("newashop", 2.6, 56, [6.4, 9.2, .9], /* glsl */ `
    vec3 b = vec3(2.3, 1.3, -.7); o = pick(o, V(box(p - vec3(0., 4.35, -.7), vec3(2.3, 2., 1.3), .03), 81.)); o = pick(o, V(box(p - vec3(0., 1.2, -1.4), vec3(2.3, 1.2, .5), .02), 91.)); o = pick(o, V(box(p - vec3(0., .16, -.6), vec3(2.5, .18, 1.5), .03), 86.));
    vec3 c = p - vec3(0., 0., .45); c.x = rep(p.x, 1.08, 5.); o = pick(o, V(min(min(box(c - vec3(0., 1.2, 0.), vec3(.1, 1.05, .1), .03), box(c - vec3(0., 2.02, 0.), vec3(.38, .1, .11), .05)), box(c - vec3(0., .42, 0.), vec3(.16, .1, .16), .03)), 82.));
    o = bands(o, p, b, 2.35); o = bands(o, p, b, 4.3); o = jhya(o, p, vec3(0., 3.3, .62), 1.45, 3., vec2(.36, .5)); o = bay(o, p, vec3(0., 5.25, .84), 1.5, .62);
    o = pick(o, V(box(p - vec3(0., 1.1, -.86), vec3(2., .85, .03), 0.), 83.)); o = pick(o, V(box(p - vec3(0., .62, -.2), vec3(2., .3, .35), .03), 82.));
    vec3 k = p - vec3(0., 1.06, -.1); float i = nth(p.x, .4, 10.); k.x = rep(p.x, .4, 10.); o = enamel(o, min(egg(k, vec3(.15, .14, .15)), tubeY(k - vec3(0., .16, 0.), .07, .06)), mod(i, 3.) < 1. ? hex(0xd8962c) : mod(i, 3.) < 2. ? hex(0xb0622c) : hex(0xc8a040));
    vec3 t = p - vec3(0., 1.78, .3); float ti = nth(p.x, .52, 8.); t.x = rep(p.x, .52, 8.); o = paint(o, box(t, vec3(.18, .28, .02), .01), mod(ti, 4.) < 1. ? hex(0xb02038) : mod(ti, 4.) < 2. ? hex(0xe0a020) : mod(ti, 4.) < 3. ? hex(0x286a58) : hex(0x3a4a90));
    o = eaves(o, p - vec3(0., 6.3, -.7), 2.85, 2.1, 1.35); o = person(o, p, vec3(1.62, .1, 1.05), hex(0x3a6a9a), hex(0x2a2430));`, more()),
  // A shrine of two roofs on three steps
  dega: built("dega", 2.8, 56, [6.4, 10, 1.2], /* glsl */ `
    o = pick(o, V(min(min(box(p - vec3(0., .25, 0.), vec3(2.5, .26, 2.1), .03), box(p - vec3(0., .72, 0.), vec3(2.05, .25, 1.75), .03)), box(p - vec3(0., 1.16, 0.), vec3(1.65, .22, 1.4), .03)), 86.)); o = pick(o, V(stairs(p, .5, 2.75, 1.3, .22, .2), 86.));
    vec3 q = p - vec3(0., 1.38, 0.); o = pick(o, V(box(q - vec3(0., 1.15, 0.), vec3(1.2, 1.2, 1.), .03), 81.)); o = pick(o, V(box(q - vec3(0., .08, 0.), vec3(1.3, .09, 1.1), .02), 82.));
    o = doorway(o, q, vec3(0., .1, 1.), vec2(.36, .72)); o = pick(o, V(max(length(vec3(q.xy - vec2(0., 1.78), (q.z - 1.12) * 2.)) - .52, 1.68 - q.y), 84.)); o = jhya(o, vec3(m.x, q.yz), vec3(.86, 1., 1.), 1., 1., vec2(.15, .34));
    o = pick(o, V(struts(q, .5, 5., vec2(1.75, 1.), vec2(2.45, 1.75)), 82.)); o = pagoda(o, q - vec3(0., 2.35, 0.), vec2(2.3, 2.1), 1.25, 85.);
    o = pick(o, V(box(q - vec3(0., 3.65, 0.), vec3(.78, .5, .7), .03), 81.)); o = jhya(o, q, vec3(0., 3.72, .7), .5, 3., vec2(.13, .22)); o = pick(o, V(struts(q, .42, 4., vec2(3.75, .7), vec2(4.2, 1.15)), 82.)); o = pagoda(o, q - vec3(0., 4.15, 0.), vec2(1.55, 1.4), 1.35, 85.); o = pick(o, V(gajur(q - vec3(0., 5.42, 0.), 1.05), 84.));
    vec3 e = q - vec3(0., 2.2, 2.05); e.x = rep(q.x, .5, 8.); o = pick(o, V(cone(e, vec3(0., -.1, 0.), vec3(0., .08, 0.), .07, .03), 84.)); o = lions(o, p, vec3(.95, .95, 1.85)); o = person(o, p, vec3(-1.75, .5, 1.9), hex(0xe07820), hex(0xc05a18));`, more()),
  // An open rest house where the old men sit
  pati: built("pati", 1.9, 62, [6, 5, .9], /* glsl */ `
    o = pick(o, V(box(p - vec3(0., .3, -.3), vec3(2.45, .32, 1.25), .04), 86.)); o = pick(o, V(box(p - vec3(0., .66, -.3), vec3(2.35, .06, 1.18), .02), 82.)); o = pick(o, V(box(p - vec3(0., 1.6, -1.25), vec3(2.3, 1., .15), .02), 81.));
    vec3 c = p - vec3(0., 0., .72); c.x = rep(p.x, 1.1, 5.); o = pick(o, V(min(box(c - vec3(0., 1.6, 0.), vec3(.09, .95, .09), .03), min(box(c - vec3(0., 2.32, 0.), vec3(.4, .1, .1), .05), box(c - vec3(0., .86, 0.), vec3(.15, .1, .15), .03))), 82.)); o = pick(o, V(box(p - vec3(0., 2.5, .72), vec3(2.4, .1, .12), .02), 82.));
    o = pick(o, V(ball(p, vec3(.55, 2.2, .3), .1), 83.)); o = eaves(o, p - vec3(0., 2.75, -.3), 2.85, 1.75, 1.05);
    for (int i = 0; i < 3; i++) { float f = float(i); vec3 q = p - vec3(-1.6 + f * 1.45, .7, .1); vec3 col = i == 0 ? hex(0xe8dcc8) : i == 1 ? hex(0x7a2430) : hex(0x4a5a78); o = paint(o, smin(egg(q - vec3(0., .45, 0.), vec3(.23, .42, .2)), egg(q - vec3(0., .12, .16), vec3(.4, .13, .3)), .1), col); o = paint(o, ball(q, vec3(0., .98, .03), .13), hex(0xb07a50)); o = paint(o, max(egg(q - vec3(0., 1.06, .02), vec3(.14, .12, .14)), 1.03 - q.y), i == 1 ? hex(0x2a2020) : hex(0x202838)); }`, more()),
  // A stone chaitya, lamps along its foot
  chaitya: built("chaitya", 1.5, 72, [3.6, 6.4, .8], /* glsl */ `
    o = pick(o, V(min(box(p - vec3(0., .2, 0.), vec3(1.3, .2, 1.1), .03), min(box(p - vec3(0., .56, 0.), vec3(1.05, .18, .9), .03), box(p - vec3(0., 1.1, 0.), vec3(.8, .4, .7), .03))), 86.)); vec3 a = p - vec3(0., 1.1, .7); o = pick(o, V(max(box(a, vec3(.3, .34, .08), .04), -box(a - vec3(0., -.03, .06), vec3(.18, .24, .1), .08)), 86.)); o = pick(o, V(egg(a + vec3(0., .05, 0.), vec3(.12, .2, .06)), 84.));
    o = pick(o, V(max(egg(p - vec3(0., 1.55, 0.), vec3(.82, .92, .78)), 1.5 - p.y), 80.)); o = crown(o, p - vec3(0., 2.4, 0.), .72, false);
    vec3 l = p - vec3(0., .46, .98); l.x = rep(p.x, .26, 9.); o = pick(o, V(egg(l - vec3(0., .05, 0.), vec3(.04, .08, .04)), 83.)); o = pick(o, V(egg(l, vec3(.08, .04, .08)), 84.));`, more()),
  // The way into the old town
  dhoka: built("dhoka", 4, 46, [13.4, 8.6, 1], /* glsl */ `
    vec3 k = m - vec3(5.05, 0., 0.); o = pick(o, V(box(k - vec3(0., 2.4, 0.), vec3(.62, 2.4, .62), .03), 81.)); o = pick(o, V(min(box(k - vec3(0., .25, 0.), vec3(.78, .26, .78), .03), box(k - vec3(0., 3.3, 0.), vec3(.7, .08, .7), .02)), 86.)); vec3 n = k - vec3(0., 1.9, .62); o = pick(o, V(max(box(n, vec3(.36, .6, .1), .03), -box(n, vec3(.24, .46, .2), .05)), 82.)); o = pick(o, V(egg(n + vec3(0., .1, 0.), vec3(.16, .32, .1)), 84.)); o = pick(o, V(ball(n, vec3(0., -.36, .1), .08), 83.));
    o = pick(o, V(box(p - vec3(0., 5., 0.), vec3(5.75, .26, .55), .03), 82.)); o = pick(o, V(box(p - vec3(0., 5.42, 0.), vec3(5.85, .1, .68), .02), 82.)); o = pick(o, V(cap(k - vec3(-.55, 0., .1), vec3(0., 3.7, 0.), vec3(-.95, 4.75, 0.), .11), 82.));
    vec3 g = p - vec3(0., 5.05, .56); g.x = rep(p.x, .42, 27.); o = pick(o, V(egg(g, vec3(.13, .13, .05)), 84.)); o = eaves(o, p - vec3(0., 5.95, 0.), 6.1, 1.3, 1.); vec3 u = vec3(rep(p.x, 3.4, 3.), p.yz) - vec3(0., 7., 0.); o = pick(o, V(gajur(u, .62), 84.));
    o = board(o, p - vec3(0., 4.3, .3), vec2(1.7, .36)); o = pick(o, V(min(cap(m, vec3(1.4, 4.6, .3), vec3(1.4, 4.85, .3), .03), max(length(vec3(p.xy - vec2(0., 4.7), (p.z - .62) * 2.)) - .5, 4.66 - p.y)), 84.));`,
    more({ sign: "0x6a1420", panels: [[0, 4.3, .4, 3.3, .66]] })),
};

/** Where a road divides: a striped trestle with a lamp, and the board on the point between the arms. */
export const DIVIDE: Record<string, Built> = {
  barricade: built("barricade", 1, 84, [2.5, 1.9, .5], /* glsl */ `
    vec3 q = vec3(m.x - .82, p.y, abs(p.z)); o = pick(o, V(cap(q, vec3(0., .03, .3), vec3(0., 1.16, .04), .04), 98.)); o = pick(o, V(box(q - vec3(0., .3, 0.), vec3(.03, .03, .22), .01), 98.));
    vec3 a = p - vec3(0., .98, .1), b = p - vec3(0., .52, .2); o = enamel(o, box(a, vec3(1.05, .15, .025), .015), fract((a.x + a.y) * 2.2) < .5 ? hex(0xd02a30) : hex(0xf4eee2)); o = enamel(o, box(b, vec3(1.05, .13, .025), .015), fract((b.x - b.y) * 2.2) < .5 ? hex(0xd02a30) : hex(0xf4eee2));
    o = pick(o, V(tubeY(vec3(m.x - .82, p.y - 1.2, p.z), .06, .05), 98.)); o = pick(o, V(egg(vec3(m.x - .82, p.y - 1.34, p.z), vec3(.1, .11, .08)), 83.)); o = paint(o, egg(vec3(m.x - .82, p.y - .1, p.z), vec3(.24, .1, .34)), hex(0x9a8060));`),
  divide: built("divide", 1.5, 74, [3.2, 4.4, .7], /* glsl */ `
    o = pick(o, V(box(vec3(m.x - .8, p.y - 1.4, p.z), vec3(.06, 1.4, .06), .02), 98.)); vec3 a = p - vec3(0., 2.15, .1); float s = fract((abs(a.x) + abs(a.y)) * 1.7 + .2); o = enamel(o, box(a, vec3(1.22, .62, .035), .04), box(a, vec3(1.13, .53, .3), 0.) > 0. || s < .5 ? hex(0x1c1a20) : hex(0xf4b81c));
    vec3 b = p - vec3(0., 1.12, .12); o = enamel(o, box(b, vec3(1.22, .16, .03), .015), fract((b.x + b.y) * 1.9) < .5 ? hex(0xd02a30) : hex(0xf4eee2));
    vec3 t = vec3(m.x - .62, p.y - .4, p.z - .25); o = paint(o, max(length(t.xz) - .4 + .03 * step(.5, fract(t.y * 2.6)), abs(t.y) - .4) * .8, fract(t.y * 1.3) < .5 ? hex(0xd02a30) : hex(0xf0e8da));
    o = pick(o, V(tubeY(vec3(m.x - .8, p.y - 2.85, p.z), .08, .06), 98.)); o = pick(o, V(egg(vec3(m.x - .8, p.y - 3.02, p.z), vec3(.14, .15, .11)), 83.));`),
};
