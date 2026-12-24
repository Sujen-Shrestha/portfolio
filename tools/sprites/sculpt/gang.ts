/** What each of the others rides and wears. */
export type Kind = "sport" | "classic" | "scooter" | "dirt";
export type Outfit = { bulk: number; bike: Kind; ppm: number; defs: string; skins: string; more?: string; fur?: boolean };

/** Bikes the first two did not need. */
export const SCOOTER = /* glsl */ `
V bike(vec3 p) {
  vec3 q = qB = (mB * vec4(p, 1.)).xyz; float far = box(q - vec3(0., .75, 0.), vec3(.56, .95, 1.15), .05); if (far > .25) return V(far, 0.);
  vec3 m = vec3(abs(q.x), q.yz);
  V o = wheel(q - vec3(0., .26, .6), .26, .09); o = pick(o, wheel(q - vec3(0., .26, -.68), .26, .07));
  // the tail swells over the wheel, a chrome strip down each side
  float body = smin(egg(q - vec3(0., .66, .42), vec3(.25, .22, .46)), box(q - vec3(0., .56, .2), vec3(.2, .16, .24), .1), .1); body = smax(body, -(length(q.yz - vec2(.26, .6)) - .31), .03);
  o = pick(o, V(smin(body, egg(m - vec3(.17, .56, .4), vec3(.1, .16, .32)), .05), 4.));
  o = pick(o, V(cap(m, vec3(.268, .6, .16), vec3(.235, .62, .74), .012), 3.));
  o = pick(o, V(box((q - vec3(0., .74, -.47)) * mat3(1., 0., 0., 0., .97, -.2, 0., .2, .97), vec3(.27, .36, .04), .035), 4.)); // leg shield
  o = pick(o, V(box(q - vec3(0., .33, -.1), vec3(.21, .03, .32), .02), 5.));
  o = pick(o, V(smin(box(q - vec3(0., .875, .2), vec3(.16, .045, .2), .04), box(q - vec3(0., .89, .5), vec3(.14, .04, .16), .035), .05), 6.));
  o = pick(o, V(min(cap(m, vec3(.13, .82, .6), vec3(.16, .92, .82), .013), cap(m, vec3(.16, .92, .82), vec3(0., .92, .85), .013)), 3.));
  o = pick(o, V(box(q - vec3(0., .72, .86), vec3(.1, .045, .025), .02), 7.)); o = pick(o, V(egg(m - vec3(.18, .69, .83), vec3(.045, .032, .03)), 9.));
  o = pick(o, V(box(vec3(q.x, (q.yz - vec2(.55, .9)) * rot(-.15)), vec3(.1, .066, .005), .008), 8.));
  o = pick(o, V(max(abs(length(q.yz - vec2(.26, .6)) - .3) - .008, max(abs(q.x) - .1, max(.26 - q.y, .6 - q.z))), 5.));
  o = pick(o, V(cone(q, vec3(.17, .26, .3), vec3(.2, .3, .8), .045, .055), 3.)); o = pick(o, V(tubeZ(q - vec3(.2, .302, .84), .035, .02), 5.));
  o = pick(o, V(smin(egg(q - vec3(0., 1.03, -.5), vec3(.16, .1, .12)), cap(m, vec3(.1, 1.04, -.47), vec3(.4, 1.05, -.4), .022), .04), 4.));
  o = pick(o, V(cap(m, vec3(.29, 1.05, -.42), vec3(.42, 1.05, -.4), .029), 5.)); o = pick(o, V(cap(m, vec3(.28, 1.07, -.44), vec3(.45, 1.33, -.48), .01), 3.));
  vec3 g = m - vec3(.47, 1.36, -.48); o = pick(o, V(tubeZ(g, .062, .012) - .008, 3.)); o = pick(o, V(tubeZ(g - vec3(0., 0., .02), .056, .005), 10.));
  return o;
}`;
export const DIRT = /* glsl */ `
V bike(vec3 p) {
  vec3 q = qB = (mB * vec4(p, 1.)).xyz; float far = box(q - vec3(0., .75, 0.), vec3(.6, .85, 1.2), .05); if (far > .25) return V(far, 0.);
  vec3 m = vec3(abs(q.x), q.yz); V o = wheel(q - vec3(0., .38, .62), .38, .1); o = pick(o, wheel(q - vec3(0., .4, -.74), .4, .065));
  o = pick(o, V(cone(m, vec3(.13, .38, .64), vec3(.12, .5, .02), .026, .036), 3.));
  o = pick(o, V(cone(q, vec3(0., .5, .3), vec3(0., .85, .18), .05, .05) + .009 * step(.5, fract(q.y * 22.)), 9.)); // one long yellow spring
  o = pick(o, V(box(q - vec3(0., .5, -.1), vec3(.16, .17, .18), .05) + .007 * step(.5, fract(q.y * 26.)), 11.));
  o = pick(o, V(min(cap(m, vec3(.13, .4, -.74), vec3(.12, 1.05, -.48), .032), cap(m, vec3(.17, .42, .12), vec3(.32, .41, .12), .014)), 3.));
  float fend = max(abs(q.y - .95 - (q.z - .5) * .24 + q.x * q.x * 1.6) - .012, max(abs(q.x) - mix(.13, .085, sat((q.z - .3) / .8)), max(.25 - q.z, q.z - 1.06))) * .8;
  o = pick(o, V(min(fend, smin(egg(q - vec3(0., .98, -.18), vec3(.16, .14, .28)), box(m - vec3(.17, .85, -.3), vec3(.03, .14, .16), .03), .05)), 4.));
  o = pick(o, V(box(m - vec3(.15, .8, .34), vec3(.018, .12, .16), .015), 4.));
  o = pick(o, V(smin(box(q - vec3(0., .965, .12), vec3(.12, .035, .22), .035), box(q - vec3(0., .99, .42), vec3(.11, .03, .18), .03), .05), 6.));
  o = pick(o, V(smax(cone(q, vec3(.17, .62, .28), vec3(.21, .86, .78), .045, .062), q.z - .76, .01), 3.)); o = pick(o, V(tubeZ(q - vec3(.208, .85, .755), .036, .02), 5.));
  o = pick(o, V(box(q - vec3(0., .97, .98), vec3(.065, .028, .025), .015), 7.)); o = pick(o, V(egg(m - vec3(.15, .9, .93), vec3(.034, .024, .024)), 9.)); o = pick(o, V(cap(m, vec3(0., .9, .92), vec3(.13, .9, .93), .008), 5.));
  o = pick(o, V(box(vec3(q.x, (q.yz - vec2(.76, .97)) * rot(-.25)), vec3(.1, .066, .005), .008), 8.));
  o = pick(o, V(cap(m, vec3(.0, 1.14, -.48), vec3(.48, 1.15, -.4), .016), 3.)); o = pick(o, V(cap(m, vec3(.34, 1.15, -.43), vec3(.48, 1.15, -.4), .027), 5.));
  o = pick(o, V(box(m - vec3(.43, 1.17, -.5), vec3(.11, .06, .02), .02), 4.));
  return o;
}`;

const skin = (h: string) => `hex(${h})`;
type Dress = { paint: string; top: string; gloss?: number; legs: [string, string]; boots: [string, string]; gloves?: string; trim?: string; gear?: string; hair?: [string, string]; more?: string };
const dress = (head: string, d: Dress) => /* glsl */ `${head}
Skin skinAt(vec3 p, vec3 n, float id) {
  float grime = fbm(p * 7.); map(p);
  if (id == 4.) { vec3 c; ${d.paint} return Skin(mix(c, hex(0x6a5040), smoothstep(.5, .8, grime) * .42), .85, .05, 0., 0.); }
  if (id == 20.) { vec3 q = qT, c; float hole = abs(q.x) - .185 * BULK - .05 * smoothstep(.3, .1, q.y); bool sleeve = hole > 0. && q.y > 0.; ${d.top} return Skin(c, ${(d.gloss ?? 0.14).toFixed(2)}, 0., 0., 1.); }
  if (id == 21.) { vec3 q = qT, c = mix(hex(${d.legs[0]}), hex(${d.legs[1]}), smoothstep(.4, .78, fbm(p * 9.)) * .6 + .1 * noise(p * 90.)); c = mix(c, c * .45, seam(q.x) * step(0., q.z)); return Skin(c, .1, 0., 0., 1.); }
  if (id == 22.) return Skin(mix(hex(${d.boots[0]}), hex(${d.boots[1]}), grime), .5, 0., 0., 1.);
  if (id == 23.) return Skin(hex(${d.gloves ?? "0x33272a"}), .4, 0., 0., 1.);
  if (id == 25.) { vec3 q = qH, c = vec3(1.); float gl = .1; ${d.gear ?? ""} return Skin(c, gl, 0., 0., 0.); }
  if (id == 26.) return Skin(mix(hex(${d.hair?.[0] ?? "0x1d171c"}), hex(${d.hair?.[1] ?? "0x4a3a38"}), pow(noise(vec3(qH.x * 70., qH.y * 5., qH.z * 9.)), 3.)), .6, 0., 0., 1.);
  if (id == 27.) return Skin(hex(${d.trim ?? "0x2a2430"}), .2, 0., 0., 0.);
  ${d.more ?? ""}
  return basics(p, n, id);
}`;
const EARS = "o = pick(o, V(egg(vec3(abs(q.x) - .118, q.y + .02, q.z + .01), vec3(.018, .036, .026)), 24.));";
const SKULL = "V o = V(egg(q - vec3(0., .0, -.01), vec3(.112, .15, .135)), 24.); " + EARS;
const topiHead = /* glsl */ `
V head(vec3 p) { vec3 q = qH; ${SKULL}
  o = pick(o, V(egg(q - vec3(0., -.005, .015), vec3(.121, .115, .14)) - .012 * noise(q * 30.), 26.));
  vec3 h = q - vec3(0., .12, .005); h.xy *= rot(.1); float r = length(h.xz * vec2(1.06, .92)); o = pick(o, V(smax(abs(h.y + h.x * .12) - .085, r - .134 + h.y * .2, .02) * .85, 25.)); return o; }`;
const TOPI = "vec3 h = q - vec3(0., .12, .005); h.xy *= rot(.1); vec2 u = vec2(atan(h.x, h.z) * 4.2, h.y * 26.), f = fract(u) - .5; float k = abs(f.x) + abs(f.y), w = mod(floor(u.x) + floor(u.y), 3.); c = hex(0xb8323a); c = mix(c, w < 1. ? hex(0xe8dcc0) : w < 2. ? hex(0x2f7a5a) : hex(0xe0a030), step(k, .42)); c = mix(c, hex(0x1f2a50), step(k, .17));";
const braidHead = (n: 1 | 2) => /* glsl */ `
V head(vec3 p) { vec3 q = qH; ${SKULL}
  float h = egg(q - vec3(0., .03, .012), vec3(.13, .145, .15)); ${n === 1 ? "vec3 b = vec3(q.x, q.yz);" : "vec3 b = vec3(abs(q.x) - .1, q.yz);"}
  float t = -b.y - .06, w = .038 * smoothstep(.5, .1, t) + .014; float plait = length(vec2(b.x + .014 * sin(t * 52.), b.z - .12 - .1 * sat(t * 2.))) - w * (.82 + .25 * abs(sin(t * 52.))); h = smin(h, max(plait * .7, max(-t - .05, t - .44)), .03); o = pick(o, V(h, 26.));
  o = pick(o, V(length(vec3(b.x, b.y + .46, b.z - .22)) - .034, 25.)); o = pick(o, V(length(vec2(length((vec3(abs(q.x) - .125, q.y + .08, q.z)).xy) - .016, q.z)) - .005, 31.)); return o; }`;
const SLEEVES = "c = mix(c, c * .5, max(line(hole, .008), seam(q.y - .06)));";

export const GANG: Record<string, Outfit> = {
  police: { bulk: 1.05, bike: "classic", ppm: 118, defs: `#define BULK 1.05\n#define ARM 1.05\n#define LEG 1.\n#define SKIN ${skin("0xb87a4c")}`,
    skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH; float h = smin(egg(q - vec3(0., .02, 0.), vec3(.146, .155, .172)), egg(q - vec3(0., -.05, -.03), vec3(.13, .1, .14)), .06); h = smax(h, -(q.y + .1), .02); V o = V(h, 25.);
  o = pick(o, V(cone(q, vec3(0., -.02, 0.), vec3(0., -.17, .01), .108, .098), 24.)); o = pick(o, V(max(abs(egg(q - vec3(0., -.03, 0.), vec3(.125, .15, .15))) - .008, abs(q.z - .05 + q.y * .3) - .012), 5.)); return o; }`, {
      paint: "c = hex(0xe9e6de); c = mix(c, hex(0x23509a), step(abs(abs(qB.x) - .08), .018)); if (qB.z < .1) c = mix(c, hex(0x23509a), step(abs(qB.y - .93), .03));",
      top: "c = mix(hex(0x6f93bd), hex(0x8fb0d2), grime); if (!sleeve) { c = hex(0xc2cf2e); c = mix(c, hex(0xe6e8e8), step(abs(q.y - .16), .024) + step(abs(q.y - .3), .024) + step(abs(abs(q.x) - .115), .017) * step(.3, q.y)); c = mix(c, hex(0x1f2f5a), step(abs(q.y - .232), .032) * step(abs(q.x), .1)); c = mix(c, hex(0xf4f4ee), step(abs(q.y - .232), .016) * step(abs(q.x), .08) * step(.35, noise(vec3(floor(q.x * 90.), 1., 4.)))); } " + SLEEVES,
      legs: ["0x1c2444", "0x35406a"], boots: ["0x1c181e", "0x3a3236"], gloves: "0xe4e0d8", trim: "0x1c2444", gear: "gl = .92; c = hex(0xf0ede6); c = mix(c, hex(0x23509a), step(abs(q.y - .01), .032)); c = mix(c, hex(0xb8242a), step(abs(q.y - .052), .007)); c = mix(c, hex(0xf0ede6), step(abs(q.y - .01), .014) * step(abs(q.x), .075) * step(.35, noise(vec3(floor(q.x * 80.), 2., 3.))));",
      more: "if (id == 37.) return Skin(mix(hex(0x23509a), hex(0xe9e6de), step(abs(qB.y - .74), .022)), .6, 0., 0., 0.); if (id == 35.) return Skin(hex(0xff2a30) * 1.2, .8, 0., .7, 0.); if (id == 36.) return Skin(hex(0x2f7cff) * 1.2, .8, 0., .7, 0.);" }),
    more: "o = pick(o, V(box(m - vec3(.33, .7, .5), vec3(.09, .15, .2), .035), 37.)); o = pick(o, V(cap(q, vec3(-.2, .86, .74), vec3(-.2, 1.42, .8), .013), 3.)); o = pick(o, V(tubeY(q - vec3(-.2, 1.46, .8), .05, .035) - .012, q.x < -.2 ? 35. : 36.));" },
  chiya: { bulk: 0.86, bike: "scooter", ppm: 112, defs: `#define BULK .86\n#define ARM .84\n#define LEG .9\n#define SKIN ${skin("0xc68a5e")}`,
    skins: dress(braidHead(2), {
      paint: "c = hex(0x1f8a80); c = mix(c, hex(0xefe6d0), step(abs(qB.y - .69), .018) * step(.0, qB.z)); if (qB.z < -.35) c = mix(c, hex(0xefe6d0), step(abs(abs(qB.x) - .19), .012));",
      top: "c = mix(hex(0xa8285c), hex(0xc8487a), grime); vec2 f = fract(q.xy * vec2(17., 17.) + vec2(floor(q.y * 17.) * .5, 0.)) - .5; c = mix(c, hex(0xf0b848), step(length(f), .17)); if (sleeve) c = mix(c, hex(0xe0a030), step(.0, sin(p.y * 90.)) * .0); if (!sleeve) { float strap = min(abs(abs(q.x) - .4 * (q.y - .04) - .0), abs(q.y - .07)); c = mix(c, hex(0xe9dfc8), step(strap, .017)); } " + SLEEVES,
      legs: ["0x4a2a6a", "0x7a549c"], boots: ["0x5a3424", "0x3a2420"], gloves: "0xc68a5e", trim: "0xe0a030", gear: "c = mix(hex(0xe87a1c), hex(0xf2c038), step(.5, noise(q * 60.)));", hair: ["0x17121a", "0x40302c"] }),
    more: "{ vec3 k = q - vec3(0., 1.08, .72); float pot = smin(smax(egg(k, vec3(.17, .155, .17)), -k.y - .11, .02), tubeY(k - vec3(0., .13, 0.), .075, .02), .04); pot = min(pot, ball(k, vec3(0., .18, 0.), .024)); pot = smin(pot, cone(k, vec3(.12, -.02, 0.), vec3(.28, .12, 0.), .036, .018), .03); pot = min(pot, max(length(vec2(length(k.xy - vec2(0., .1)) - .17, k.z)) - .011, .08 - k.y)); o = pick(o, V(pot, 3.)); }" },
  thule: { bulk: 1.42, bike: "classic", ppm: 108, defs: `#define BULK 1.42\n#define ARM 1.5\n#define LEG 1.25\n#define BARE\n#define SKIN ${skin("0xb8794c")}`,
    skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH * .92; ${SKULL} o = pick(o, V(smin(egg(q - vec3(0., -.12, .06), vec3(.115, .07, .09)), egg(q - vec3(0., -.17, .06), vec3(.13, .07, .09)), .02), 24.));
  o = pick(o, V((length(vec2(length((q - vec3(0., -.2, .0)).xz * vec2(1., .95)) - .155, q.y + .2 + q.z * .35)) - .017 - .006 * sin(atan(q.x, q.z) * 44.)), 38.)); return o; }`, {
      paint: "c = hex(0x201c22); c = mix(c, hex(0xc8a040), step(abs(abs(qB.x) - .085), .005));",
      top: "c = mix(hex(0x33547c), hex(0x7f9ab8), smoothstep(.35, .75, grime) * .7 + .12 * noise(p * 90.)); float yk = q.y - .37; c = mix(c, hex(0xc08a48), step(abs(abs(yk) - .008), .0025) + step(abs(abs(abs(q.x) - .1) - .006), .002) * step(q.y, .36)); vec2 u = q.xy - vec2(0., .22); float a = atan(u.x, u.y), r = length(u); float sk = step(r, .075 + .012 * sin(a * 5.)); c = mix(c, hex(0xe4d8c0), sk); c = mix(c, hex(0x241c22), step(length((vec2(abs(u.x), u.y) - vec2(.028, .012))), .018) + step(abs(u.y + .045), .012) * step(abs(u.x), .03) * step(.4, fract(u.x * 60.)));",
      legs: ["0x4c4638", "0x7a6e54"], boots: ["0x2a2224", "0x4c3c34"], trim: "0x3c2820", more: "if (id == 38.) return Skin(hex(0xf0b838), .9, .75, .05, 0.);" }) },
  baje: { bulk: 0.88, bike: "classic", ppm: 108, defs: `#define BULK .88\n#define ARM .86\n#define LEG .86\n#define SKIN ${skin("0xa86c40")}`,
    skins: dress(topiHead, {
      paint: "c = hex(0x47603a); c = mix(c, hex(0xe0d0a0), step(abs(abs(qB.x) - .075), .005));",
      top: "c = mix(hex(0xd8ccb0), hex(0xf0e6d0), grime); if (sleeve) c = mix(c, hex(0x9aa0a0), step(.85, fract(p.x * 28.)) * .5); else { c = mix(hex(0x4a3426), hex(0x6c5038), grime); c = mix(c, c * .6, step(.86, fract(q.x * 26.)) + step(.86, fract(q.y * 26.)) * .6); vec2 u = q.xy - vec2(0., .1); c = mix(c, hex(0xc8b080), step(abs(u.y), .011) * step(abs(u.x), .07)); c = mix(c, hex(0xe0d0a0), step(length(u), .016)); } " + SLEEVES,
      legs: ["0xb8a888", "0xe0d4b8"], boots: ["0x4a3022", "0x2c2020"], gloves: "0xa86c40", trim: "0x4a3426", gear: TOPI, hair: ["0xb0aaa8", "0xf0ece8"] }) },
  momo: { bulk: 1.12, bike: "scooter", ppm: 108, defs: `#define BULK 1.12\n#define ARM 1.08\n#define LEG 1.1\n#define SKIN ${skin("0xc68a5e")}`,
    skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH; ${SKULL} float h = egg(q - vec3(0., .025, .015), vec3(.132, .145, .148)); h = smin(h, egg(q - vec3(0., .1, .15), vec3(.075, .07, .065)), .025); o = pick(o, V(h, 26.));
  o = pick(o, V(cap(q, vec3(-.13, .15, .16), vec3(.12, .07, .17), .008), 30.)); o = pick(o, V(length(vec2(length((q - vec3(0., .08, .13)).xy) - .066, q.z - .13)) - .015, 25.)); return o; }`, {
      paint: "c = hex(0xb8282c); c = mix(c, hex(0xf0e6d0), step(abs(qB.y - .69), .03) * step(.0, qB.z)); if (qB.z < -.35) c = mix(c, hex(0xf0e6d0), step(abs(abs(qB.x) - .19), .012));",
      top: "c = mix(hex(0x6a3a8c), hex(0x8c5cae), grime); vec2 f = fract(q.xy * 13.) - .5; c = mix(c, hex(0xd8a8d8), step(abs(f.x) + abs(f.y), .16)); if (!sleeve) { vec2 u = vec2(abs(q.x), q.y - .1); float bow = min(length((u - vec2(.045, .012)) * vec2(1., 1.5)) - .042, max(abs(u.x - .03 + u.y * .25) - .014, abs(u.y + .07) - .08)); c = mix(c, hex(0xefe8d8), max(step(bow, 0.), step(abs(u.y), .016) + step(abs(u.x - .11 - (q.y - .1) * .1), .014) * step(.1, q.y))); c = mix(c, hex(0xa89c98), step(abs(bow), .004)); } " + SLEEVES,
      legs: ["0x34284e", "0x584a78"], boots: ["0x3a2a30", "0x5a4240"], gloves: "0xc68a5e", trim: "0xefe8d8", gear: "c = hex(0xd8405c);",
      more: "if (id == 34.) { float w = step(.5, fract(atan(qB.x, qB.z - .72) * 9. + floor(qB.y * 46.) * .5)); return Skin(mix(hex(0xc89a58), hex(0x9a6c34), w), .2, 0., 0., 0.); }" }),
    more: "{ vec3 k = q - vec3(0., 1.1, .72); float y = clamp(round((k.y) / .15), -1., 1.); vec3 u = k - vec3(0., y * .15, 0.); o = pick(o, V(tubeY(u, .22, .055) - .012, 34.)); o = pick(o, V(tubeY(u - vec3(0., .068, 0.), .235, .006) - .008, 3.)); o = pick(o, V(smin(egg(k - vec3(0., .235, 0.), vec3(.21, .07, .21)), ball(k, vec3(0., .31, 0.), .022), .02), 34.)); }" },
  yeti: { bulk: 1.34, bike: "dirt", ppm: 108, fur: true, defs: `#define BULK 1.34\n#define ARM 1.5\n#define LEG 1.35\n#define SKIN ${skin("0x7a6e80")}`,
    skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH * .84; float s = noise(vec3(q.x * 34., q.y * 9., q.z * 34.)); float h = smin(egg(q - vec3(0., .02, 0.), vec3(.15, .165, .16)), cone(q, vec3(0., .1, .02), vec3(.02, .27, .05), .09, .02), .08); h = smin(h, cone(q, vec3(0., -.05, .05), vec3(0., -.24, .06), .15, .13), .08); V o = V((h - s * .045) * .7, 26.);
  o = pick(o, V(egg(vec3(abs(q.x) - .155, q.y - .0, q.z + .03), vec3(.022, .042, .03)), 24.)); float r = length(q.xz - vec2(0., .035)); o = pick(o, V(max(abs(r - .19) - .012, abs(q.y + .17) - .026), 25.)); return o; }`, {
      paint: "c = hex(0x2a62a8); c = mix(c, hex(0xf0ece2), step(abs(qB.x), .03) * step(.2, qB.z)); c = mix(c, hex(0xe87a1c), step(abs(abs(qB.x) - .045), .008) * step(.2, qB.z));",
      top: "c = mix(hex(0x9a98b4), hex(0xf4f0ea), noise(vec3(p.x * 34., p.y * 9., p.z * 34.)) * .75 + .3);",
      legs: ["0xa8a4bc", "0xf0ece8"], boots: ["0xb0acc0", "0xe8e4e4"], gloves: "0x7a6e80", trim: "0xe8e4e8", gear: "float a = fract(atan(q.x, q.z) * 3.2) - .5; float st = step(length(vec2(a, (q.y * .84 + .17) * 14.)), .24); c = mix(hex(0x4a2a1c), hex(0xe0dcd0), st); gl = .5;", hair: ["0x9a98b4", "0xf8f4ee"] }) },
  hero: { bulk: 1, bike: "sport", ppm: 108, defs: `#define BULK 1.\n#define ARM 1.02\n#define LEG .94\n#define SKIN ${skin("0xc68a5e")}`,
    skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH; ${SKULL} float h = egg(q - vec3(0., .03, .015), vec3(.125, .14, .145)); h = smin(h, egg((q - vec3(.015, .17, -.05)) * mat3(.97, -.22, 0., .22, .97, 0., 0., 0., 1.), vec3(.115, .075, .13)), .04); h = smin(h, box(q - vec3(0., -.11, .08), vec3(.085, .07, .04), .03), .05); h = smin(h, box(vec3(abs(q.x) - .115, q.y + .04, q.z + .035), vec3(.012, .07, .02), .01), .02); o = pick(o, V(h, 26.));
  o = pick(o, V(cap(vec3(abs(q.x), q.yz), vec3(.124, .015, -.01), vec3(.12, .02, -.13), .006), 38.)); return o; }`, {
      paint: "c = hex(0x5c2a94); c = mix(c, hex(0xf0c040), step(abs(qB.y - .82 - (qB.z - .2) * .16), .012)); if (qB.z < 0.) c = mix(hex(0x5c2a94), hex(0xf0c040), step(abs(abs(qB.x) - .04), .008));", gloss: 0.68,
      top: "c = mix(hex(0x1c181d), hex(0x3a3236), grime * .8); if (!sleeve) { vec2 u = vec2(abs(q.x), q.y - .27); float wing = max(abs(u.y - u.x * .38 - .01) - .034 + u.x * .16, u.x - .15); wing = max(wing, -max(abs(fract(u.x * 26.) - .5) / 26. - .004, u.y - u.x * .38)); float bird = min(wing, length((u - vec2(0., -.01)) * vec2(1.7, 1.)) - .055); c = mix(c, hex(0xe0a030), step(bird, 0.)); c = mix(c, hex(0xf2e4c8), step(length(u - vec2(0., .058)), .02)); } c = mix(c, hex(0xa8a4a8), step(abs(q.y - .06), .003) * .7); " + SLEEVES,
      legs: ["0xb8b0a8", "0xeae4dc"], boots: ["0x1e181c", "0x44363a"], trim: "0x141116", hair: ["0x120e14", "0x4a4048"], more: "if (id == 38.) return Skin(hex(0xf0b838), .9, .75, .05, 0.);" }) },
};
/** People on foot: never on a bike, always in the way. */
export const WALKERS: Record<string, Outfit> = {
  "pedestrian-0": { ...GANG.baje, ppm: 100, skins: dress(topiHead, { paint: "c = vec3(0.);", top: "c = mix(hex(0xcabf9f), hex(0xece2c8), grime); if (!sleeve) { c = mix(hex(0x2c3650), hex(0x46526e), grime); c = mix(c, c * .6, seam(q.x)); } " + SLEEVES, legs: ["0xb8ac8c", "0xe4d8bc"], boots: ["0x3a2a22", "0x5a4030"], gloves: "0xa86c40", trim: "0x2c3650", gear: TOPI, hair: ["0x4a4446", "0xa8a0a0"] }) },
  "pedestrian-1": { ...GANG.chiya, ppm: 100, skins: dress(braidHead(1), { paint: "c = vec3(0.);", top: "c = mix(hex(0xb8242c), hex(0xd2484a), grime); vec2 f = fract(q.xy * 14.) - .5; c = mix(c, hex(0xf0c048), step(abs(f.x) + abs(f.y), .15)); if (!sleeve) { float s = q.x * .8 + q.y - .3; c = mix(c, hex(0x1f7a54), step(abs(s), .075)); c = mix(c, hex(0xf0c048), step(abs(abs(s) - .07), .01)); } " + SLEEVES, legs: ["0x1f6a4c", "0x3c9470"], boots: ["0x7a4a30", "0x5a3424"], gloves: "0xc68a5e", trim: "0xf0c048", gear: "c = hex(0xe03848);" }) },
  "pedestrian-2": { ...GANG.hero, ppm: 100, skins: dress(/* glsl */ `
V head(vec3 p) { vec3 q = qH; ${SKULL} o = pick(o, V(egg(q - vec3(0., .04, .012), vec3(.126, .135, .145)) - .02 * noise(q * 28.), 26.));
  vec3 u = qT - vec3(0., .26, .2); float bag = box(u, vec3(.13, .18, .07), .05); o = pick(o, V(smin(bag, box(u - vec3(0., -.06, .075), vec3(.09, .075, .025), .025), .02), 39.)); return o; }`, { paint: "c = vec3(0.);", top: "c = mix(hex(0xd8842a), hex(0xeca850), grime); " + SLEEVES, legs: ["0x2c3a5c", "0x56688c"], boots: ["0xd8d0c4", "0x9a8c80"], gloves: "0xc68a5e", trim: "0xb86a20", more: "if (id == 39.) { vec3 u = qT - vec3(0., .26, .2); vec3 c = mix(hex(0x2f6a78), hex(0x4c8c98), grime); c = mix(c, hex(0x1c2c34), max(seam(u.y - .06), seam(abs(u.x) - .1))); return Skin(c, .2, 0., 0., 1.); }" }) },
};
