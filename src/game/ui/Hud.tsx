import { Dash } from "./Dash";
import { startTicks, TUMBLE } from "../sim/riding";
import { heatLevel } from "../sim/police";
import { position } from "../sim/race";
import { lookOf } from "../render/sprites";
import { RIVALS } from "../data/rivals";
import { COUNTDOWN, halfOf, SEG, TICKS, type MapDef, type RaceState } from "../sim/types";

export type HudData = {
  map: MapDef; place: number; of: number; kmh: number; gone: number; total: number; stamina: number; frame: number; weapon: string | null; lean: number;
  heat: number; police: number | null; cops: number[]; foe: { name: string; stamina: number } | null; rivals: number[]; count: string | null; warn: string | null;
  /** Not on the bike, so no dashboard. */
  off: boolean;
  onFoot: { down: boolean; dist: number; turn: number; starting: number | null } | null;
};
const WEAPONS = { lathi: "Lathi · लाठी", chain: "Chain · साङ्लो", umbrella: "Umbrella · छाता" };
const COUNT = ["३", "२", "१"];

export function readHud(s: RaceState): HudData {
  const p = s.riders[0];
  const rivals = s.riders.filter((r) => r.kind === "rival");
  const near = rivals.filter((r) => Math.abs(r.z - p.z) < 14 && r.mode === "riding").sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
  const chasing = s.riders.filter((r) => s.pursuers.includes(r.id) && r.mode === "riding").map((r) => Math.round(Math.abs(p.z - r.z)));
  const lake = s.map.segments[Math.floor(p.z / SEG)]?.lake ?? 99;
  return {
    map: s.map, place: position(s, "player"), of: rivals.length + 1, kmh: Math.round(p.speed * 3.6), lean: p.lean,
    gone: Math.min(p.z, s.map.length), total: s.map.length,
    stamina: p.stamina, frame: p.frame, weapon: p.weapon && WEAPONS[p.weapon], 
    heat: heatLevel(s.heat), police: chasing.length ? Math.min(...chasing) : null, cops: s.riders.filter((r) => s.pursuers.includes(r.id)).map((r) => r.z),
    foe: near ? { name: RIVALS.find((r) => r.look === lookOf(near.id))!.name, stamina: near.stamina } : null,
    rivals: rivals.filter((r) => r.mode !== "wrecked").map((r) => r.z),
    count: s.phase === "countdown" ? COUNT[Math.floor((s.tick / COUNTDOWN) * 3)] ?? "१" : s.tick < COUNTDOWN + TICKS ? "जाऊँ!" : null,
    warn: s.roadblock && s.roadblock.z > p.z ? (s.roadblock.gapX < 0 ? "Roadblock! Keep left" : "Roadblock! Keep right") : p.mode === "riding" && p.x < -halfOf(s.map) - 0.5 && lake < 20 ? "ताल! The lake!" : p.mode === "crashed" && chasing.length && Math.min(...chasing) < 40 ? "प्रहरी! Hurry!" : null,
    off: p.mode !== "riding" && p.mode !== "finished",
    onFoot: p.mode === "crashed" && p.fallen ? {
      down: p.modeTicks < TUMBLE, dist: Math.max(1, Math.round(Math.hypot(p.fallen.z - p.z, p.fallen.x - p.x))),
      turn: (Math.atan2(p.fallen.x - p.x, p.fallen.z - p.z) * 180) / Math.PI,
      starting: p.starting ? Math.min(1, p.starting / startTicks(p.frame)) : null,
    } : null,
  };
}

const Bar = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
  <div className={`sr-bar ${tone} ${value < 30 ? "low" : ""}`} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <span>{label}</span><i><b style={{ width: `${value}%` }} /></i>
  </div>
);

/** What to do when thrown off: where the bike is, or how the starting is going. */
function OnFoot({ d }: { d: HudData }) {
  const f = d.onFoot!;
  return (
    <div className="sr-foot-help" role="status">
      {f.starting !== null
        ? <><b>{d.frame === 0 ? "Come on, start!" : "Kick-starting…"}</b><i><span style={{ width: `${f.starting * 100}%` }} /></i></>
        : f.down ? <b>ऐया!</b> : <><b>Run to your bike! {f.dist} m <span style={{ display: "inline-block", transform: `rotate(${f.turn}deg)` }}>↑</span></b><small>Hold <kbd>↑</kbd> to run faster</small></>}
      <em>Bike {Math.round(d.frame)}%{d.frame > 0 && d.frame <= 20 && " · one more crash kills it"}</em>
    </div>
  );
}

export function Hud({ d }: { d: HudData }) {
  return (
    <div className="sr-hud">
      <div className="sr-place"><b>{d.place}</b><span>/{d.of}</span></div>
      <div className={`sr-heat h${d.heat}`} role="img" aria-label={`Police heat ${d.heat} of 3`}>
        <span>प्रहरी</span>{[1, 2, 3].map((n) => <i key={n} className={d.heat >= n ? "on" : ""} />)}
        {d.police !== null && <em>{d.police < 6 ? "Beside you!" : `${d.police} m away`}</em>}
      </div>
      {d.foe && !d.onFoot && <div className="sr-foe"><Bar label={d.foe.name} value={d.foe.stamina} tone="foe" /></div>}
      {d.warn && <div className="sr-warn" role="status">{d.warn}</div>}
      {d.count && <div className="sr-count" key={d.count}>{d.count}</div>}
      {d.onFoot && <OnFoot d={d} />}
      <Dash d={d} />
    </div>
  );
}
