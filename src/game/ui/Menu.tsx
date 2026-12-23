import { ART } from "../load";
import { POKHARA } from "../data/pokhara";
import { LEVELS, RULES, type Difficulty } from "../data/difficulty";
import { bestKey, rupees, type Save, type Sound } from "../save";
import { Controls, SoundSwitches } from "./Overlays";

export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export function Menu({ save, persistent, onPlay, onSound, onLevel }: { save: Save; persistent: boolean; onPlay: () => void; onSound: (s: Sound) => void; onLevel: (l: Difficulty) => void }) {
  const best = save.best[bestKey(POKHARA, save.level)];
  return (
    <div className="sr-scene sr-menu">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={ART.logo} alt="Sadak Raja" />
      <div className="sr-foot">
        <div className="sr-actions">
          <button className="sr-btn hot big" onClick={onPlay}>Play <span lang="ne">पोखरा</span></button>
        </div>
        <div className="sr-options">
          <div className="sr-switches" role="group" aria-label="Difficulty">
            {LEVELS.map((l) => <button key={l} className="sr-switch" aria-pressed={save.level === l} onClick={() => onLevel(l)}><span lang="ne">{RULES[l].nepali}</span> {RULES[l].name}</button>)}
          </div>
          <SoundSwitches sound={save.sound} onSound={onSound} />
        </div>
        <p className="sr-purse">{rupees(save.money)}{best !== undefined && <> · Best {clock(best)}</>}</p>
        {!persistent && <p className="sr-note">Progress won't be saved in this browser</p>}
        <Controls />
      </div>
    </div>
  );
}
