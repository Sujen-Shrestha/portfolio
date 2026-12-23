import { createSteering } from "./steer";
import type { Input } from "../sim/types";

const HOLD: Record<string, "up" | "down" | "left" | "right"> = {
  arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right",
};
/** Letter keys go by position, so WASD works on a Nepali or any other layout. */
const keyOf = (e: KeyboardEvent) => (/^Key[A-Z]$/.test(e.code) ? e.code[3] : e.key).toLowerCase();
/** "strike" is the weapon in hand, or a fist without one. */
const HIT: Record<string, "strike" | "kick"> = { " ": "strike", enter: "kick", j: "strike", k: "kick" };
/** Desktop shortcuts and secret codes that must not fire mid-race. */
const SWALLOW = new Set(["/", "b"]);
const BUFFER = 9; // ticks an early press waits for the current move to end

export function createKeyboard(el: HTMLElement, racing: () => boolean) {
  const held = new Set<string>();
  const bars = createSteering();
  let attack: "strike" | "kick" | null = null, wait = 0;

  const down = (e: KeyboardEvent) => {
    if (!racing() || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = keyOf(e);
    if (!HOLD[k] && !HIT[k] && !SWALLOW.has(k)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (HOLD[k]) held.add(HOLD[k]);
    if (HIT[k]) { attack = HIT[k]; wait = BUFFER; }
  };
  const up = (e: KeyboardEvent) => { held.delete(HOLD[keyOf(e)]); };
  const clear = () => { held.clear(); bars.reset(); attack = null; };
  el.addEventListener("keydown", down);
  window.addEventListener("keyup", up);

  return {
    read(armed: boolean): Input {
      if (attack && wait-- <= 0) attack = null;
      return { throttle: held.has("up"), brake: held.has("down"), steer: bars.read((held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0)), attack: attack === "strike" ? (armed ? "weapon" : "punch") : attack };
    },
    clear,
    dispose() { clear(); el.removeEventListener("keydown", down); window.removeEventListener("keyup", up); },
  };
}
