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
