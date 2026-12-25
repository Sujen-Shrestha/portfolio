import { Dash } from "./Dash";
import type { HudData } from "./readHud";
import { metres } from "../text";
import { Keys, useText } from "./lang";
import { handheld } from "./Touch";

const Bar = ({ label, value, tone }: { label: string; value: number; tone: string }) => (
  <div className={`sr-bar ${tone} ${value < 30 ? "low" : ""}`} role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
    <span>{label}</span><i><b style={{ width: `${value}%` }} /></i>
  </div>
);

/** What to do when thrown off: where the bike is, or how the starting is going. */
function OnFoot({ d }: { d: HudData }) {
  const f = d.onFoot!, { l, t, n } = useText();
  return (
    <div className="sr-foot-help" role="status">
      {f.starting !== null
        ? <><b>{d.frame === 0 ? t.dying : t.starting}</b><i><span style={{ width: `${f.starting * 100}%` }} /></i></>
        : f.down ? <b>{t.ouch}</b> : <><b>{t.run} {metres(f.dist, l)} <span style={{ display: "inline-block", transform: `rotate(${f.turn}deg)` }}>↑</span></b><small><Keys of={handheld() ? t.runTouch : t.runHelp} /></small></>}
      <em>{t.you} {n(Math.round(d.stamina))}% · {t.bike} {n(Math.round(d.frame))}%{d.frame > 0 && d.frame <= 20 && ` · ${t.lastCrash}`}</em>
    </div>
  );
}

export function Hud({ d }: { d: HudData }) {
  const { l, t, n } = useText();
  return (
    <div className="sr-hud">
      {d.trip ? (
        <div className="sr-place trip">
          <b data-testid="trip">{d.trip.total}</b><em>{d.trip.place}</em>
          <p className="next" aria-label={t.next}><i>⚑</i> {d.trip.left} <small>{d.trip.next}</small></p>
        </div>
      ) : <div className={`sr-place ${d.place === 1 ? "first" : ""}`}>
        <b>{n(d.place)}</b><span>/{n(d.of)}</span>
        {d.place === 1 && <em>{t.first}</em>}
        {d.ahead && <p aria-label={t.ahead}><i>▲</i> {metres(d.ahead.gap, l)} <small>{d.ahead.name}</small></p>}
        {d.behind && <p aria-label={t.behind}><i>▼</i> {metres(d.behind.gap, l)} <small>{d.behind.name}</small></p>}
        {d.next && <p className="next" aria-label={t.next}><i>⚑</i> {metres(d.next.gap, l)} <small>{d.next.name}</small></p>}
      </div>}
      <div className={`sr-heat h${d.heat}`} role="img" aria-label={`${t.police} ${n(d.heat)}/${n(3)}`}>
        <span>{t.police}</span>{[1, 2, 3].map((k) => <i key={k} className={d.heat >= k ? "on" : ""} />)}
        {d.copsDown > 0 && <span className="sr-down">{n(d.copsDown)} {t.down}</span>}
        {d.police !== null && <em>{d.police < 6 ? t.beside : `${metres(d.police, l)} ${t.away}`}</em>}
      </div>
      {d.foe && !d.onFoot && <div className="sr-foe"><Bar label={d.foe.name} value={d.foe.stamina} tone="foe" /></div>}
      {d.site && !d.warn && !d.count && !d.fork && <div className="sr-site" key={d.site.id}>{d.site.name}</div>}
      {d.fork && !d.warn && !d.count && (
        <div className="sr-fork" role="status">
          {([["left", -1], ["right", 1]] as const).map(([k, side]) => (
            <div key={k} className={d.fork!.side === side ? "on" : ""}><svg viewBox="0 0 24 24" style={{ scale: `${side} 1` }} aria-hidden><path d="M6 21V14c0-4 3-6 7-6h5M13 3l6 5-6 5" /></svg><span><b>{d.fork![k].name}</b><small>{metres(d.fork![k].metres, l)} · {d.fork![k].road}</small></span></div>
          ))}
        </div>
      )}
      {d.warn && <div className="sr-warn" role="status">{d.warn}</div>}
      {d.wind !== 0 && !d.onFoot && <div className="sr-wind" data-dir={d.wind > 0 ? "right" : "left"}><span>{t.wind}</span><svg viewBox="0 0 60 20" style={{ scale: `${d.wind} 1` }} aria-hidden>{[0, 1, 2].slice(0, d.gale).map((k) => <path key={k} d={`M${4 + k * 18} 3l10 7-10 7`} />)}</svg></div>}
      {d.count && <div className="sr-count" key={d.count}>{d.count}</div>}
      {d.onFoot && <OnFoot d={d} />}
      <Dash d={d} />
    </div>
  );
}
