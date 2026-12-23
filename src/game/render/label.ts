/** Words painted once and kept as a picture: lettering is the slowest thing a canvas does. */
export type Label = { cv: HTMLCanvasElement; /** Width and height of the picture, for letters one pixel high. */ w: number; h: number };
const made = new Map<string, Label>();
export function label(text: string, color: string, px = 72, ink?: string): Label {
  const key = `${text}|${color}|${px}|${ink ?? ""}`;
  let l = made.get(key);
  if (l) return l;
  if (made.size > 300) made.clear();
  const font = `${px}px "Yatra One", sans-serif`, cv = document.createElement("canvas"), c = cv.getContext("2d")!;
  c.font = font;
  cv.width = Math.ceil(c.measureText(text).width + px * 0.4); cv.height = Math.ceil(px * 1.8);
  c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round";
  if (ink) { c.lineWidth = px * 0.2; c.strokeStyle = ink; c.strokeText(text, cv.width / 2, cv.height / 2); }
  c.fillStyle = color; c.fillText(text, cv.width / 2, cv.height / 2);
  made.set(key, (l = { cv, w: cv.width / px, h: cv.height / px }));
  return l;
}
