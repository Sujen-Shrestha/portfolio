import type { ReactNode } from "react";

export const Controls = () => (
  <dl className="sr-keys">
    <div><dt><kbd>↑</kbd> <kbd>↓</kbd></dt><dd>Go / brake</dd></div>
    <div><dt><kbd>←</kbd> <kbd>→</kbd></dt><dd>Steer</dd></div>
    <div><dt><kbd>J</kbd></dt><dd>Punch</dd></div>
    <div><dt><kbd>K</kbd></dt><dd>Kick</dd></div>
    <div><dt><kbd>L</kbd></dt><dd>Weapon</dd></div>
    <div><dt><kbd>Esc</kbd></dt><dd>Pause</dd></div>
  </dl>
);

export function Sheet({ title, nepali, children }: { title: string; nepali: string; children: ReactNode }) {
  return <div className="sr-sheet"><div className="sr-card"><h2><span lang="ne">{nepali}</span><small>{title}</small></h2>{children}</div></div>;
}

export function Paused({ onResume, onRestart, onQuit }: { onResume: () => void; onRestart: () => void; onQuit: () => void }) {
  return (
    <Sheet title="Paused" nepali="एकछिन!">
      <div className="sr-actions">
        <button className="sr-btn hot" onClick={onResume} autoFocus>Resume</button>
        <button className="sr-btn" onClick={onRestart}>Restart</button>
        <button className="sr-btn" onClick={onQuit}>Quit race</button>
      </div>
      <Controls />
    </Sheet>
  );
}
