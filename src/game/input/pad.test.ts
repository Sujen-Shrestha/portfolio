import { afterEach, expect, test, vi } from "vitest";
import { createKeyboard } from "./keyboard";

const target = () => { const t = new EventTarget(); vi.stubGlobal("window", t); return t as unknown as HTMLElement; };
afterEach(() => vi.unstubAllGlobals());

test("by touch the bike goes by itself, steers as far as the thumb, and brakes while held", () => {
  const k = createKeyboard(target(), () => true);
  expect(k.read(false).throttle).toBe(false);
  k.pad.auto = true;
  expect(k.read(false).throttle).toBe(true);
  k.pad.steer = -0.5;
  for (let i = 0; i < 30; i++) k.read(false);
  expect(k.read(false).steer).toBeCloseTo(-0.5);
  k.pad.brake = true;
  expect(k.read(false)).toMatchObject({ throttle: false, brake: true });
});
test("a tap strikes once, and letting go of everything on a pause keeps the bike going by itself", () => {
  const k = createKeyboard(target(), () => true);
  k.pad.auto = true;
  k.hit("strike");
  expect(k.read(true).attack).toBe("weapon");
  k.hit("kick");
  expect(k.read(true).attack).toBe("kick");
  k.pad.steer = 1; k.pad.brake = true;
  k.clear();
  expect(k.read(false)).toMatchObject({ throttle: true, brake: false, steer: 0, attack: null });
});
