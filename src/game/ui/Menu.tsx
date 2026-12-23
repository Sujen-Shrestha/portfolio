import { ART } from "../load";
import { POKHARA } from "../data/pokhara";
import { rupees, type Save } from "../save";
import { Controls } from "./Overlays";

export const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;

export function Menu({ save, persistent, onPlay, onMute }: { save: Save; persistent: boolean; onPlay: () => void; onMute: () => void }) {
  const best = save.best[POKHARA.id];
  return (
    <div className="sr-scene sr-menu">
      <img className="sr-art" src={ART.gang} alt="" />
      <img className="sr-logo" src={ART.logo} alt="Sadak Raja" />
      <div className="sr-foot">
        <div className="sr-actions">
          <button className="sr-btn hot big" onClick={onPlay}>Play <span lang="ne">पोखरा</span></button>
          <button className="sr-btn" onClick={onMute} aria-label={save.muted ? "Turn sound on" : "Mute sound"} title={save.muted ? "Turn sound on" : "Mute sound"}>{save.muted ? "🔇" : "🔊"}</button>
        </div>
        <p className="sr-purse">{rupees(save.money)}{best !== undefined && <> · Best {clock(best)}</>}</p>
        {!persistent && <p className="sr-note">Progress won't be saved in this browser</p>}
        <Controls />
      </div>
    </div>
  );
}
