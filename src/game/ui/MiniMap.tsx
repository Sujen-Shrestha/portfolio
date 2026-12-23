import { SEG, type MapDef } from "../sim/types";
import type { HudData } from "./readHud";
import { useText } from "./lang";

/** The route seen from above, traced from the road's own bends. */
const routes = new WeakMap<MapDef, { d: string; at: (z: number, side?: number) => [number, number] }>();
export function route(map: MapDef) {
  let r = routes.get(map);
  if (r) return r;
  const pts: [number, number][] = [[0, 0]];
  let heading = map.loop ? -Math.PI / 2 : 0; // a ring is drawn with north up
  const n = Math.ceil(map.length / SEG);
  for (let i = 0; i < n; i++) { heading += (map.segments[i]?.curve ?? 0) * SEG; const [x, y] = pts[i]; pts.push([x + Math.cos(heading) * SEG, y + Math.sin(heading) * SEG]); }
  // Turn the map so the route runs along the screen.
  const turn = map.loop ? 0 : -Math.atan2(pts[n][1], pts[n][0]), cos = Math.cos(turn), sin = Math.sin(turn);
  pts.forEach((p) => { const [x, y] = p; p[0] = x * cos - y * sin; p[1] = x * sin + y * cos; });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const k = Math.min(148 / Math.max(1, Math.max(...xs) - x0), 58 / Math.max(1, Math.max(...ys) - y0));
  const ox = (160 - (Math.max(...xs) - x0) * k) / 2, oy = (70 - (Math.max(...ys) - y0) * k) / 2;
  const fit = pts.map(([x, y]): [number, number] => [ox + (x - x0) * k, oy + (y - y0) * k]);
  // The arms of a fork swing out to each side of the line.
  const at = (z: number, side = 0): [number, number] => {
    const i = Math.max(0, Math.min(n, Math.round(z / SEG))), f = side ? map.forks?.find((q) => z > q.from && z < q.to) : undefined, p = fit[i];
    if (!f) return p;
    const a = fit[Math.max(0, i - 6)], b = fit[Math.min(n, i + 6)], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, out = 5 * side * Math.sin(Math.PI * Math.min(1, (z - f.from) / (f.to - f.from))) ** 0.6;
    return [p[0] - ((b[1] - a[1]) / len) * out, p[1] + ((b[0] - a[0]) / len) * out];
  };
  const line = (from: number, to: number, side = 0) => { const steps = Math.max(2, Math.ceil((to - from) / 40)); return "M" + Array.from({ length: steps + 1 }, (_, k) => at(from + ((to - from) * k) / steps, side).map((v) => v.toFixed(1)).join(",")).join("L"); };
  let d = "", from = 0;
  for (const f of map.forks ?? []) { d += line(from, f.from) + line(f.from, f.to, -1) + line(f.from, f.to, 1); from = f.to; }
  r = { d: d + line(from, map.length), at };
  routes.set(map, r);
  return r;
}

export function MiniMap({ d, ...box }: { d: HudData; x: number; y: number; width: number; height: number }) {
  const { t } = useText(), r = route(d.map), dot = (z: number, i: number, cls: string, size: number) => { const [x, y] = r.at(z, cls === "me" ? d.side : 0); return <circle key={cls + i} className={cls} cx={x} cy={y} r={size} />; };
  const end = r.at(d.total);
  return (
    <svg {...box} className="sr-map" viewBox="0 0 160 70" role="img" aria-label={t.routeMap}>
      <path d={r.d} className="out" /><path d={r.d} className="in" />
      <rect x={end[0] - 3} y={end[1] - 3} width="6" height="6" className="flag" />
      {d.map.sites?.map((q, i) => dot(q.z, i, "site", 2.4))}
      {d.rivals.map((z, i) => dot(z, i, "rival", 2.6))}{d.cops.map((z, i) => dot(z, i, "cop", 3.4))}{dot(d.gone, 0, "me", 4.6)}
    </svg>
  );
}
