import type { Pen } from "./pen";

/** Soft light and fog, painted from a few small pictures made once: cheap enough for a street full of lamps. */
const TINTS = { warm: "255,190,96", white: "255,236,196", red: "255,40,30" } as const;
const LAMPS = { brake: ["#fff0e6", "#ff2418", "rgba(255,20,20,0)"], flash: ["#ffffff", "#fff6cf", "rgba(255,240,190,0)"], turn: ["#fff3c4", "#ffae1f", "rgba(255,140,20,0)"] } as const;
export function createGlow(c: Pen) {
  const blobs = new Map<string, HTMLCanvasElement>();
  const blob = (rgb: string, core: number) => {
    let b = blobs.get(rgb);
    if (b) return b;
    b = document.createElement("canvas"); b.width = b.height = 128;
    const g = b.getContext("2d")!, f = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    f.addColorStop(0, `rgba(${rgb},${core})`); f.addColorStop(0.35, `rgba(${rgb},${core * 0.42})`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    blobs.set(rgb, b);
    return b;
  };
  const lamps = new Map<string, HTMLCanvasElement>();
  const lamp = (kind: keyof typeof LAMPS) => {
    let b = lamps.get(kind);
    if (b) return b;
    b = document.createElement("canvas"); b.width = b.height = 128;
    const g = b.getContext("2d")!, f = g.createRadialGradient(64, 64, 0, 64, 64, 64), [core, mid, edge] = LAMPS[kind];
    f.addColorStop(0, core); f.addColorStop(0.28, mid); f.addColorStop(1, edge);
    g.fillStyle = f; g.fillRect(0, 0, 128, 128);
    lamps.set(kind, b);
    return b;
  };
  const stamp = (b: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, alpha: number) => { const was = c.globalAlpha; c.globalAlpha = was * alpha; c.drawImage(b, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = was; };
  return {
    /** A bike's or a car's own small lamp, turned with it. */
    lamp(kind: keyof typeof LAMPS, x: number, y: number, r: number, turn: number, wide = 1) { c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(lamp(kind), -r * wide, -r, r * 2 * wide, r * 2); c.restore(); },
    /** Light falling round a point, adding to what is there. */
    pool(x: number, y: number, rx: number, ry: number, tint: keyof typeof TINTS, alpha: number) {
      c.globalCompositeOperation = "lighter";
      stamp(blob(TINTS[tint], 1), x, y, rx, ry, alpha);
      c.globalCompositeOperation = "source-over";
    },
    fog(x: number, y: number, rx: number, ry: number, rgb: readonly number[], alpha: number) { stamp(blob(rgb.join(","), 1), x, y, rx, ry, Math.max(0, alpha)); },
  };
}
