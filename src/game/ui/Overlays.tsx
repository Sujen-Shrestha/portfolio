import type { ReactNode } from "react";

export const Controls = () => (
  <dl className="sr-keys">
    <div><dt><kbd>W</kbd> <kbd>S</kbd> or <kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Go / brake</dd></div>
    <div><dt><kbd>A</kbd> <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd></dt><dd>Steer</dd></div>
    <div><dt><kbd>Space</kbd></dt><dd>Punch / weapon</dd></div>
    <div><dt><kbd>Enter</kbd></dt><dd>Kick</dd></div>
    <div><dt>Off the bike</dt><dd>hold <kbd>W</kbd> or <kbd>↑</kbd> to run</dd></div>
    <div><dt><kbd>Esc</kbd></dt><dd>Pause</dd></div>
  </dl>
);

export const MuteButton = ({ muted, onMute }: { muted: boolean; onMute: () => void }) => {
  const label = muted ? "Turn sound on" : "Mute sound";
  return <button className="sr-btn" onClick={onMute} aria-label={label} title={label}>{muted ? "🔇" : "🔊"}</button>;
};

export function Sheet({ title, nepali, children }: { title: string; nepali: string; children: ReactNode }) {
  return <div className="sr-sheet"><div className="sr-card"><h2><span lang="ne">{nepali}</span><small>{title}</small></h2>{children}</div></div>;
}

export function Paused({ muted, onMute, onResume, onRestart, onQuit }: { muted: boolean; onMute: () => void; onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  return (
    <Sheet title="Paused" nepali="एकछिन!">
      <div className="sr-actions">
        <button className="sr-btn hot" onClick={onResume}>Resume</button>
        <button className="sr-btn" onClick={onRestart}>Restart</button>
        <button className="sr-btn" onClick={onQuit}>Quit race</button>
        <MuteButton muted={muted} onMute={onMute} />
      </div>
      <Controls />
    </Sheet>
  );
}
