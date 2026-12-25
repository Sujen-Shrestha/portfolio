import { ROUTE } from "../data/legs";
import { ART, THUMBS } from "../load";
import type { Save } from "../save";
import { metres } from "../text";
import { useText } from "./lang";

/** One long ride, or the six roads. */
export function Choose({ save, onEndless, onLevels, onBack }: { save: Save; onEndless: () => void; onLevels: () => void; onBack: () => void }) {
  const { l, t } = useText(), longest = save.trips[0];
  return (
    <div className="sr-scene sr-maps sr-choose">
      <img className="sr-art" src={ART.gang} alt="" />
      <div className="sr-sheet">
        <h2>{t.modes}</h2>
        <div className="sr-picks">
          <button className="sr-pick" data-first onClick={onEndless}>
            <span className="sr-strip" aria-hidden>{ROUTE.map((id) => <img key={id} src={THUMBS[id]} alt="" />)}</span>
            <b>{t.endless}</b><span className="sr-what">{t.endlessWhat}</span>
            <small>{longest ? `${t.longest}: ${metres(longest.m, l)}` : t.noTrip}</small>
          </button>
          <button className="sr-pick" onClick={onLevels}>
            <img src={THUMBS[save.map] ?? THUMBS.pokhara} alt="" />
            <b>{t.levels}</b><span className="sr-what">{t.levelsWhat}</span>
          </button>
        </div>
        <div className="sr-actions"><button className="sr-btn" onClick={onBack}>{t.back}</button></div>
      </div>
    </div>
  );
}
