import type { ReactNode } from "react";
import { LEVELS, RULES } from "../data/difficulty";
import { ART } from "../load";
import type { Save, Sound } from "../save";
import { LANGUAGES } from "../text";
import { Flag } from "./icons";
import { useText } from "./lang";
import { TONGUES } from "./Menu";
import { Sheet } from "./Overlays";

const SOUNDS: [keyof Sound, "voices" | "effects" | "music"][] = [["voice", "voices"], ["effects", "effects"], ["music", "music"]];

const Row = ({ label, note, children }: { label: string; note?: string; children: ReactNode }) => (
  <div className="sr-row" role="group" aria-label={label}>
    <h3>{label}{note && <small>{note}</small>}</h3>
    <div className="sr-switches">{children}</div>
  </div>
);
const Switch = ({ on, onClick, lang, children }: { on: boolean; lang?: string; onClick: () => void; children: ReactNode }) => (
  <button className="sr-switch" lang={lang} aria-pressed={on} onClick={onClick}>{children}</button>
);

/** Everything the player can choose, on a page of its own. midRace: opened from a paused race. */
export function Settings({ save, persistent, midRace, onChange, onBack }: { save: Save; persistent: boolean; midRace: boolean; onChange: (s: Partial<Save>) => void; onBack: () => void }) {
  const { l: now, t } = useText();
  return (
    <div className="sr-scene sr-settings">
      <img className="sr-art" src={ART.gang} alt="" />
      <Sheet title={t.settings}>
        <Row label={t.language}>
          {LANGUAGES.map((l) => <Switch key={l} lang={l} on={save.language === l} onClick={() => onChange({ language: l })}><Flag of={l} /> {TONGUES[l]}</Switch>)}
        </Row>
        <Row label={t.sound}>
          {SOUNDS.map(([k, label]) => (
            <Switch key={k} on={save.sound[k]} onClick={() => onChange({ sound: { ...save.sound, [k]: !save.sound[k] } })}><span aria-hidden>{save.sound[k] ? "🔊" : "🔇"}</span> {t[label]}</Switch>
          ))}
        </Row>
        <Row label={t.difficulty} note={midRace ? t.fromNext : undefined}>
          {LEVELS.map((l) => <Switch key={l} on={save.level === l} onClick={() => onChange({ level: l })}>{RULES[l].name[now]}</Switch>)}
        </Row>
        {!persistent && <p className="sr-note">{t.notSaved}</p>}
        <div className="sr-actions"><button className="sr-btn hot" onClick={onBack}>{t.back}</button></div>
        <p className="sr-credit" lang="en">
          Voices made with Piper from <a href="https://www.openslr.org/43/" target="_blank" rel="noreferrer">OpenSLR 43</a> (CC BY-SA 4.0) and <a href="https://datashare.ed.ac.uk/handle/10283/3443" target="_blank" rel="noreferrer">VCTK</a> (CC BY 4.0)
        </p>
      </Sheet>
    </div>
  );
}
