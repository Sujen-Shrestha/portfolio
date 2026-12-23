import type { AttackKind, Input } from "../sim/types";

const HOLD: Record<string, "up" | "down" | "left" | "right"> = {
  arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right",
};
const HIT: Record<string, AttackKind> = { j: "punch", k: "kick", l: "weapon" };
/** Desktop shortcuts and secret codes that must not fire mid-race. */
const SWALLOW = new Set(["/", "b"]);
const BUFFER = 9; // ticks an early press waits for the current move to end

export function createKeyboard(el: HTMLElement) {
  const held = new Set<string>();
  let attack: AttackKind | null = null, wait = 0;

  const down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (!HOLD[k] && !HIT[k] && !SWALLOW.has(k)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (HOLD[k]) held.add(HOLD[k]);
    if (HIT[k]) { attack = HIT[k]; wait = BUFFER; }
  };
  const up = (e: KeyboardEvent) => { held.delete(HOLD[e.key.toLowerCase()]); };
  const clear = () => { held.clear(); attack = null; };
  el.addEventListener("keydown", down);
  window.addEventListener("keyup", up);

  return {
    read(): Input {
      if (attack && wait-- <= 0) attack = null;
      return { throttle: held.has("up"), brake: held.has("down"), steer: (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0), attack };
    },
    clear,
    dispose() { clear(); el.removeEventListener("keydown", down); window.removeEventListener("keyup", up); },
  };
}
