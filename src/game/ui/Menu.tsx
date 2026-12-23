import { ART } from "../load";
import { POKHARA } from "../data/pokhara";
import { RULES } from "../data/difficulty";
import { bestKey, rupees, type Save } from "../save";
import { Controls } from "./Overlays";

export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export function Menu({ save, persistent, onPlay, onSettings }: { save: Save; persistent: boolean; onPlay: () => void; onSettings: () => void }) {
  const best = save.best[bestKey(POKHARA, save.level)];
  return (
    <div className="sr-scene sr-menu">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={ART.logo} alt="Sadak Raja" />
      <div className="sr-foot">
        <div className="sr-actions">
          <button className="sr-btn hot big" onClick={onPlay}>Play <span lang="ne">पोखरा</span></button>
          <button className="sr-btn" onClick={onSettings}><span lang="ne">सेटिङ</span> Settings</button>
        </div>
        <p className="sr-purse">{RULES[save.level].name} · {rupees(save.money)}{best !== undefined && <> · Best {clock(best)}</>}</p>
        {!persistent && <p className="sr-note">Progress won't be saved in this browser</p>}
        <Controls />
      </div>
    </div>
  );
}
