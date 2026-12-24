import { ANIMALS } from "./sculpt/animals";
import { DASH, DASH_SIZE } from "./sculpt/dash";
import { LANDMARKS } from "./sculpt/landmarks";
import { PROWLERS } from "./sculpt/prowlers";
import { sculptPoses, SCULPTED, walkerPoses } from "./sculpt/riders";
import { SCENERY } from "./sculpt/scenery";
import { STREET } from "./sculpt/street";
import { createStudio, fallsAt, type Shot } from "./sculpt/studio";
import { TRUCK } from "./sculpt/truck";
import { VEHICLES } from "./sculpt/vehicles";

/** Something to draw; panels are the blank signs the game letters, in metres. */
type Piece = Shot & { panels?: readonly (readonly number[])[] };
const FIRST = ["player", "police", "dai"]; // the riders met first
const riders = (looks: string[]): Record<string, Piece> => Object.fromEntries(looks.flatMap((look) => Object.entries(sculptPoses(look)).map(([pose, s]) => [`${look}/${pose}`, s])));

// ?set= names the sheet: crew has the first riders, all traffic, beasts and trees; gang everyone else; a map's own has its landmarks and houses. Without one, what stands beside every road.
const params = new URLSearchParams(location.search), set = params.get("set"), only = params.get("only");
const pieces: Record<string, Piece> =
  set === "crew" ? { ...riders(FIRST), ...TRUCK, ...VEHICLES, ...SCENERY, ...ANIMALS, ...walkerPoses() }
  : set === "gang" ? riders(SCULPTED.filter((look) => !FIRST.includes(look)))
  : set ? { ...LANDMARKS[set], ...STREET[set], ...PROWLERS[set] } : STREET.shared;
const GRAND = 1.12; // riders are drawn a little larger than life, to carry the picture

async function run() {
  const shoot = createStudio();
  if (set === "dash") { // one picture, not a sheet: it has to line up with what the game draws over it
    const p = shoot(DASH), [w, h] = DASH_SIZE.map((m) => m * DASH.ppm), cv = Object.assign(document.createElement("canvas"), { width: w, height: h });
    cv.getContext("2d")!.drawImage(p.cv, w / 2 - p.ax, h - p.ay + 0.04 * DASH.ppm);
    document.body.append(cv);
    return { image: cv.toDataURL("image/webp", 0.86), json: null, size: [w, h] };
  }
  // ?only=text draws just the matching sprites, for quick looks.
  const out = Object.entries(pieces).filter(([name]) => !only || new RegExp(only).test(name)).map(([name, s]) => {
    const p = shoot(s);
    const panels = (s.panels ?? []).map(([x, y, z, w, h]) => { const [px, py] = fallsAt(x, y, z, s.ppm); return [p.ax + px, p.ay - py - 0.04 * s.ppm, w * s.ppm, h * s.ppm * Math.cos(0.2)].map(Math.round); });
    return { name, ...p, ppm: name.includes("/") ? Math.round(s.ppm / GRAND) : s.ppm, panels };
  });

  // Shelf packing, tallest first.
  const AW = 2560;
  out.sort((a, b) => b.h - a.h);
  let x = 0, y = 0, row = 0;
  const at = out.map((o) => { if (x + o.w + 2 > AW) { x = 0; y += row + 2; row = 0; } const p = [x, y]; x += o.w + 2; row = Math.max(row, o.h); return p; });
  const atlas = document.createElement("canvas");
  atlas.width = AW; atlas.height = y + row;
  const c = atlas.getContext("2d")!;
  out.forEach((o, i) => c.drawImage(o.cv, at[i][0], at[i][1]));
  const json = Object.fromEntries(out.map((o, i) => [o.name, [at[i][0], at[i][1], o.w, o.h, Math.round(o.ax), Math.round(o.ay), o.ppm, ...(o.panels.length ? [o.panels] : [])]]).sort((a, b) => (a[0] as string).localeCompare(b[0] as string)));
  document.body.append(atlas);
  return { image: atlas.toDataURL("image/webp", 0.68), json, size: [atlas.width, atlas.height] };
}
(window as unknown as { result: unknown }).result = run();
