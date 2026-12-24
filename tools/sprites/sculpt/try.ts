/** Quick looks while sculpting: try.html?look=player&poses=lean0,kick-2 */
import { createStudio } from "./studio";
import { sculptPoses, walkerPoses } from "./riders";
import { ANIMALS } from "./animals";
import { VEHICLES } from "./vehicles";
import { SCENERY } from "./scenery";
import { TRUCK } from "./truck";
import { LANDMARKS } from "./landmarks";
import { STREET } from "./street";
import { PROWLERS } from "./prowlers";
const q = new URLSearchParams(location.search), zoom = Number(q.get("zoom") ?? 2);
(window as unknown as { done: unknown }).done = (async () => {
  const shoot = createStudio(), poses = (q.get("poses") ?? "lean0").split(","), t = performance.now();
  for (const look of (q.get("look") ?? "player").split(",")) for (const p of poses) {
    const all: Record<string, import("./studio").Shot> = { ...Object.assign({}, ...Object.values(LANDMARKS), ...Object.values(STREET), ...Object.values(PROWLERS)), ...walkerPoses(), ...TRUCK, ...SCENERY, ...VEHICLES, ...ANIMALS }, shot = look === "any" ? all[p] : sculptPoses(look)[p];
    if (!shot) continue;
    const t0 = performance.now(), { cv } = shoot(shot); console.log(p, Math.round(performance.now() - t0), "ms");
    cv.style.cssText = `width:${cv.width * zoom}px;image-rendering:${zoom > 1 ? "pixelated" : "auto"};margin:8px;vertical-align:bottom`;
    document.body.append(cv);
  }
  return Math.round(performance.now() - t);
})();
