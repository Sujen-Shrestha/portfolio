import { ART, LOGO } from "../load";
import { mapById } from "../data/maps";
import { RULES } from "../data/difficulty";
import { bestKey, rupees, type Save } from "../save";
import { nameIn, type Language } from "../text";
import { CupIcon, Flag, PlayIcon, SettingsIcon } from "./icons";
import { useText } from "./lang";
import { Controls } from "./Overlays";

export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
/** Each language under its own name, so anyone can find their way back. */
export const TONGUES: Record<Language, string> = { ne: "नेपाली", en: "English" };

export function Menu({ save, persistent, onPlay, onRecords, onSettings, onLanguage }: { save: Save; persistent: boolean; onPlay: () => void; onRecords: () => void; onSettings: () => void; onLanguage: (l: Language) => void }) {
  const { l, t, n } = useText(), map = mapById(save.map), best = save.best[bestKey(map, save.level)], other = l === "ne" ? "en" : "ne";
  return (
    <div className="sr-scene sr-menu">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={LOGO[l]} alt="Sadak Raja" />
      <div className="sr-foot">
        <div className="sr-actions">
          <button className="sr-btn hot big" onClick={onPlay}><PlayIcon /> {t.play}</button>
          <button className="sr-btn" onClick={onRecords}><CupIcon /> {t.records}</button>
          <button className="sr-btn" onClick={onSettings}><SettingsIcon /> {t.settings}</button>
          <button className="sr-btn" lang={other} onClick={() => onLanguage(other)}><Flag of={other} /> {TONGUES[other]}</button>
        </div>
        <p className="sr-purse">{RULES[save.level].name[l]} · {rupees(save.money, l)}{best !== undefined && <> · {nameIn(l, map)}: {t.best} {n(clock(best))}</>}</p>
        {!persistent && <p className="sr-note">{t.notSaved}</p>}
        <Controls />
      </div>
    </div>
  );
}
