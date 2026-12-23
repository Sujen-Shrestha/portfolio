export type Box = { x: number; y: number; w: number; h: number };
export type Way = "left" | "right" | "up" | "down";

/** Which button an arrow key moves to: the neighbour on that side, or along the reading order at the end of a row. */
export function nextFocus(all: Box[], from: number, way: Way): number {
  const me = all[from], n = all.length;
  const beside = (b: Box) => b.y < me.y + me.h && b.y + b.h > me.y;
  const mid = (b: Box) => b.x + b.w / 2, across = way === "left" || way === "right", on = way === "right" || way === "down" ? 1 : -1;
  const best = (ok: (b: Box) => boolean, cost: (b: Box) => number) => all.reduce((k, b, i) => (i !== from && ok(b) && (k < 0 || cost(b) < cost(all[k])) ? i : k), -1);
  const hit = across
    ? best((b) => beside(b) && (mid(b) - mid(me)) * on > 0, (b) => Math.abs(mid(b) - mid(me)))
    : best((b) => !beside(b) && (b.y - me.y) * on > 0, (b) => Math.round(Math.abs(b.y - me.y) / 8) * 1e4 + Math.abs(mid(b) - mid(me)));
  if (hit >= 0) return hit;
  return across || all.every((b) => b === me || beside(b)) ? (from + on + n) % n : from;
}
/** The way a key points in a menu: arrows, or WASD by position. */
export const wayOf = (e: { key: string; code: string }): Way | undefined => ({ ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down" } as Record<string, Way>)[e.key.startsWith("Arrow") ? e.key : e.code];
