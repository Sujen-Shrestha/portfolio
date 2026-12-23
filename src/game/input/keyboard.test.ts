import { expect, test, vi } from "vitest";
import { createKeyboard } from "./keyboard";

function rig(racing = true) {
  const on: Record<string, (e: unknown) => void> = {};
  vi.stubGlobal("window", { addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; }, removeEventListener() {} });
  const el = { addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; }, removeEventListener() {} } as unknown as HTMLElement;
  const kb = createKeyboard(el, () => racing);
  const press = (key: string) => { const e = { key, preventDefault: vi.fn(), stopPropagation: vi.fn() }; on.keydown(e); return e; };
  return { kb, press };
}
test("Enter kicks", () => { const { kb, press } = rig(); press("Enter"); expect(kb.read(false).attack).toBe("kick"); });
test("Space punches when unarmed and swings the weapon when armed", () => {
  const { kb, press } = rig();
  press(" ");
  expect(kb.read(false).attack).toBe("punch");
  expect(kb.read(true).attack).toBe("weapon");
});
test("Enter and Space still work buttons outside a race", () => {
  const { kb, press } = rig(false);
  expect(press("Enter").preventDefault).not.toHaveBeenCalled();
  expect(press(" ").preventDefault).not.toHaveBeenCalled();
  expect(kb.read(false).attack).toBeNull();
});

test("WASD steers by key position, whatever language the keyboard types", () => {
  const on: Record<string, (e: unknown) => void> = {};
  vi.stubGlobal("window", { addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; }, removeEventListener() {} });
  const kb = createKeyboard({ addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; }, removeEventListener() {} } as unknown as HTMLElement, () => true);
  const key = (type: string, key: string, code: string) => on[type]({ key, code, preventDefault() {}, stopPropagation() {} });
  key("keydown", "ध", "KeyW"); // a Nepali layout
  key("keydown", "म", "KeyD");
  expect(kb.read(false)).toMatchObject({ throttle: true, steer: expect.closeTo(0.085) });
  key("keyup", "ध", "KeyW");
  expect(kb.read(false).throttle).toBe(false);
});

function keys() {
  const on: Record<string, (e: unknown) => void> = {};
  const target = { addEventListener: (t: string, f: (e: unknown) => void) => { on[t] = f; }, removeEventListener() {} };
  vi.stubGlobal("window", target);
  const kb = createKeyboard(target as unknown as HTMLElement, () => true);
  const send = (type: string) => (key: string, repeat = false) => on[type]({ key, code: key.length === 1 ? `Key${key.toUpperCase()}` : key, repeat, preventDefault() {}, stopPropagation() {} });
  return { kb, down: send("keydown"), up: send("keyup") };
}
test("a key still held after a pause works again without letting go", () => {
  const { kb, down } = keys();
  down("w");
  kb.clear(); // paused, then resumed
  expect(kb.read(false).throttle).toBe(false);
  down("w", true); // the keyboard repeating a held key
  expect(kb.read(false).throttle).toBe(true);
});
test("holding Enter or Space does not keep attacking", () => {
  const { kb, down } = keys();
  down("Enter", true);
  expect(kb.read(false).attack).toBeNull();
});
test("rolling from one steering key to the other turns at once, and back again on release", () => {
  const { kb, down, up } = keys();
  down("a");
  expect(kb.read(false).steer).toBeLessThan(0);
  down("d");
  expect(kb.read(false).steer).toBeGreaterThan(0);
  down("a", true); // a repeat is not a fresh press
  expect(kb.read(false).steer).toBeGreaterThan(0);
  up("d");
  expect(kb.read(false).steer).toBeLessThan(0);
});
test("letting go of W while the up arrow is held keeps the throttle on", () => {
  const { kb, down, up } = keys();
  down("w"); down("ArrowUp"); up("w");
  expect(kb.read(false).throttle).toBe(true);
});
