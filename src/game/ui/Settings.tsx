import type { ReactNode } from "react";
import { LEVELS, RULES } from "../data/difficulty";
import { ART } from "../load";
import { LANGUAGES, type Language, type Save, type Sound } from "../save";
import { Sheet } from "./Overlays";

const SOUNDS: [keyof Sound, string][] = [["voice", "Voices"], ["effects", "Effects"], ["music", "Music"]];
const TONGUES: Record<Language, ReactNode> = { ne: <><span lang="ne">नेपाली</span> Nepali</>, en: "English" };

const Row = ({ label, note, children }: { label: string; note?: string; children: ReactNode }) => (
  <div className="sr-row" role="group" aria-label={label}>
    <h3>{label}{note && <small>{note}</small>}</h3>
    <div className="sr-switches">{children}</div>
  </div>
);
const Switch = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button className="sr-switch" aria-pressed={on} onClick={onClick}>{children}</button>
);

/** Everything the player can choose, on a page of its own. midRace: opened from a paused race. */
export function Settings({ save, persistent, midRace, onChange, onBack }: { save: Save; persistent: boolean; midRace: boolean; onChange: (s: Partial<Save>) => void; onBack: () => void }) {
  return (
    <div className="sr-scene sr-settings">
      <img className="sr-art" src={ART.gang} alt="" />
      <Sheet title="Settings" nepali="सेटिङ">
        <Row label="Language" note="What riders and police shout">
          {LANGUAGES.map((l) => <Switch key={l} on={save.language === l} onClick={() => onChange({ language: l })}>{TONGUES[l]}</Switch>)}
        </Row>
        <Row label="Sound">
          {SOUNDS.map(([k, label]) => (
            <Switch key={k} on={save.sound[k]} onClick={() => onChange({ sound: { ...save.sound, [k]: !save.sound[k] } })}><span aria-hidden>{save.sound[k] ? "🔊" : "🔇"}</span> {label}</Switch>
          ))}
        </Row>
        <Row label="Difficulty" note={midRace ? "From your next race" : undefined}>
          {LEVELS.map((l) => <Switch key={l} on={save.level === l} onClick={() => onChange({ level: l })}><span lang="ne">{RULES[l].nepali}</span> {RULES[l].name}</Switch>)}
        </Row>
        {!persistent && <p className="sr-note">Settings won't be saved in this browser</p>}
        <div className="sr-actions"><button className="sr-btn hot" onClick={onBack}>Back</button></div>
        <p className="sr-credit">
          Voices made with Piper from <a href="https://www.openslr.org/43/" target="_blank" rel="noreferrer">OpenSLR 43</a> (CC BY-SA 4.0) and <a href="https://datashare.ed.ac.uk/handle/10283/3443" target="_blank" rel="noreferrer">VCTK</a> (CC BY 4.0)
        </p>
      </Sheet>
    </div>
  );
}
