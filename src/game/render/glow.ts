/** Soft light and fog, painted from a few small pictures made once: cheap enough for a street full of lamps. */
const TINTS = { warm: "255,190,96", white: "255,236,196", red: "255,40,30" } as const;
export function createGlow(c: CanvasRenderingContext2D) {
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
  const stamp = (b: HTMLCanvasElement, x: number, y: number, rx: number, ry: number, alpha: number) => { const was = c.globalAlpha; c.globalAlpha = was * alpha; c.drawImage(b, x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = was; };
  return {
    /** Light falling round a point, adding to what is there. */
    pool(x: number, y: number, rx: number, ry: number, tint: keyof typeof TINTS, alpha: number) {
      c.globalCompositeOperation = "lighter";
      stamp(blob(TINTS[tint], 1), x, y, rx, ry, alpha);
      c.globalCompositeOperation = "source-over";
    },
    fog(x: number, y: number, rx: number, ry: number, rgb: readonly number[], alpha: number) { stamp(blob(rgb.join(","), 1), x, y, rx, ry, Math.max(0, alpha)); },
  };
}
