import { LEVELS, RULES } from "../data/difficulty";
import { MAPS } from "../data/maps";
import { PLACE_ART, THUMBS } from "../load";
import { bestKey, topRuns, type Save } from "../save";
import { metres, nameIn } from "../text";
import { useText } from "./lang";
import { clock } from "./Menu";

/** The player's fastest finishes on every road. */
export function Records({ save, onLevel, onBack }: { save: Save; onLevel: (l: Save["level"]) => void; onBack: () => void }) {
  const { l, t, n } = useText();
  return (
    <div className="sr-scene sr-maps sr-records">
      <img className="sr-art" src={PLACE_ART[save.map] ?? PLACE_ART.pokhara} alt="" />
      <div className="sr-sheet">
        <h2>{t.records}</h2>
        <section className="sr-trips" aria-label={t.longestTrips}>
          <b>{t.longestTrips}</b>
          {save.trips.length ? <ol>{save.trips.map((r, i) => <li key={i}><i>{n(i + 1)}</i><strong>{metres(r.m, l)}</strong><span>{t.placesReached}: {n(r.places)}</span></li>)}</ol> : <span>{t.noTrip}</span>}
        </section>
        <div className="sr-picks">
          {MAPS.map((m) => { const runs = topRuns(save, bestKey(m, save.level)); return (
            <section key={m.id} className="sr-pick" aria-label={nameIn(l, m)}>
              <img src={THUMBS[m.id]} alt="" />
              <b>{nameIn(l, m)}</b>
              {runs.length ? <ol className="sr-runs">{runs.map((r, i) => <li key={i}><i>{n(i + 1)}</i><time>{n(clock(r.s))}</time>{r.p !== null && <span>{r.p === 1 ? t.won : t.places[r.p - 2]}</span>}</li>)}</ol> : <p className="sr-runs">{t.noBest}</p>}
            </section>
          ); })}
        </div>
        <div className="sr-actions">
          <span className="sr-switches" role="group" aria-label={t.difficulty}>{LEVELS.map((v) => <button key={v} className="sr-switch" aria-pressed={save.level === v} onClick={() => onLevel(v)}>{RULES[v].name[l]}</button>)}</span>
          <button className="sr-btn hot" onClick={onBack}>{t.back}</button>
        </div>
      </div>
    </div>
  );
}
