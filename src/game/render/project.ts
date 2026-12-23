/** focal and horizon are fractions of the view height. */
export type Camera = { x: number; y: number; z: number; focal: number; horizon: number };

/** World point to screen; scale is pixels per metre at that depth. */
export function project(c: Camera, x: number, y: number, z: number, w: number, h: number): { sx: number; sy: number; scale: number } | null {
  const d = z - c.z;
  if (d < 0.5) return null;
  const scale = (c.focal * h) / d;
  return { sx: w / 2 + (x - c.x) * scale, sy: c.horizon * h + (c.y - y) * scale, scale };
}
