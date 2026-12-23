/** Small modelling kit: painted-looking primitives with ink outlines. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];
const INK = 0x1a0f2b;

const ramp = new THREE.DataTexture(new Uint8Array([70, 120, 185, 235, 255]), 5, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter;
ramp.needsUpdate = true;

const mats = new Map<string, THREE.Material>();
const paint = (color: string | THREE.Texture) => {
  if (typeof color !== "string") return new THREE.MeshBasicMaterial({ map: color, transparent: true });
  if (!mats.has(color)) mats.set(color, new THREE.MeshToonMaterial({ color, gradientMap: ramp }));
  return mats.get(color)!;
};
const outline = (t: number) => new THREE.ShaderMaterial({
  side: THREE.BackSide,
  uniforms: { t: { value: t }, c: { value: new THREE.Color(INK) } },
  vertexShader: "uniform float t; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vec3 n = normalize(normalMatrix*normal); p.xyz += n*t; gl_Position = projectionMatrix*p; }",
  fragmentShader: "uniform vec3 c; void main(){ gl_FragColor = vec4(c,1.); }",
});
const INKED = new Map<number, THREE.Material>();
const ink = (t: number) => { if (!INKED.has(t)) INKED.set(t, outline(t)); return INKED.get(t)!; };

export class Kit {
  constructor(public g: THREE.Object3D, public line = 0.022) {}
  add(geo: THREE.BufferGeometry, color: string | THREE.Texture, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1], line = this.line) {
    const m = new THREE.Mesh(geo, paint(color));
    m.position.set(...p); m.rotation.set(...r); m.scale.set(...s);
    if (line) m.add(new THREE.Mesh(geo, ink(line)));
    this.g.add(m);
    return m;
  }
  box(color: string, size: V3, p: V3, r: V3 = [0, 0, 0], round = 0.04) {
    return this.add(new RoundedBoxGeometry(...size, 3, Math.min(round, ...size.map((x) => x / 2.01))), color, p, r);
  }
  ball(color: string, radius: number, p: V3, s: V3 = [1, 1, 1], r: V3 = [0, 0, 0]) { return this.add(new THREE.SphereGeometry(radius, 24, 18), color, p, r, s); }
  cyl(color: string, r1: number, r2: number, h: number, p: V3, r: V3 = [0, 0, 0]) { return this.add(new THREE.CylinderGeometry(r1, r2, h, 24), color, p, r); }
  cone(color: string, radius: number, h: number, p: V3, r: V3 = [0, 0, 0]) { return this.add(new THREE.ConeGeometry(radius, h, 20), color, p, r); }
  torus(color: string, radius: number, tube: number, p: V3, r: V3 = [0, 0, 0]) { return this.add(new THREE.TorusGeometry(radius, tube, 12, 32), color, p, r); }
  /** A capsule from a to b. */
  limb(color: string, a: V3, b: V3, radius: number) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const m = this.add(new THREE.CapsuleGeometry(radius, Math.max(0.001, va.distanceTo(vb)), 6, 14), color);
    m.position.copy(va).lerp(vb, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
    return m;
  }
  /** A flat painted panel facing the camera. */
  panel(w: number, h: number, p: V3, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, r: V3 = [0, 0, 0]) {
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = Math.round((512 * h) / w);
    draw(cv.getContext("2d")!, cv.width, cv.height);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return this.add(new THREE.PlaneGeometry(w, h), t, p, r, [1, 1, 1], 0);
  }
  group(p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s = 1) {
    const g = new THREE.Group();
    g.position.set(...p); g.rotation.set(...r); g.scale.setScalar(s);
    this.g.add(g);
    return new Kit(g, this.line);
  }
}

export const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, maxW?: number) => {
  c.font = `${size}px "Yatra One"`;
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color;
  c.fillText(s, x, y, maxW);
};
