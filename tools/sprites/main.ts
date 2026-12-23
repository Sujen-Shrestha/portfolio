import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";
import * as THREE from "three";
import { Kit, signs } from "./kit";
import { LOOK_NAMES, riderPoses } from "./riders";
import { SETS } from "./places";
import { COW, pedestrian, PROPS, VEHICLES } from "./things";

type Shot = { name: string; ppm: number; line?: number; view?: [number, number, number]; build: (k: Kit) => void };
const SS = 2; // render big, shrink for clean edges

const shots: Shot[] = [];
for (const look of LOOK_NAMES) for (const [pose, build] of Object.entries(riderPoses(look))) if (pose !== "front" || look !== "player") shots.push({ name: `${look}/${pose}`, ppm: pose === "front" ? 56 : look === "player" || look === "police" ? 104 : 92, build });
for (const [name, v] of Object.entries(VEHICLES)) for (const front of [false, true]) shots.push({ name: `${name}-${front ? "front" : "back"}`, ppm: v.ppm, line: 0.03, build: (k) => { const g = k.group(); g.g.scale.z = v.depth ?? 1; v.build(g, front); } });
shots.push({ name: "cow", ppm: 76, line: 0.026, build: COW });
for (const n of [0, 1, 2]) for (const j of [false, true]) shots.push({ name: `pedestrian-${n}${j ? "-jump" : ""}`, ppm: 64, build: (k) => pedestrian(k, n, j) });
for (const [name, p] of Object.entries(PROPS)) shots.push({ name, ppm: p.ppm, line: p.view && p.ppm < 30 ? 0.045 : name === "gate" ? 0.05 : 0.034, view: p.view, build: p.build });

// ?set=map renders that map's own scenery instead.
const set = new URLSearchParams(location.search).get("set");
if (set) shots.splice(0, shots.length, ...Object.entries(SETS[set]).map(([name, p]) => ({ name, ppm: p.ppm, line: p.view && p.ppm < 30 ? 0.045 : 0.034, view: p.view, build: p.build })));

// ?only=text renders just the matching sprites, for quick looks.
const only = new URLSearchParams(location.search).get("only");
if (only) shots.splice(0, shots.length, ...shots.filter((s) => new RegExp(only).test(s.name)));

async function run() {
  await Promise.all([document.fonts.load('40px "Yatra One"', "सडक राजा"), document.fonts.load('40px "Yatra One"', "ABC")]);
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  const scene = new THREE.Scene();
  // Dusk: a warm low sun, purple shade, and a hot rim.
  const light = (c: number, i: number, x: number, y: number, z: number) => { const l = new THREE.DirectionalLight(c, i); l.position.set(x, y, z); scene.add(l); };
  light(0xffd9a0, 2.3, -3, 5, 4); light(0xff5a6a, 0.9, 5, 2, -1);
  scene.add(new THREE.HemisphereLight(0x9a8cff, 0x5a2f7a, 1.7));

  const out: { name: string; cv: HTMLCanvasElement; w: number; h: number; ax: number; ay: number; ppm: number; panels: number[][] }[] = [];
  for (const s of shots) {
    const [vw, vh, FLOOR] = s.view ?? (s.name === "gate" ? [24, 7, 1.4] : [7, 7, 1.4]);
    const W = Math.round(s.ppm * vw), H = Math.round(s.ppm * vh);
    gl.setSize(W * SS, H * SS, false);
    // Slightly raised view from behind; orthographic so ppm is exact.
    const cam = new THREE.OrthographicCamera(-W / 2 / s.ppm, W / 2 / s.ppm, H / s.ppm - FLOOR, -FLOOR, 0.1, 60);
    const tilt = 0.2;
    cam.position.set(0, Math.sin(tilt) * 20, Math.cos(tilt) * 20);
    cam.lookAt(0, 0, 0);
    const root = new THREE.Group();
    scene.add(root);
    signs.length = 0;
    s.build(new Kit(root, s.line ?? 0.022));
    gl.render(scene, cam);
    // Where each blank panel lands in the picture.
    const spot = (at: THREE.Object3D, x: number, y: number) => { const v = at.localToWorld(new THREE.Vector3(x, y, 0)).project(cam); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]; };
    const panels = signs.map(({ at, w, h }) => { const [cx, cy] = spot(at, 0, 0), [rx] = spot(at, w / 2, 0), [, ty] = spot(at, 0, h / 2); return [cx, cy, 2 * (rx - cx), 2 * (cy - ty)]; });
    scene.remove(root);
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const c = cv.getContext("2d", { willReadFrequently: true })!;
    c.imageSmoothingQuality = "high";
    c.drawImage(gl.domElement, 0, 0, W, H);
    const d = c.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    const crop = document.createElement("canvas");
    crop.width = w; crop.height = h;
    crop.getContext("2d")!.drawImage(cv, -x0, -y0);
    out.push({ name: s.name, cv: crop, w, h, ax: W / 2 - x0, ay: Math.min(h, H - FLOOR * s.ppm - y0 + 4), ppm: s.ppm, panels: panels.map(([cx, cy, w, h]) => [cx - x0, cy - y0, w, h].map(Math.round)) });
  }

  // Shelf packing, tallest first.
  const AW = set ? 1600 : 2560;
  out.sort((a, b) => b.h - a.h);
  let x = 0, y = 0, row = 0;
  const at = out.map((o) => { if (x + o.w + 2 > AW) { x = 0; y += row + 2; row = 0; } const p = [x, y]; x += o.w + 2; row = Math.max(row, o.h); return p; });
  const atlas = document.createElement("canvas");
  atlas.width = AW; atlas.height = y + row;
  const c = atlas.getContext("2d")!;
  out.forEach((o, i) => c.drawImage(o.cv, at[i][0], at[i][1]));
  const json = Object.fromEntries(out.map((o, i) => [o.name, [at[i][0], at[i][1], o.w, o.h, Math.round(o.ax), Math.round(o.ay), o.ppm, ...(o.panels.length ? [o.panels] : [])]]).sort((a, b) => (a[0] as string).localeCompare(b[0] as string)));
  document.body.append(atlas);
  return { image: atlas.toDataURL("image/webp", 0.82), json, size: [atlas.width, atlas.height] };
}
(window as unknown as { result: unknown }).result = run();
