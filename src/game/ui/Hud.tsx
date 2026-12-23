import { Dash } from "./Dash";
import { metres, type HudData } from "./readHud";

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
        : f.down ? <b>ऐया!</b> : <><b>Run to your bike! {f.dist} m <span style={{ display: "inline-block", transform: `rotate(${f.turn}deg)` }}>↑</span></b><small>Hold <kbd>W</kbd> or <kbd>↑</kbd> to run faster, <kbd>A</kbd> <kbd>D</kbd> to dodge riders</small></>}
      <em>You {Math.round(d.stamina)}% · Bike {Math.round(d.frame)}%{d.frame > 0 && d.frame <= 20 && " · one more crash kills it"}</em>
    </div>
  );
}

export function Hud({ d }: { d: HudData }) {
  return (
    <div className="sr-hud">
      <div className={`sr-place ${d.place === 1 ? "first" : ""}`}>
        <b>{d.place}</b><span>/{d.of}</span>
        {d.place === 1 && <em>पहिलो! You're first</em>}
        {d.ahead && <p aria-label="Rider ahead"><i>▲</i> {metres(d.ahead.gap)} <small>{d.ahead.name}</small></p>}
        {d.behind && <p aria-label="Rider behind"><i>▼</i> {metres(d.behind.gap)} <small>{d.behind.name}</small></p>}
      </div>
      <div className={`sr-heat h${d.heat}`} role="img" aria-label={`Police heat ${d.heat} of 3`}>
        <span>प्रहरी</span>{[1, 2, 3].map((n) => <i key={n} className={d.heat >= n ? "on" : ""} />)}
        {d.copsDown > 0 && <span className="sr-down">{d.copsDown} down</span>}
        {d.police !== null && <em>{d.police < 6 ? "Beside you!" : `${d.police} m away`}</em>}
      </div>
      {d.foe && !d.onFoot && <div className="sr-foe"><Bar label={d.foe.name} value={d.foe.stamina} tone="foe" /></div>}
      {d.site && !d.warn && !d.count && <div className="sr-site" key={d.site.id}><span lang="ne">{d.site.nepali}</span><small>{d.site.name}</small></div>}
      {d.warn && <div className="sr-warn" role="status">{d.warn}</div>}
      {d.count && <div className="sr-count" key={d.count}>{d.count}</div>}
      {d.onFoot && <OnFoot d={d} />}
      <Dash d={d} />
    </div>
  );
}
