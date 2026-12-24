/** The painted truck: a sculpted body carrying a hand-painted tailgate and face. */
import type { Sculpture, Shot } from "./studio";

type C = CanvasRenderingContext2D;
const RED = "#a51f22", GOLD = "#e0a02c", TEAL = "#1c6a68", CREAM = "#efe2c0", INK = "#1c1216", BLUE = "#23467e", GREEN = "#2c6a3a", PINK = "#d9587c";
const lotus = (c: C, x: number, y: number, r: number) => {
  for (const [n, k, col, edge] of [[7, 1, PINK, "#8c2747"], [5, 0.72, "#f0a0b0", "#b84868"], [3, 0.45, CREAM, "#d88a98"]] as [number, number, string, string][]) for (let i = 0; i < n; i++) {
    const a = ((i - (n - 1) / 2) / Math.max(1, n - 1)) * 2.5; c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-r * 0.32 * k - r * 0.06, -r * 0.6 * k, 0, -r * k); c.quadraticCurveTo(r * 0.32 * k + r * 0.06, -r * 0.6 * k, 0, 0);
    c.fillStyle = col; c.fill(); c.strokeStyle = edge; c.lineWidth = r * 0.045; c.stroke(); c.restore();
  }
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + s * r * 0.7, y - r * 0.05, x + s * r * 1.15, y + r * 0.22); c.quadraticCurveTo(x + s * r * 0.5, y + r * 0.4, x, y); c.fillStyle = GREEN; c.fill(); c.strokeStyle = "#163a20"; c.lineWidth = r * 0.04; c.stroke(); }
};
const eye = (c: C, x: number, y: number, r: number, s: number) => {
  const lid = (k: number) => { c.beginPath(); c.moveTo(x - s * r * 1.25 * k, y + r * 0.2 * k); c.quadraticCurveTo(x - s * r * 0.1, y - r * 1.05 * k, x + s * r * 1.3 * k, y - r * 0.08); c.quadraticCurveTo(x + s * r * 0.15, y + r * 0.85 * k, x - s * r * 1.25 * k, y + r * 0.2 * k); };
  lid(1.13); c.fillStyle = INK; c.fill(); lid(0.95); c.fillStyle = "#f6efdc"; c.fill(); c.save(); c.clip();
  c.fillStyle = "#7a3f16"; c.beginPath(); c.arc(x, y - r * 0.06, r * 0.42, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(x, y - r * 0.06, r * 0.22, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(x - r * 0.12, y - r * 0.2, r * 0.09, 0, 7); c.fill(); c.restore();
  c.strokeStyle = INK; c.lineWidth = r * 0.15; c.lineCap = "round"; c.beginPath(); c.moveTo(x - s * r * 1.2, y - r * 0.6); c.quadraticCurveTo(x, y - r * 1.45, x + s * r * 1.45, y - r * 0.75); c.stroke();
};
const peacock = (c: C, x: number, y: number, r: number, s: number) => {
  c.save(); c.translate(x, y); c.scale(s, 1);
  for (let i = 0; i < 7; i++) { c.save(); c.rotate(-0.5 - i * 0.2); c.strokeStyle = GREEN; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * 1.05); c.stroke(); for (const [k, col] of [[0.17, GREEN], [0.12, GOLD], [0.07, BLUE]] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.ellipse(0, -r * 1.05, r * k * 0.8, r * k * 1.2, 0, 0, 7); c.fill(); } c.restore(); }
  c.fillStyle = "#2f9a94"; c.beginPath(); c.moveTo(-r * 0.2, r * 0.12); c.quadraticCurveTo(r * 0.45, r * 0.3, r * 0.34, -r * 0.5); c.quadraticCurveTo(r * 0.36, -r * 0.8, r * 0.52, -r * 0.7); c.lineTo(r * 0.7, -r * 0.62); c.quadraticCurveTo(r * 0.5, -r * 0.5, r * 0.56, -r * 0.2); c.quadraticCurveTo(r * 0.5, r * 0.42, -r * 0.2, r * 0.12); c.fill(); c.strokeStyle = INK; c.lineWidth = r * 0.04; c.stroke();
  c.fillStyle = CREAM; c.beginPath(); c.arc(r * 0.5, -r * 0.64, r * 0.045, 0, 7); c.fill(); c.restore();
};
const border = (c: C, x: number, y: number, w: number, h: number, t: number) => { // diamonds between two gold lines
  c.fillStyle = TEAL; c.fillRect(x, y, w, h); const nx = Math.round(w / t), ny = Math.round(h / t);
  const gem = (px: number, py: number, i: number) => { for (const [k, col] of [[0.46, [RED, CREAM, GOLD][i % 3]], [0.2, INK]] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.moveTo(px, py - t * k); c.lineTo(px + t * k, py); c.lineTo(px, py + t * k); c.lineTo(px - t * k, py); c.fill(); } };
  for (let i = 0; i < nx; i++) for (const q of [y + t / 2, y + h - t / 2]) gem(x + ((i + 0.5) * w) / nx, q, i);
  for (let i = 1; i < ny - 1; i++) for (const q of [x + t / 2, x + w - t / 2]) gem(q, y + ((i + 0.5) * h) / ny, i);
  c.strokeStyle = GOLD; c.lineWidth = t * 0.14; c.strokeRect(x, y, w, h); c.strokeRect(x + t, y + t, w - t * 2, h - t * 2);
};
const worn = (c: C, w: number, h: number, seed = 5) => { // scratches, chips and road dust
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { c.fillStyle = r() < 0.5 ? "rgba(60,34,24,.5)" : "rgba(230,205,170,.32)"; const x = r() * w, y = r() ** 0.6 * h; c.fillRect(x, y, 1 + r() * 5, 1 + r() * 3); }
  c.lineWidth = 1.2; for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(35,18,16,${r() * 0.45})`; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 70, y + r() * 16); c.stroke(); }
  const g = c.createLinearGradient(0, h * 0.45, 0, h); g.addColorStop(0, "rgba(120,84,56,0)"); g.addColorStop(1, "rgba(120,84,56,.55)"); c.fillStyle = g; c.fillRect(0, 0, w, h);
};
const PX = 400, canvas = (w: number, h: number, draw: (c: C, w: number, h: number) => void) => { const cv = document.createElement("canvas"); cv.width = Math.round(w * PX); cv.height = Math.round(h * PX); const c = cv.getContext("2d")!; draw(c, cv.width, cv.height); return cv; };

/** The tailgate: 2.36 m by 1.9 m. Two bare panels wait for the game's own lettering. */
const tailgate = () => canvas(2.36, 1.9, (c, w, h) => {
  c.fillStyle = RED; c.fillRect(0, 0, w, h);
  border(c, 0, 0, w, h, 44);
  c.fillStyle = "#7d1519"; c.fillRect(60, 66, w - 120, 146); c.strokeStyle = GOLD; c.lineWidth = 7; c.strokeRect(60, 66, w - 120, 146); // upper lettering
  c.fillStyle = BLUE; c.fillRect(60, 232, w - 120, 270); c.strokeRect(60, 232, w - 120, 270);
  for (let i = 0; i < 9; i++) { c.save(); c.translate(w / 2, 372); c.rotate((i - 4) * 0.36); c.fillStyle = i % 2 ? "#2f5fa0" : "#c98a26"; c.beginPath(); c.moveTo(-14, 0); c.lineTo(0, -128); c.lineTo(14, 0); c.fill(); c.restore(); }
  eye(c, w / 2 - 128, 368, 72, -1); eye(c, w / 2 + 128, 368, 72, 1); lotus(c, w / 2, 440, 66);
  peacock(c, 148, 442, 96, 1); peacock(c, w - 148, 442, 96, -1);
  c.fillStyle = CREAM; c.fillRect(60, 522, w - 120, 128); c.fillStyle = "#1d5a4a"; c.fillRect(70, 532, w - 140, 108); // lower lettering
  c.strokeStyle = GOLD; c.strokeRect(60, 522, w - 120, 128);
  for (const x of [w * 0.335, w * 0.665]) { c.fillStyle = "rgba(20,10,14,.55)"; c.fillRect(x - 3, 220, 6, 24); c.fillRect(x - 3, 505, 6, 14); }
  for (let i = 0; i < 26; i++) for (const y of [56, 219, 512, 660]) { c.fillStyle = "#d8c9a8"; c.beginPath(); c.arc(40 + (i * (w - 80)) / 25, y, 3.4, 0, 7); c.fill(); }
  worn(c, w, h);
});
/** The face: crown board, windscreen surround and grille, 2.4 m by 2.7 m. */
const face = () => canvas(2.4, 2.7, (c, w, h) => {
  c.fillStyle = "#b8421c"; c.fillRect(0, 0, w, h);
  border(c, 0, 0, w, 330, 40); c.fillStyle = "#7d1519"; c.fillRect(150, 74, w - 300, 182); c.strokeStyle = GOLD; c.lineWidth = 8; c.strokeRect(150, 74, w - 300, 182); lotus(c, 98, 196, 50); lotus(c, w - 98, 196, 50);
  c.fillStyle = TEAL; c.fillRect(0, 330, w, 26); for (let i = 0; i < 32; i++) { c.fillStyle = i % 2 ? CREAM : GOLD; c.beginPath(); c.arc((i + 0.5) * (w / 32), 356, 15, 0, Math.PI); c.fill(); }
  const y = 690; c.fillStyle = BLUE; c.fillRect(30, y - 6, w - 60, 40); for (let i = 0; i < 18; i++) { c.fillStyle = i % 2 ? GOLD : CREAM; c.beginPath(); c.moveTo(40 + i * 49, y + 30); c.lineTo(64 + i * 49, y); c.lineTo(88 + i * 49, y + 30); c.fill(); }
  lotus(c, 118, y + 128, 50); lotus(c, w - 118, y + 128, 50);
  worn(c, w, h, 9);
});

const COMMON = /* glsl */ `
uniform sampler2D art;
float relief(vec3 p, float id) { if (id == 45.) return (fbm(vec3(p.x * 3., p.y * 5., p.z * 2.)) - .5) * .09 ; if (id == 46.) return noise(p * 45.) * .008; return noise(p * 22.) * .003; }
V wheels(vec3 p) { vec3 q = vec3(abs(p.x) - .93, p.y - .5, p.z); V o = V(9., 0.);
  for (int i = 0; i < 2; i++) { vec3 u = q - vec3(0., 0., i == 0 ? -.1 : -2.4); float a = atan(u.y, u.z), r = length(u.yz);
    o = pick(o, V(tubeX(u, .47, .15) - .03 + .012 * smoothstep(.2, .6, sin(a * 26. + sign(u.x) * 1.5)) * smoothstep(.42, .47, r), 40.)); }
  return o; }
Skin iron(vec3 p, vec3 n, float id) { float g = fbm(p * 5.);
  if (id == 40.) return Skin(mix(hex(0x2a262a), hex(0x7a6350), g * .75), .12, 0., 0., 0.);
  if (id == 41.) return Skin(mix(hex(0x38323a), hex(0x7a5136), smoothstep(.4, .7, g)), .3, .1, 0., 1.);
  if (id == 42.) return Skin(hex(0xd21c1c) * (.75 + .35 * step(.2, abs(fract(p.x * 24.) - .5))), .8, 0., .35, 0.);
  if (id == 43.) return Skin(hex(0xe8921e), .8, 0., .2, 0.);
  if (id == 45.) return Skin(mix(hex(0x5e6440), hex(0x3c4430), g) * (1. - .45 * line(fract(p.x * 1.1 + .5) - .5, .02)), .16, 0., 0., 1.);
  if (id == 46.) return Skin(mix(hex(0xb99a5e), hex(0x8a6e42), g), .05, 0., 0., 1.);
  if (id == 47.) return Skin(mix(hex(0xd8d4cc), hex(0x8a6a50), smoothstep(.5, .8, g)), .85, .7, 0., 0.);
  if (id == 48.) return Skin(mix(hex(0x3a3a40), hex(0x26222a), g), .3, 0., 0., 0.);
  return Skin(vec3(.5), .2, 0., 0., 0.); }
float tarp(vec3 p, float y) { vec3 q = p - vec3(0., y, -.85); float hang = .1 * sin(p.x * 5.) * sin(p.x * 2.3 + 1.); return (box(q - vec3(0., .05 * cos(q.x * 1.6) + .03 * sin(q.z * 3. + q.x * 2.), 0.), vec3(1.23, .24 + hang * .2, 1.0), .16)) * .7; }
`;
const BACK = COMMON + /* glsl */ `
V map(vec3 p) {
  float m = abs(p.x); vec3 q = vec3(m, p.yz); V o = wheels(p);
  float gate = box(p - vec3(0., 1.78, .16), vec3(1.18, .95, .04), .012);
  o = pick(o, V(gate, 44.));
  o = pick(o, V(box(p - vec3(0., 1.78, -1.7), vec3(1.2, .95, 1.8), .03), 49.));
  // posts, ribs, chains and hinges
  o = pick(o, V(box(q - vec3(1.19, 1.8, .17), vec3(.055, 1.02, .075), .02), 47.));
  o = pick(o, V(box(q - vec3(.39, .86, .21), vec3(.03, .09, .03), .01), 47.));
  o = pick(o, V(cap(q, vec3(1.17, 1.62, .26), vec3(.98, .86, .28), .014) + .006 * sin(p.y * 70.), 47.));
  o = pick(o, V(box(p - vec3(0., .75, .1), vec3(1.2, .08, .16), .02), 41.));
  o = pick(o, V(min(tarp(p, 2.98), 9.), 45.));
  o = pick(o, V(smin(smin(egg(p - vec3(-.62, 3.3, -.8), vec3(.46, .2, .4)), egg(p - vec3(.3, 3.34, -.9), vec3(.5, .24, .42)), .05), egg(p - vec3(.86, 3.27, -.7), vec3(.3, .16, .36)), .04), 46.));
  o = pick(o, V(min(cap(q, vec3(.3, 3.2, .17), vec3(.62, 2.72, .2), .013), cap(q, vec3(.3, 3.2, .17), vec3(0., 2.72, .2), .013)), 46.)); // ropes
  // lamps, mudflaps, bumper, axle
  o = pick(o, V(box(q - vec3(.98, .77, .28), vec3(.13, .055, .03), .02), 42.));
  o = pick(o, V(box(q - vec3(.76, .77, .28), vec3(.065, .055, .03), .02), 43.));
  o = pick(o, V(box(q - vec3(.93, .42, .16), vec3(.2, .25, .012), .01), 48.));
  o = pick(o, V(box(p - vec3(0., .5, .2), vec3(.66, .05, .05), .015), 47.));
  o = pick(o, V(min(tubeX(p - vec3(0., .5, -.1), .07, .8), ball(p, vec3(0., .5, -.1), .19)), 41.));
  // black plaits of hair and thread hung against the evil eye
  o = pick(o, V((cone(q, vec3(1.19, 1.2, .3), vec3(1.19, .82, .3), .035, .06) + .008 * sin(p.y * 90.)), 50.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  if (id == 44. && n.z > .5) { vec3 c = pow(texture(art, vec2(p.x / 2.36 + .5, (p.y - .83) / 1.9)).rgb, vec3(2.2)); return Skin(c, .5, 0., .05, 0.); }
  if (id == 44. || id == 49.) return Skin(mix(hex(0xa8431c), hex(0x5a3020), fbm(p * 6.)), .4, 0., 0., 0.);
  if (id == 48.) { vec2 u = vec2(abs(p.x) - .93, p.y - .4); return Skin(mix(hex(0x2c2a30), hex(0xb8232a), step(length(u * vec2(1., .9)), .08) ), .2, 0., 0., 0.); }
  if (id == 50.) return Skin(mix(hex(0x1c1820), hex(0xb8222a), step(1.08, p.y)), .2, 0., 0., 0.);
  return iron(p, n, id);
}`;
const FRONT = COMMON + /* glsl */ `
V map(vec3 p) {
  float m = abs(p.x); vec3 q = vec3(m, p.yz); V o = wheels(p - vec3(0., 0., -.5));
  float cab = smax(box(p - vec3(0., 1.55, -.55), vec3(1.18, .98, .7), .13), -box(q - vec3(.5, 1.93, .2), vec3(.44, .31, .14), .07), .02);
  o = pick(o, V(cab, 44.));
  o = pick(o, V(box(q - vec3(.5, 1.93, .06), vec3(.45, .32, .02), .06), 51.));
  o = pick(o, V(box(p - vec3(0., 2.78, -.3), vec3(1.2 , .41 - .12 * p.x * p.x, .3), .05), 44.));
  o = pick(o, V(box(p - vec3(0., 1.85, -2.6), vec3(1.2, .9, 1.6), .03), 49.));
  o = pick(o, V(tarp(p - vec3(0., 0., -.6), 3.05), 45.));
  // grille, badge, lamps in chrome, twin-tone bumper
  o = pick(o, V(box(p - vec3(0., 1.09, .14), vec3(.52, .27, .05), .05), 47.));
  o = pick(o, V(box(p - vec3(0., 1.09, .19), vec3(.46, .21, .01), .02) + .012 * step(.5, fract(p.y * 13.)), 48.));
  o = pick(o, V(tubeZ(p - vec3(0., 1.12, .2), .1, .012), 47.));
  o = pick(o, V(tubeZ(q - vec3(.84, 1.05, .16), .155, .05) - .01, 47.));
  o = pick(o, V(egg(q - vec3(.84, 1.05, .21), vec3(.135, .135, .05)), 52.));
  o = pick(o, V(box(p - vec3(0., .64, .16), vec3(1.2, .12, .09), .03), 53.));
  o = pick(o, V(box(q - vec3(1.0, .82, .2), vec3(.09, .04, .02), .015), 43.));
  // wipers, mirrors, visor, marigolds
  o = pick(o, V(cap(q, vec3(.2, 1.62, .15), vec3(.66, 1.82, .13), .011), 48.));
  o = pick(o, V(min(cap(q, vec3(1.15, 2.2, .1), vec3(1.4, 2.1, .2), .016), box(q - vec3(1.42, 1.93, .2), vec3(.075, .17, .025), .03)), 48.));
  float s = p.x * 11.; o = pick(o, V((length(vec3((fract(s) - .5) / 11., p.y - 2.27 + .13 * cos(p.x * 5.2), p.z - .21)) - .047 - .006 * noise(p * 80.)) * .7 + step(1.05, m) * 2., 54.));
  return o;
}
Skin skinAt(vec3 p, vec3 n, float id) {
  if (id == 44. && n.z > .3) { vec3 c = pow(texture(art, vec2(p.x / 2.4 + .5, (p.y - .5) / 2.7)).rgb, vec3(2.2)); return Skin(c, .75, .02, .04, 0.); }
  if (id == 44. || id == 49.) return Skin(mix(hex(0xa8431c), hex(0x5a3020), fbm(p * 6.)), .4, 0., 0., 0.);
  if (id == 51.) { float fig = smoothstep(.02, .0, length((p.xy - vec2(-.48, 1.8)) * vec2(1., .8)) - .17); vec3 c = mix(hex(0x20283a), hex(0x8aa4bc), smoothstep(.02, .05, abs(fract((p.x + p.y) * .8) - .5) - .3) * .5); return Skin(mix(c, hex(0x14101a), fig * .8), .95, .15, 0., 0.); }
  if (id == 52.) return Skin(hex(0xfff0c0), .9, 0., .6, 0.);
  if (id == 53.) return Skin(mix(hex(0x20201f), hex(0xd89a24), step(.5, fract((p.x + p.y) * 4.))), .4, 0., 0., 0.);
  if (id == 54.) return Skin(mix(hex(0xe8761a), hex(0xf2b52c), step(.5, fract(floor(p.x * 11.) * .5))), .1, 0., .1, 0.);
  return iron(p, n, id);
}`;

const make = (key: string, map: string): Sculpture => ({ key, map });
export const TRUCK: Record<string, Shot & { panels: number[][] }> = {
  // Panels: middle across and up, and depth, then width and height, in metres.
  "truck-back": { sculpture: make("truck-back", BACK), values: {}, get art() { return tailgate(); }, room: [3.4, 5, 0.6], ppm: 84, panels: [[0, 0.83 + 1.9 - 0.3475, 0.2, 2.0, 0.34], [0, 0.83 + 1.9 - 1.465, 0.2, 2.0, 0.28]] },
  "truck-front": { sculpture: make("truck-front", FRONT), values: {}, get art() { return face(); }, room: [3.4, 5.4, 0.6], ppm: 84, panels: [[0, 0.5 + 2.7 - 0.4125, 0, 1.6, 0.44]] },
};
