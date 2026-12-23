import { useRef, type PointerEvent, type ReactNode } from "react";
import type { createKeyboard } from "../input/keyboard";
import { useText } from "./lang";

/** A phone or tablet: no mouse, so the game takes the whole screen. */
export const handheld = () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;
type Keys = ReturnType<typeof createKeyboard>;
const Icon = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 24 24" aria-hidden>{children}</svg>;

/** Thumb controls: steering on the left, brake and blows on the right. The bike keeps its own speed up. */
export function Touch({ keys, onPause }: { keys: () => Keys | null; onPause: () => void }) {
  const { t } = useText(), bars = useRef<HTMLDivElement>(null);
  const turn = (e: PointerEvent) => {
    const b = bars.current!.getBoundingClientRect(), v = Math.max(-1, Math.min(1, (e.clientX - b.x - b.width / 2) / (b.width * 0.22)));
    steer(Math.abs(v) < 0.15 ? 0 : v);
  };
  const steer = (v: number) => { const k = keys(); if (k) k.pad.steer = v; bars.current?.setAttribute("data-way", v < 0 ? "left" : v > 0 ? "right" : ""); };
  const hold = (e: PointerEvent) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* already lifted */ } };
  const brake = (on: boolean) => { const k = keys(); if (k) k.pad.brake = on; };
  return (
    <div className="sr-touch" onContextMenu={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()}>
      <div className="sr-steer" ref={bars} role="group" aria-label={t.steer} onPointerDown={(e) => { hold(e); turn(e); }} onPointerMove={(e) => { if (e.buttons || e.pressure) turn(e); }} onPointerUp={() => steer(0)} onPointerCancel={() => steer(0)}>
        <Icon><path d="M15 4l-9 8 9 8z" /></Icon><Icon><path d="M9 4l9 8-9 8z" /></Icon>
      </div>
      <div className="sr-hits">
        <button tabIndex={-1} className="kick" aria-label={t.kick} onPointerDown={(e) => { hold(e); keys()?.hit("kick"); }}><Icon><path d="M7 2h6v9l7 4c1.6 1 2 2.4 2 5H7z" /></Icon></button>
        <button tabIndex={-1} className="punch" aria-label={t.punch} onPointerDown={(e) => { hold(e); keys()?.hit("strike"); }}><Icon><path d="M5 9a2 2 0 0 1 3-1.7V6a2 2 0 0 1 3.6-1.2A2 2 0 0 1 15 6v.300A2 2 0 0 1 19 8v6c0 4-2.5 7-6.5 7S5 18.5 5 15z" /></Icon></button>
        <button tabIndex={-1} className="brake" aria-label={t.brake} onPointerDown={(e) => { hold(e); brake(true); }} onPointerUp={() => brake(false)} onPointerCancel={() => brake(false)}><Icon><circle cx="12" cy="12" r="8.5" /><path className="cut" d="M8 12h8" /></Icon></button>
      </div>
      <button tabIndex={-1} className="sr-corner sr-pause" aria-label={t.pause} onClick={onPause}><Icon><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></Icon></button>
    </div>
  );
}
