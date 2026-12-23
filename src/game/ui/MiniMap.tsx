import { SEG, type MapDef } from "../sim/types";
import type { HudData } from "./readHud";
import { useText } from "./lang";

/** The route seen from above, traced from the road's own bends. */
const routes = new WeakMap<MapDef, { d: string; at: (z: number) => [number, number] }>();
export function route(map: MapDef) {
  let r = routes.get(map);
  if (r) return r;
  const pts: [number, number][] = [[0, 0]];
  let heading = 0;
  const n = Math.ceil(map.length / SEG);
  for (let i = 0; i < n; i++) { heading += (map.segments[i]?.curve ?? 0) * SEG; const [x, y] = pts[i]; pts.push([x + Math.cos(heading) * SEG, y + Math.sin(heading) * SEG]); }
  // Turn the map so the route runs along the screen.
  const turn = -Math.atan2(pts[n][1], pts[n][0]), cos = Math.cos(turn), sin = Math.sin(turn);
  pts.forEach((p) => { const [x, y] = p; p[0] = x * cos - y * sin; p[1] = x * sin + y * cos; });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const k = Math.min(148 / Math.max(1, Math.max(...xs) - x0), 58 / Math.max(1, Math.max(...ys) - y0));
  const ox = (160 - (Math.max(...xs) - x0) * k) / 2, oy = (70 - (Math.max(...ys) - y0) * k) / 2;
  const fit = pts.map(([x, y]): [number, number] => [ox + (x - x0) * k, oy + (y - y0) * k]);
  r = { d: "M" + fit.filter((_, i) => i % 8 === 0 || i === n).map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L"), at: (z) => fit[Math.max(0, Math.min(n, Math.round(z / SEG)))] };
  routes.set(map, r);
  return r;
}

export function MiniMap({ d }: { d: HudData }) {
  const { t } = useText(), r = route(d.map), dot = (z: number, i: number, cls: string, size: number) => { const [x, y] = r.at(z); return <circle key={cls + i} className={cls} cx={x} cy={y} r={size} />; };
  const end = r.at(d.total);
  return (
    <svg className="sr-map" viewBox="0 0 160 70" role="img" aria-label={t.routeMap}>
      <path d={r.d} className="out" /><path d={r.d} className="in" />
      <rect x={end[0] - 3} y={end[1] - 3} width="6" height="6" className="flag" />
      {d.map.sites?.map((q, i) => dot(q.z, i, "site", 2.4))}
      {d.rivals.map((z, i) => dot(z, i, "rival", 2.6))}{d.cops.map((z, i) => dot(z, i, "cop", 3.4))}{dot(d.gone, 0, "me", 4.6)}
    </svg>
  );
}
