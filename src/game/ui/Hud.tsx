import { heatLevel } from "../sim/police";
import { position } from "../sim/race";
import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { COUNTDOWN, TICKS, type RaceState } from "../sim/types";

export type HudData = {
  place: number; of: number; kmh: number; left: number; progress: number; stamina: number; frame: number; weapon: string | null;
  heat: number; police: number | null; foe: { name: string; stamina: number } | null; rivals: number[]; count: string | null; warn: string | null;
};
const WEAPONS = { lathi: "Lathi · लाठी", chain: "Chain · साङ्लो", umbrella: "Umbrella · छाता" };
const COUNT = ["३", "२", "१"];

export function readHud(s: RaceState): HudData {
  const p = s.riders[0];
  const rivals = s.riders.filter((r) => r.kind === "rival");
  const near = rivals.filter((r) => Math.abs(r.z - p.z) < 14 && r.mode === "riding").sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
  const chasing = s.riders.filter((r) => s.pursuers.includes(r.id) && r.z < p.z).map((r) => Math.round(p.z - r.z));
  return {
    place: position(s, "player"), of: rivals.length + 1, kmh: Math.round(p.speed * 3.6),
    left: Math.max(0, s.map.length - p.z), progress: Math.min(1, p.z / s.map.length),
    stamina: p.stamina, frame: p.frame, weapon: p.weapon && WEAPONS[p.weapon],
    heat: heatLevel(s.heat), police: chasing.length ? Math.min(...chasing) : null,
    foe: near ? { name: RIVALS.find((r) => r.look === lookOf(near.id))!.name, stamina: near.stamina } : null,
    rivals: rivals.map((r) => Math.min(1, r.z / s.map.length)),
    count: s.phase === "countdown" ? COUNT[Math.floor((s.tick / COUNTDOWN) * 3)] ?? "१" : s.tick < COUNTDOWN + TICKS ? "जाऊँ!" : null,
    warn: s.roadblock && s.roadblock.z > p.z ? (s.roadblock.gapX < 0 ? "Roadblock! Keep left" : "Roadblock! Keep right") : null,
  };
}

const Bar = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
  <div className={`sr-bar ${tone} ${value < 30 ? "low" : ""}`} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <span>{label}</span><i><b style={{ width: `${value}%` }} /></i>
  </div>
);

export function Hud({ d }: { d: HudData }) {
  return (
    <div className="sr-hud">
      <div className="sr-track" aria-hidden>
        {d.rivals.map((r, i) => <i key={i} style={{ left: `${r * 100}%` }} />)}
        <b style={{ left: `${d.progress * 100}%` }} />
      </div>
      <div className="sr-place"><b>{d.place}</b><span>/{d.of}</span></div>
      <div className={`sr-heat h${d.heat}`} role="img" aria-label={`Police heat ${d.heat} of 3`}>
        <span>प्रहरी</span>{[1, 2, 3].map((n) => <i key={n} className={d.heat >= n ? "on" : ""} />)}
        {d.police !== null && <em>{d.police} m behind</em>}
      </div>
      <div className="sr-stats">
        <Bar label="Stamina" value={d.stamina} tone="stamina" />
        <Bar label="Bike" value={d.frame} tone="frame" />
        {d.weapon && <span className="sr-weapon">{d.weapon} <kbd>L</kbd></span>}
      </div>
      {d.foe && <div className="sr-foe"><Bar label={d.foe.name} value={d.foe.stamina} tone="foe" /></div>}
      <div className="sr-speed"><b data-testid="speed">{d.kmh}</b><span>km/h</span><small>{(d.left / 1000).toFixed(1)} km left</small></div>
      {d.warn && <div className="sr-warn" role="status">{d.warn}</div>}
      {d.count && <div className="sr-count" key={d.count}>{d.count}</div>}
    </div>
  );
}
