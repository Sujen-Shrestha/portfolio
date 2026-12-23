import type { ReactNode } from "react";
import type { Sound } from "../save";

export const Controls = () => (
  <dl className="sr-keys">
    <div><dt><kbd>W</kbd> <kbd>S</kbd> or <kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Go / brake</dd></div>
    <div><dt><kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd></dt><dd>Steer</dd></div>
    <div><dt><kbd>Space</kbd></dt><dd>Punch / weapon</dd></div>
    <div><dt><kbd>Enter</kbd></dt><dd>Kick</dd></div>
    <div><dt>Off the bike</dt><dd>hold <kbd>W</kbd> or <kbd>↑</kbd> to run</dd></div>
    <div><dt><kbd>Esc</kbd></dt><dd>Pause</dd></div>
    <div><dt><kbd>F</kbd></dt><dd>Full screen</dd></div>
  </dl>
);

const SOUNDS: [keyof Sound, string][] = [["voice", "Voices"], ["effects", "Effects"], ["music", "Music"]];
/** One switch each for the voices, the sound effects and the music. */
export const SoundSwitches = ({ sound, onSound }: { sound: Sound; onSound: (s: Sound) => void }) => (
  <div className="sr-switches" role="group" aria-label="Sound">
    {SOUNDS.map(([k, label]) => (
      <button key={k} className="sr-switch" aria-pressed={sound[k]} onClick={() => onSound({ ...sound, [k]: !sound[k] })}>
        <span aria-hidden>{sound[k] ? "🔊" : "🔇"}</span> {label}
      </button>
    ))}
  </div>
);

export function Sheet({ title, nepali, children }: { title: string; nepali: string; children: ReactNode }) {
  return <div className="sr-sheet"><div className="sr-card"><h2><span lang="ne">{nepali}</span><small>{title}</small></h2>{children}</div></div>;
}

export function Paused({ sound, onSound, onResume, onRestart, onQuit }: { sound: Sound; onSound: (s: Sound) => void; onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  return (
    <Sheet title="Paused" nepali="एकछिन!">
      <div className="sr-actions">
        <button className="sr-btn hot" onClick={onResume}>Resume</button>
        <button className="sr-btn" onClick={onRestart}>Restart</button>
        <button className="sr-btn" onClick={onQuit}>Quit race</button>
      </div>
      <SoundSwitches sound={sound} onSound={onSound} />
      <Controls />
    </Sheet>
  );
}
