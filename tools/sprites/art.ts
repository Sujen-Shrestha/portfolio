/** Draws the logo. The painted scenes and portraits come from paint.py; see PAINTINGS.md. */
import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";

const canvas = (w: number, h: number) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
/** सडक राजा on a scratched truck plate, with or without the Latin letters. */
function logo(latin: boolean) {
  const cv = canvas(1000, 460), c = cv.getContext("2d")!;
  const plate = (x: number, y: number, w: number, h: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
  c.translate(500, 230); c.rotate(-0.035); c.translate(-500, -230);
  plate(24, 34, 952, 392, 46, "#1a0f2b"); plate(38, 46, 924, 366, 38, "#ffc21f"); plate(56, 64, 888, 330, 28, "#1d7a5a"); plate(70, 78, 860, 302, 22, "#c81f3a");
  for (const x of [128, 872]) for (let i = 0; i < 8; i++) { c.save(); c.translate(x, 305); c.rotate((i * Math.PI) / 4); c.fillStyle = i % 2 ? "#ff8ac0" : "#fff4e2"; c.beginPath(); c.ellipse(0, -25, 11, 22, 0, 0, 7); c.fill(); c.restore(); c.fillStyle = "#ffc21f"; c.beginPath(); c.arc(x, 305, 11, 0, 7); c.fill(); }
  const put = (s: string, y: number, size: number, col: string) => { c.lineJoin = "round"; c.font = `${size}px "Yatra One"`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.strokeStyle = "#1a0f2b"; c.lineWidth = size * 0.17; c.strokeText(s, 500, y + 7); c.strokeText(s, 500, y); c.fillStyle = col; c.fillText(s, 500, y); };
  if (latin) { put("सडक राजा", 246, 176, "#ffd23d"); put("SADAK RAJA", 336, 74, "#fff4e2"); } else put("सडक राजा", 282, 196, "#ffd23d");
  for (const [x, y] of [[92, 100], [908, 100], [92, 358], [908, 358]]) { c.fillStyle = "#1a0f2b"; c.beginPath(); c.arc(x, y, 11, 0, 7); c.fill(); c.fillStyle = "#d9dde8"; c.beginPath(); c.arc(x - 2, y - 2, 7, 0, 7); c.fill(); }
  // Years of gravel.
  c.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 110; i++) { const x = (i * 271) % 1000, y = (i * 173) % 460; c.strokeStyle = i % 3 ? "rgba(26,15,43,.35)" : "rgba(255,244,226,.4)"; c.lineWidth = 1 + (i % 3); c.beginPath(); c.moveTo(x, y); c.lineTo(x + ((i * 37) % 60) - 18, y + ((i * 23) % 26) - 8); c.stroke(); }
  return cv;
}

async function run() {
  await Promise.all([document.fonts.load('40px "Yatra One"', "सडक"), document.fonts.load('40px "Yatra One"', "ABC")]);
  const jobs: Record<string, () => HTMLCanvasElement> = { logo: () => logo(true), "logo-ne": () => logo(false) };
  const only = new URLSearchParams(location.search).get("only");
  return Object.fromEntries(Object.entries(jobs).filter(([n]) => !only || new RegExp(only).test(n)).map(([n, f]) => [n, f().toDataURL("image/webp", 0.9)]));
}
(window as unknown as { result: unknown }).result = run();
