import { ART, LOGO } from "../load";
import { POKHARA } from "../data/pokhara";
import { RULES } from "../data/difficulty";
import { bestKey, rupees, type Save } from "../save";
import { nameIn, type Language } from "../text";
import { Flag, PlayIcon, SettingsIcon } from "./icons";
import { useText } from "./lang";
import { Controls } from "./Overlays";

export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
/** Each language under its own name, so anyone can find their way back. */
export const TONGUES: Record<Language, string> = { ne: "नेपाली", en: "English" };

export function Menu({ save, persistent, onPlay, onSettings, onLanguage }: { save: Save; persistent: boolean; onPlay: () => void; onSettings: () => void; onLanguage: (l: Language) => void }) {
  const { l, t, n } = useText(), best = save.best[bestKey(POKHARA, save.level)], other = l === "ne" ? "en" : "ne";
  return (
    <div className="sr-scene sr-menu">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={LOGO[l]} alt="Sadak Raja" />
      <div className="sr-foot">
        <div className="sr-actions">
          <button className="sr-btn hot big" onClick={onPlay}><PlayIcon /> {t.play} · {nameIn(l, POKHARA)}</button>
          <button className="sr-btn" onClick={onSettings}><SettingsIcon /> {t.settings}</button>
          <button className="sr-btn" lang={other} onClick={() => onLanguage(other)}><Flag of={other} /> {TONGUES[other]}</button>
        </div>
        <p className="sr-purse">{RULES[save.level].name[l]} · {rupees(save.money, l)}{best !== undefined && <> · {t.best} {n(clock(best))}</>}</p>
        {!persistent && <p className="sr-note">{t.notSaved}</p>}
        <Controls />
      </div>
    </div>
  );
}
