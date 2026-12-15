import { useEffect, useRef, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { AppIcon } from "./AppIcon";
import type { AppDef } from "./apps";

export type WinState = { id: AppDef["id"]; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean };

export const MIN_W = 320;
export const MIN_H = 220;
export const BAR_H = 44;

type Props = {
  app: AppDef;
  win: WinState;
  focused: boolean;
  onFocus: () => void;
  onChange: (patch: Partial<WinState>) => void;
  onClose: () => void;
  onDragging: (on: boolean) => void;
  children: ReactNode;
};

/** Track a pointer from press to release, reporting the distance moved. */
function trackPointer(e: RPointerEvent, onMove: (dx: number, dy: number) => void, onEnd: () => void) {
  const el = e.currentTarget as HTMLElement;
  const sx = e.clientX, sy = e.clientY;
  el.setPointerCapture(e.pointerId);
  const move = (ev: PointerEvent) => onMove(ev.clientX - sx, ev.clientY - sy);
  const up = () => {
    el.removeEventListener("pointermove", move);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", up);
    onEnd();
  };
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
}

export default function Window({ app, win, focused, onFocus, onChange, onClose, onDragging, children }: Props) {
  const ref = useRef<HTMLElement>(null);
  // Move keyboard focus into a window when it opens.
  useEffect(() => ref.current?.focus(), []);

  const startDrag = (e: RPointerEvent) => {
    if (e.button !== 0 || win.max || (e.target as HTMLElement).closest("button")) return;
    const { x, y } = win;
    onDragging(true);
    trackPointer(
      e,
      (dx, dy) => {
        const vw = window.innerWidth, vh = window.innerHeight;
        // Keep enough of the title bar on screen to grab it again.
        onChange({
          x: Math.min(Math.max(x + dx, 80 - win.w), vw - 80),
          y: Math.min(Math.max(y + dy, 0), vh - BAR_H - 40),
        });
      },
      () => onDragging(false),
    );
  };

  const startResize = (e: RPointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const { w, h } = win;
    onDragging(true);
    trackPointer(
      e,
      (dx, dy) => onChange({ w: Math.max(MIN_W, w + dx), h: Math.max(MIN_H, h + dy) }),
      () => onDragging(false),
    );
  };

  const style = win.max ? undefined : { left: win.x, top: win.y, width: win.w, height: win.h };

  return (
    <section
      ref={ref}
      className={`win ${focused ? "focused" : ""} ${win.max ? "max" : ""}`}
      style={{ ...style, zIndex: win.z }}
      role="dialog"
      tabIndex={-1}
      aria-label={app.title}
      hidden={win.min}
      onPointerDownCapture={onFocus}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !(e.target as HTMLElement).matches("input")) onClose();
      }}
    >
      <header className="win-bar" onPointerDown={startDrag} onDoubleClick={(e) => !(e.target as HTMLElement).closest("button") && onChange({ max: !win.max })}>
        <span className="win-title"><AppIcon name={app.icon} size={18} />{app.title}</span>
        <div className="win-controls">
          <button aria-label={`Minimize ${app.title}`} title="Minimize" onClick={() => onChange({ min: true })}>
            <svg viewBox="0 0 16 16" aria-hidden><path d="M3.5 12h9" /></svg>
          </button>
          <button className="hide-mobile" aria-label={win.max ? `Restore ${app.title}` : `Maximize ${app.title}`} title={win.max ? "Restore" : "Maximize"} onClick={() => onChange({ max: !win.max })}>
            <svg viewBox="0 0 16 16" aria-hidden>{win.max ? <path d="M5.5 3.5h7v7M3.5 5.5h7v7h-7Z" /> : <rect x="3.5" y="3.5" width="9" height="9" rx="1" />}</svg>
          </button>
          <button className="close" aria-label={`Close ${app.title}`} title="Close" onClick={onClose}>
            <svg viewBox="0 0 16 16" aria-hidden><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>
      </header>
      <div className={`win-body ${app.bleed ? "bleed" : ""}`}>{children}</div>
      {!win.max && <div className="win-resize hide-mobile" onPointerDown={startResize} aria-hidden />}
    </section>
  );
}
