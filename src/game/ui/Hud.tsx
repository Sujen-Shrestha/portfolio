import { ART } from "../load";
import { heatLevel } from "../sim/police";
import { position } from "../sim/race";
import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { COUNTDOWN, SEG, TICKS, type MapDef, type RaceState } from "../sim/types";

export type HudData = {
  map: MapDef; place: number; of: number; kmh: number; gone: number; total: number; stamina: number; frame: number; weapon: string | null; armed: boolean; lean: number;
  heat: number; police: number | null; cops: number[]; foe: { name: string; stamina: number } | null; rivals: number[]; count: string | null; warn: string | null;
};
const WEAPONS = { lathi: "Lathi · लाठी", chain: "Chain · साङ्लो", umbrella: "Umbrella · छाता" };
const COUNT = ["३", "२", "१"];
const MAX_KMH = 160;

export function readHud(s: RaceState): HudData {
  const p = s.riders[0];
  const rivals = s.riders.filter((r) => r.kind === "rival");
  const near = rivals.filter((r) => Math.abs(r.z - p.z) < 14 && r.mode === "riding").sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
  const chasing = s.riders.filter((r) => s.pursuers.includes(r.id) && r.mode === "riding").map((r) => Math.round(Math.abs(p.z - r.z)));
  const lake = s.map.segments[Math.floor(p.z / SEG)]?.lake ?? 99;
  return {
    map: s.map, place: position(s, "player"), of: rivals.length + 1, kmh: Math.round(p.speed * 3.6), lean: p.lean,
    gone: Math.min(p.z, s.map.length), total: s.map.length,
    stamina: p.stamina, frame: p.frame, weapon: p.weapon && WEAPONS[p.weapon], armed: !!p.weapon,
    heat: heatLevel(s.heat), police: chasing.length ? Math.min(...chasing) : null, cops: s.riders.filter((r) => s.pursuers.includes(r.id)).map((r) => r.z),
    foe: near ? { name: RIVALS.find((r) => r.look === lookOf(near.id))!.name, stamina: near.stamina } : null,
    rivals: rivals.filter((r) => r.mode !== "wrecked").map((r) => r.z),
    count: s.phase === "countdown" ? COUNT[Math.floor((s.tick / COUNTDOWN) * 3)] ?? "१" : s.tick < COUNTDOWN + TICKS ? "जाऊँ!" : null,
    warn: s.roadblock && s.roadblock.z > p.z ? (s.roadblock.gapX < 0 ? "Roadblock! Keep left" : "Roadblock! Keep right") : p.mode === "riding" && p.x < -5.5 && lake < 18 ? "ताल! The lake!" : null,
  };
}

const Bar = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
  <div className={`sr-bar ${tone} ${value < 30 ? "low" : ""}`} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <span>{label}</span><i><b style={{ width: `${value}%` }} /></i>
  </div>
);

/** The route seen from above, traced from the road's own bends. */
const routes = new WeakMap<MapDef, { d: string; at: (z: number) => [number, number] }>();
function route(map: MapDef) {
  let r = routes.get(map);
  if (r) return r;
  const pts: [number, number][] = [[0, 0]];
  let heading = 0;
  const n = Math.ceil(map.length / SEG);
  for (let i = 0; i < n; i++) { heading += (map.segments[i]?.curve ?? 0) * SEG; const [x, y] = pts[i]; pts.push([x + Math.cos(heading) * SEG, y + Math.sin(heading) * SEG]); }
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const k = Math.min(148 / Math.max(1, Math.max(...xs) - x0), 58 / Math.max(1, Math.max(...ys) - y0));
  const ox = (160 - (Math.max(...xs) - x0) * k) / 2, oy = (70 - (Math.max(...ys) - y0) * k) / 2;
  const fit = pts.map(([x, y]): [number, number] => [ox + (x - x0) * k, oy + (y - y0) * k]);
  r = { d: "M" + fit.filter((_, i) => i % 8 === 0 || i === n).map((p) => p.map((v) => v.toFixed(1)).join(",")).join("L"), at: (z) => fit[Math.max(0, Math.min(n, Math.round(z / SEG)))] };
  routes.set(map, r);
  return r;
}

function MiniMap({ d }: { d: HudData }) {
  const r = route(d.map), dot = (z: number, i: number, cls: string, size: number) => { const [x, y] = r.at(z); return <circle key={cls + i} className={cls} cx={x} cy={y} r={size} />; };
  const end = r.at(d.total);
  return (
    <svg className="sr-map" viewBox="0 0 160 70" role="img" aria-label="Route map">
      <path d={r.d} className="out" /><path d={r.d} className="in" />
      <rect x={end[0] - 3} y={end[1] - 3} width="6" height="6" className="flag" />
      {d.rivals.map((z, i) => dot(z, i, "rival", 2.6))}{d.cops.map((z, i) => dot(z, i, "cop", 3.4))}{dot(d.gone, 0, "me", 4.6)}
    </svg>
  );
}

function Speedo({ kmh }: { kmh: number }) {
  const angle = (v: number) => -130 + (Math.min(v, MAX_KMH) / MAX_KMH) * 260;
  const at = (v: number, r: number) => { const a = ((angle(v) - 90) * Math.PI) / 180; return [60 + Math.cos(a) * r, 60 + Math.sin(a) * r]; };
  return (
    <svg className="sr-speedo" viewBox="0 0 120 120" aria-hidden>
      <circle cx="60" cy="60" r="57" fill="#c9cfe0" stroke="#1a0f2b" strokeWidth="4" /><circle cx="60" cy="60" r="50" fill="#1d1230" />
      {Array.from({ length: 17 }, (_, i) => i * 10).map((v) => { const [x1, y1] = at(v, 47), [x2, y2] = at(v, v % 20 ? 42 : 38); return <path key={v} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={v >= 130 ? "#ff4a4a" : "#fff4e2"} strokeWidth={v % 20 ? 1.5 : 3} />; })}
      {[0, 40, 80, 120, 160].map((v) => { const [x, y] = at(v, 28); return <text key={v} x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill="#d9c8f0">{v}</text>; })}
      <g className="needle" style={{ transform: `rotate(${angle(kmh)}deg)` }}><path d="M57.5 66 60 17l2.5 49Z" fill="#ff3b3b" /></g>
      <circle cx="60" cy="60" r="6" fill="#ffc21f" stroke="#1a0f2b" strokeWidth="2" />
    </svg>
  );
}

/** Rear-view mirror: an officer looms larger as they close in. */
const Mirror = ({ side, d }: { side: "l" | "r"; d: HudData }) => (
  <span className={`sr-mirror ${side}`}>
    {d.police !== null && <span style={{ backgroundImage: `url(${ART.portraits})`, transform: `scale(${Math.max(0.3, 1.25 - d.police / 45)})` }} />}
  </span>
);

export function Hud({ d }: { d: HudData }) {
  return (
    <div className="sr-hud">
      <div className="sr-place"><b>{d.place}</b><span>/{d.of}</span></div>
      <div className={`sr-heat h${d.heat}`} role="img" aria-label={`Police heat ${d.heat} of 3`}>
        <span>प्रहरी</span>{[1, 2, 3].map((n) => <i key={n} className={d.heat >= n ? "on" : ""} />)}
        {d.police !== null && <em>{d.police < 6 ? "Beside you!" : `${d.police} m away`}</em>}
      </div>
      {d.foe && <div className="sr-foe"><Bar label={d.foe.name} value={d.foe.stamina} tone="foe" /></div>}
      {d.warn && <div className="sr-warn" role="status">{d.warn}</div>}
      {d.count && <div className="sr-count" key={d.count}>{d.count}</div>}

      <div className="sr-dash">
        <div className="sr-steer" style={{ transform: `rotate(${d.lean * 7}deg)` }} aria-hidden>
          <Mirror side="l" d={d} /><Mirror side="r" d={d} />
          <span className="bar" /><span className="grip l" /><span className="grip r" /><span className="lever l" /><span className="lever r" />
        </div>
        <div className="sr-panel">
          <div className="sr-stats">
            <Bar label="Stamina" value={d.stamina} tone="stamina" />
            <Bar label="Bike" value={d.frame} tone="bike" />
            <span className="sr-weapon"><kbd>Space</kbd> {d.weapon ?? "Fists · मुक्का"}</span>
          </div>
          <div className="sr-dial"><Speedo kmh={d.kmh} /><p><b data-testid="speed">{d.kmh}</b> km/h</p></div>
          <div className="sr-route"><MiniMap d={d} /><p data-testid="distance">{(d.gone / 1000).toFixed(1)} / {(d.total / 1000).toFixed(1)} km</p></div>
        </div>
      </div>
    </div>
  );
}
