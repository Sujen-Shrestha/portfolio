import type { ReactNode } from "react";
import { Keys, useText } from "./lang";
import { handheld } from "./Touch";

export function Controls() {
  const { t } = useText();
  return <dl className="sr-keys">{(handheld() ? t.touch : t.controls).map(([keys, what]) => <div key={keys}><dt><Keys of={keys} /></dt><dd><Keys of={what} /></dd></div>)}</dl>;
}

export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return <div className="sr-sheet"><div className="sr-card"><h2>{title}</h2>{children}</div></div>;
}

export function Paused({ onResume, onRestart, onSettings, onQuit }: { onResume: () => void; onRestart: () => void; onSettings: () => void; onQuit: () => void }) {
  const { t } = useText();
  return (
    <Sheet title={t.paused}>
      <div className="sr-actions">
        <button className="sr-btn hot" onClick={onResume}>{t.resume}</button>
        <button className="sr-btn" onClick={onRestart}>{t.restart}</button>
        <button className="sr-btn" onClick={onSettings}>{t.settings}</button>
        <button className="sr-btn" onClick={onQuit}>{t.quit}</button>
      </div>
      <Controls />
    </Sheet>
  );
}
