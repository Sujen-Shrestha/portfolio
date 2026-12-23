/** Composes the loading, place, busted and portrait art, then runs a paint filter over it. */
import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";
import * as THREE from "three";
import { createBackdrop } from "../../src/game/render/backdrop";
import { caricature, FACES } from "./faces";
import { Kit } from "./kit";
import { riderPoses } from "./riders";
import { PROPS, VEHICLES } from "./things";

const canvas = (w: number, h: number) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });

/** Render a scene in metres, `ppm` pixels each, with the origin at (ox, oy) from the top-left. */
function stage(c: CanvasRenderingContext2D, ppm: number, ox: number, oy: number, build: (k: Kit) => void, line = 0.03, tilt = 0.08) {
  const W = c.canvas.width, H = c.canvas.height;
  gl.setSize(W, H, false);
  const scene = new THREE.Scene();
  const light = (color: number, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(color, i); l.position.set(x, y, z); scene.add(l); };
  light(0xffc890, 2.5, -4, 3, 4); light(0xff3f6a, 1.6, 5, 1, -1.5); light(0x7a6bff, 0.8, 3, 4, 3);
  scene.add(new THREE.HemisphereLight(0xa898ff, 0x5a2f7a, 1.6));
  const cam = new THREE.OrthographicCamera(-ox / ppm, (W - ox) / ppm, oy / ppm, (oy - H) / ppm, 0.1, 100);
  cam.position.set(0, Math.sin(tilt) * 40, Math.cos(tilt) * 40);
  cam.lookAt(0, 0, 0);
  const root = new THREE.Group();
  scene.add(root);
  build(new Kit(root, line));
  gl.render(scene, cam);
  c.drawImage(gl.domElement, 0, 0);
}

/** Kuwahara filter: flattens detail into brush-like dabs while keeping edges crisp. */
function painted(src: HTMLCanvasElement, r: number): HTMLCanvasElement {
  const { width: w, height: h } = src;
  const s = src.getContext("2d")!.getImageData(0, 0, w, h), d = s.data;
  const out = new ImageData(w, h), W1 = w + 1;
  const sum = [0, 1, 2, 3].map(() => new Float64Array(W1 * (h + 1)));
  const val = [0, 0, 0, 0];
  for (let y = 0; y < h; y++) {
    const row = [0, 0, 0, 0];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
      val[0] = d[i]; val[1] = d[i + 1]; val[2] = d[i + 2]; val[3] = l * l;
      for (let k = 0; k < 4; k++) { row[k] += val[k]; sum[k][(y + 1) * W1 + x + 1] = sum[k][y * W1 + x + 1] + row[k]; }
    }
  }
  const area = (k: number, x0: number, y0: number, x1: number, y1: number) => sum[k][y1 * W1 + x1] - sum[k][y0 * W1 + x1] - sum[k][y1 * W1 + x0] + sum[k][y0 * W1 + x0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let best = Infinity, R = 0, G = 0, B = 0;
    for (let q = 0; q < 4; q++) {
      const x0 = Math.max(0, q & 1 ? x : x - r), x1 = Math.min(w, q & 1 ? x + r + 1 : x + 1), y0 = Math.max(0, q & 2 ? y : y - r), y1 = Math.min(h, q & 2 ? y + r + 1 : y + 1);
      const n = (x1 - x0) * (y1 - y0), mr = area(0, x0, y0, x1, y1) / n, mg = area(1, x0, y0, x1, y1) / n, mb = area(2, x0, y0, x1, y1) / n;
      const l = mr * 0.3 + mg * 0.59 + mb * 0.11, v = area(3, x0, y0, x1, y1) / n - l * l;
      if (v < best) { best = v; R = mr; G = mg; B = mb; }
    }
    const i = (y * w + x) * 4, grain = (((x * 13 + y * 7) ^ (x * y)) % 9) - 4;
    out.data[i] = R + grain; out.data[i + 1] = G + grain; out.data[i + 2] = B + grain; out.data[i + 3] = 255;
  }
  const cv = canvas(w, h);
  cv.getContext("2d")!.putImageData(out, 0, 0);
  return cv;
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.globalCompositeOperation = "screen"; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = "source-over";
}
function mood(c: CanvasRenderingContext2D) {
  const { width: w, height: h } = c.canvas;
  const g = c.createRadialGradient(w / 2, h * 0.45, h * 0.3, w / 2, h * 0.5, w * 0.68);
  g.addColorStop(0, "rgba(60,10,90,0)"); g.addColorStop(1, "rgba(24,6,52,.55)");
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}

function gang() {
  const cv = canvas(1600, 1000), c = cv.getContext("2d")!;
  createBackdrop().draw(c, 1600, 1000, 560, 0, 3);
  c.fillStyle = "#3a2350"; c.fillRect(0, 555, 1600, 445);
  stage(c, 134, 1400, 830, (k) => VEHICLES.truck.build(k.group([0, 0, 0], [0, -0.35, 0]), true));
  stage(c, 176, 235, 800, (k) => PROPS.shop.build(k.group([0, 0, 0], [0, 0.18, 0])));
  c.fillStyle = "rgba(60,20,100,.12)"; c.fillRect(0, 0, 1600, 1000);
  glow(c, 330, 640, 420, "rgba(255,160,60,.75)"); glow(c, 1290, 760, 260, "rgba(255,230,150,.6)");
  // Back row, then the front row crowding the frame.
  const at = (name: string, x: number, y: number, ppm: number, tilt: number, turn: number) => stage(c, ppm, x, y, (k) => caricature(k, name, tilt, turn), 0.04);
  at("hero", 560, 410, 118, 0.1, 0.25); at("momo", 1085, 420, 118, -0.08, -0.25); at("yeti", 820, 385, 138, 0.03, 0);
  c.fillStyle = "rgba(50,14,86,.2)"; c.fillRect(0, 0, 1600, 1000);
  at("baje", 400, 610, 142, 0.12, 0.35); at("chiya", 1235, 620, 132, -0.12, -0.4);
  at("thule", 1010, 690, 172, -0.07, -0.18); at("dai", 640, 700, 184, 0.06, 0.16);
  // Chai on the carrom board, front and centre.
  stage(c, 150, 820, 985, (k) => {
    k.box("#d9a15a", [3.1, 0.14, 1.7], [0, 0, 0], [0.55, 0, 0], 0.03);
    for (const s of [-1, 1]) k.box("#6b3a20", [0.14, 0.24, 1.8], [s * 1.55, 0.03, 0], [0.55, 0, 0]);
    k.box("#6b3a20", [3.2, 0.24, 0.14], [0, -0.42, 0.8]);
    const P: [number, number, string][] = [[-0.2, 0.1, "#1a0f2b"], [0.05, 0.15, "#fff4e2"], [-0.05, -0.05, "#e2333a"], [0.35, 0.0, "#1a0f2b"], [-0.45, -0.08, "#fff4e2"]];
    for (const [x, y, col] of P) k.cyl(col, 0.1, 0.1, 0.06, [x, y + 0.08, 0.35], [0.55, 0, 0]);
    for (const x of [-1.05, 1.0]) { k.cyl("#d9803a", 0.2, 0.15, 0.42, [x, 0.36, 0.4]); k.cyl("#f3d9b0", 0.2, 0.2, 0.05, [x, 0.58, 0.4]); }
  });
  c.strokeStyle = "rgba(255,240,225,.5)"; c.lineWidth = 9; c.lineCap = "round";
  for (const x of [662, 970]) for (const d of [-14, 12]) { c.beginPath(); c.moveTo(x + d, 880); c.bezierCurveTo(x + d + 26, 850, x + d - 26, 820, x + d + 8, 780); c.stroke(); }
  mood(c);
  return painted(cv, 3);
}

/** Riders seen from the front: the rear-view bike with a grinning face on top. */
function racer(k: Kit, name: string, bikeColor: string, lean: number) {
  const g = k.group([0, 0, 0], [0, 0, lean]);
  g.torus("#241c33", 0.4, 0.13, [0, 0.52, 0.4], [0, Math.PI / 2, 0]);
  g.box(bikeColor, [0.34, 0.16, 0.7], [0, 1.02, 0.42], [0.1, 0, 0], 0.08);
  for (const s of [-1, 1]) { g.limb("#c4ccdf", [s * 0.17, 0.55, 0.45], [s * 0.2, 1.5, 0.2], 0.05); g.limb("#3a3450", [s * 0.1, 1.55, 0.2], [s * 0.78, 1.62, 0.1], 0.055); g.limb("#2b2f4a", [s * 0.35, 1.2, -0.3], [s * 0.62, 0.62, 0.05], 0.16); g.limb("#3a3450", [s * 0.66, 1.62, 0.1], [s * 0.82, 1.98, 0.05], 0.025); g.box("#8fd0ff", [0.3, 0.18, 0.05], [s * 0.86, 2.03, 0.08]); g.limb(FACES[name].shirt, [s * 0.62, 2.1, -0.15], [s * 0.72, 1.68, 0.12], 0.14); g.ball(FACES[name].skin, 0.16, [s * 0.68, 1.64, 0.16]); }
  g.box(bikeColor, [0.66, 0.52, 0.36], [0, 1.42, 0.35], [0, 0, 0], 0.18); g.ball("#fff4b8", 0.2, [0, 1.42, 0.52], [1, 1, 0.5]);
  caricature(g.group([0, 2.72, 0.1], [0, 0, 0], 0.62), name, -lean * 0.6, 0);
}

function placePokhara() {
  const cv = canvas(1600, 1000), c = cv.getContext("2d")!;
  createBackdrop().draw(c, 1600, 1000, 500, 0.05, 3);
  const lake = c.createLinearGradient(0, 495, 0, 1000);
  ["#ff9a6a", "#b0508e", "#4a4aa8", "#2c3a8a"].forEach((s, i) => lake.addColorStop(i / 3, s));
  c.fillStyle = lake; c.fillRect(0, 495, 1600, 505);
  // The mountain's reflection, broken by ripples.
  c.save(); c.globalAlpha = 0.45; c.translate(0, 1000); c.scale(1, -1); c.drawImage(cv, 0, 60, 1600, 435, 0, 505 - 435 + 0, 1600, 435); c.restore();
  for (let i = 0; i < 90; i++) { c.fillStyle = i % 3 ? "rgba(255,190,130,.35)" : "rgba(60,40,130,.4)"; c.fillRect((i * 367) % 1600, 505 + (i * i * 0.05) % 330, 60 + (i * 53) % 170, 3 + (i % 4)); }
  const boat = (x: number, y: number, ppm: number, turn: number) => stage(c, ppm, x, y, (k) => PROPS.boat.build(k.group([0, 0, 0], [0, turn, 0])), 0.034, 0.2);
  boat(300, 640, 62, 0.2); boat(560, 590, 40, -0.3); boat(150, 760, 92, 0.5);
  // Road sweeping round the shore.
  const road = (pts: number[][], col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); c.bezierCurveTo(...(pts[1] as [number, number, number, number, number, number])); c.lineTo(pts[2][0], pts[2][1]); c.bezierCurveTo(...(pts[3] as [number, number, number, number, number, number])); c.fill(); };
  road([[1600, 520], [1300, 540, 700, 700, 160, 1000], [1600, 1000], [1600, 900, 1600, 700, 1600, 520]], "#8a5a4a");
  road([[1600, 548], [1330, 570, 820, 720, 300, 1000], [1600, 1000], [1600, 900, 1600, 700, 1600, 548]], "#3f365e");
  c.strokeStyle = "#ffc83d"; c.lineWidth = 12; c.setLineDash([70, 50]); c.beginPath(); c.moveTo(1600, 640); c.bezierCurveTo(1350, 680, 1100, 800, 900, 1000); c.stroke(); c.setLineDash([]);
  stage(c, 74, 1430, 640, (k) => PROPS.flags.build(k)); stage(c, 84, 1180, 640, (k) => PROPS.shop.build(k));
  glow(c, 1180, 600, 240, "rgba(255,170,70,.6)");
  c.strokeStyle = "rgba(255,240,255,.4)"; c.lineWidth = 5;
  for (let i = 0; i < 26; i++) { const a = -2.7 + i * 0.09, r = 520 + (i * 97) % 260; c.beginPath(); c.moveTo(860 + Math.cos(a) * r, 700 + Math.sin(a) * r); c.lineTo(860 + Math.cos(a) * (r + 150), 700 + Math.sin(a) * (r + 150)); c.stroke(); }
  stage(c, 176, 1130, 930, (k) => racer(k, "chiya", "#1fb5a6", -0.16), 0.03);
  stage(c, 214, 690, 975, (k) => racer(k, "dai", "#f26a1b", 0.2), 0.03);
  glow(c, 1168, 690, 150, "rgba(255,240,170,.7)"); glow(c, 628, 685, 190, "rgba(255,240,170,.7)");
  mood(c);
  return painted(cv, 3);
}

function busted() {
  const cv = canvas(1600, 1000), c = cv.getContext("2d")!;
  createBackdrop().draw(c, 1600, 1000, 620, 0.9, 3);
  c.fillStyle = "#2b1c46"; c.fillRect(0, 615, 1600, 385);
  c.fillStyle = "rgba(30,10,80,.5)"; c.fillRect(0, 0, 1600, 1000);
  glow(c, 250, 380, 620, "rgba(40,90,255,.85)"); glow(c, 1380, 380, 620, "rgba(255,30,60,.85)");
  for (const x of [190, 1410]) stage(c, 190, x, 960, (k) => PROPS.barrier.build(k));
  stage(c, 215, 1010, 660, (k) => { caricature(k, "player", -0.25, -0.2); }, 0.04);
  stage(c, 235, 590, 560, (k) => { caricature(k, "police", 0.12, 0.3); k.limb("#8fb4e8", [1.0, -1.5, 0.6], [1.35, -0.7, 1.1], 0.26); k.ball("#d2935f", 0.3, [1.4, -0.5, 1.15]); }, 0.04);
  mood(c);
  return painted(cv, 3);
}

/** The bike gives up in a cloud of smoke while the others laugh. */
function wreck() {
  const cv = canvas(1600, 1000), c = cv.getContext("2d")!;
  createBackdrop().draw(c, 1600, 1000, 520, 0.45, 3);
  c.fillStyle = "#4a3050"; c.fillRect(0, 515, 1600, 485);
  c.fillStyle = "#3f365e"; c.beginPath(); c.moveTo(620, 515); c.lineTo(980, 515); c.lineTo(1750, 1000); c.lineTo(-150, 1000); c.fill();
  c.strokeStyle = "#ffc83d"; c.lineWidth = 12; c.setLineDash([60, 46]); c.beginPath(); c.moveTo(800, 520); c.lineTo(800, 1000); c.stroke(); c.setLineDash([]);
  stage(c, 96, 215, 640, (k) => PROPS.shop.build(k.group([0, 0, 0], [0, 0.2, 0])));
  for (const [n, x, y, t] of [["thule", 1330, 420, -0.12], ["momo", 1130, 440, 0.1], ["yeti", 1500, 455, -0.05]] as const) stage(c, 92, x, y, (k) => caricature(k, n, t, -0.3), 0.04);
  c.fillStyle = "rgba(40,14,86,.22)"; c.fillRect(0, 0, 1600, 1000);
  glow(c, 930, 770, 340, "rgba(255,120,40,.8)");
  for (let i = 0; i < 26; i++) { const t = i / 26, x = 900 + Math.sin(i * 1.9) * (22 + t * 60) - t * 60, y = 720 - t * 640, r = 34 + t * 62; c.fillStyle = `rgba(${i % 2 ? "48,38,66" : "84,70,104"},${0.62 - t * 0.42})`; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  stage(c, 268, 1010, 860, (k) => riderPoses("player")["bike-0"](k), 0.03, 0.2);
  for (const [x, y, s] of [[905, 760, 70], [985, 770, 52], [840, 790, 44]]) for (const [col, q] of [["#ff4a1f", 1], ["#ffb52e", 0.62], ["#fff2b0", 0.3]] as const) { c.fillStyle = col; c.beginPath(); c.moveTo(x, y - s * 1.7 * q); c.quadraticCurveTo(x + s * q, y - s * 0.2, x, y + s * 0.5 * q); c.quadraticCurveTo(x - s * q, y - s * 0.2, x, y - s * 1.7 * q); c.fill(); }
  // Parts scattered over the tar.
  stage(c, 200, 800, 900, (k) => { k.torus("#241c33", 0.4, 0.13, [1.9, 0.12, 0.8], [Math.PI / 2 - 0.3, 0, 0]); for (const [x, z, a] of [[-0.3, 0.6, 0.4], [0.5, 0.9, 1.2], [1.2, 0.3, 2]]) k.limb("#c4ccdf", [x, 0, z], [x + Math.cos(a) * 0.3, 0.05, z + Math.sin(a) * 0.3], 0.045); });
  stage(c, 226, 440, 560, (k) => { caricature(k, "loser", -0.2, 0.35); for (const s of [-1, 1]) { k.limb("#2456c9", [s * 1.0, -1.6, 0.5], [s * 1.35, -0.6, 0.7], 0.24); k.limb("#2456c9", [s * 1.35, -0.6, 0.7], [s * 0.95, 0.35, 0.75], 0.2); k.ball("#dda06e", 0.27, [s * 0.95, 0.45, 0.8]); } k.box("#fff4e2", [0.62, 0.2, 0.08], [0.42, 0.62, 1.0], [0, 0.2, 0.5], 0.04); }, 0.04);
  mood(c);
  return painted(cv, 3);
}

function portraits() {
  const names = Object.keys(FACES).filter((n) => n !== "loser"), S = 220, cv = canvas(S * names.length, S), c = cv.getContext("2d")!;
  const tint = ["#3a5fd0", "#3b6ad8", "#c23a86", "#c98a12", "#4f8a4a", "#7a35b8", "#3f86d8", "#a35ad0", "#d0501a"];
  names.forEach((n, i) => {
    const one = canvas(S, S), o = one.getContext("2d")!;
    const g = o.createRadialGradient(S / 2, S * 0.4, 10, S / 2, S / 2, S * 0.8);
    g.addColorStop(0, tint[i]); g.addColorStop(1, "#1d0f38"); o.fillStyle = g; o.fillRect(0, 0, S, S);
    stage(o, 74, S / 2, S * 0.54, (k) => caricature(k, n, 0.06, 0.2), 0.04);
    c.drawImage(painted(one, 1), i * S, 0);
  });
  return cv;
}

/** सडक राजा on a scratched truck plate. */
function logo() {
  const cv = canvas(1000, 460), c = cv.getContext("2d")!;
  const plate = (x: number, y: number, w: number, h: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  c.translate(500, 230); c.rotate(-0.035); c.translate(-500, -230);
  plate(24, 34, 952, 392, 46, "#1a0f2b"); plate(38, 46, 924, 366, 38, "#ffc21f"); plate(56, 64, 888, 330, 28, "#1d7a5a"); plate(70, 78, 860, 302, 22, "#c81f3a");
  for (const x of [128, 872]) for (let i = 0; i < 8; i++) { c.save(); c.translate(x, 305); c.rotate((i * Math.PI) / 4); c.fillStyle = i % 2 ? "#ff8ac0" : "#fff4e2"; c.beginPath(); c.ellipse(0, -25, 11, 22, 0, 0, 7); c.fill(); c.restore(); c.fillStyle = "#ffc21f"; c.beginPath(); c.arc(x, 305, 11, 0, 7); c.fill(); }
  const put = (s: string, y: number, size: number, col: string) => { c.lineJoin = "round"; c.font = `${size}px "Yatra One"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.strokeStyle = "#1a0f2b"; c.lineWidth = size * 0.17; c.strokeText(s, 500, y + 7); c.strokeText(s, 500, y); c.fillStyle = col; c.fillText(s, 500, y); };
  put("सडक राजा", 246, 176, "#ffd23d"); put("SADAK RAJA", 336, 74, "#fff4e2");
  for (const [x, y] of [[92, 100], [908, 100], [92, 358], [908, 358]]) { c.fillStyle = "#1a0f2b"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = "#d9dde8"; c.beginPath(); c.arc(x - 2, y - 2, 7, 0, 7); c.fill(); }
  // Years of gravel.
  c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 110; i++) { const x = (i * 271) % 1000, y = (i * 173) % 460; c.strokeStyle = i % 3 ? "rgba(26,15,43,.35)" : "rgba(255,244,226,.4)"; c.lineWidth = 1 + (i % 3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + ((i * 37) % 60) - 18, y + ((i * 23) % 26) - 8); c.stroke(); }
  return cv;
}

async function run() {
  await Promise.all([document.fonts.load('40px "Yatra One"', "सडक"), document.fonts.load('40px "Yatra One"', "ABC")]);
  const jobs: Record<string, () => HTMLCanvasElement> = { gang, "place-pokhara": placePokhara, busted, wreck, portraits, logo };
  const only = new URLSearchParams(location.search).get("only");
  return Object.fromEntries(Object.entries(jobs).filter(([n]) => !only || new RegExp(only).test(n)).map(([n, f]) => [n, f().toDataURL("image/webp", n === "logo" ? 0.9 : 0.84)]));
}
(window as unknown as { result: unknown }).result = run();
