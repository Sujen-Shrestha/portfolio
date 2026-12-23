import { expect, test } from "vitest";
import { readHud } from "./readHud";
import { metres } from "../text";
import { createRace } from "../sim/race";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";

function scene() {
  const s = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });
  s.phase = "racing";
  s.tick = 5000;
  s.riders.forEach((r, i) => { if (r.kind === "rival") r.z = 500 + i * 100; }); // 600 .. 1200
  return s;
}
test("distances read naturally", () => { expect([4.4, 340, 999, 1240].map((m) => metres(m))).toEqual(["4 m", "340 m", "999 m", "1.2 km"]); });
test("shows the nearest rider ahead and behind, by name", () => {
  const s = scene();
  s.riders[0].z = 830;
  const d = readHud(s);
  expect(d.ahead).toEqual({ name: "Momo Maharani", gap: 70 });
  expect(d.behind).toEqual({ name: "Baje Bullet", gap: 30 });
});
test("in front there is nobody ahead, and riders out of the race are ignored", () => {
  const s = scene();
  s.riders[0].z = 1300;
  s.riders[7].mode = "wrecked";
  const d = readHud(s);
  expect(d.place).toBe(1);
  expect(d.ahead).toBeNull();
  expect(d.behind).toEqual({ name: "Hero Hiralal", gap: 200 });
});
test("names a famous place while passing it", () => {
  const s = scene(), at = (z: number) => { s.riders[0].z = z; return readHud(s).site?.id; };
  expect(at(3270)).toBe("stupa");
  expect(at(2700)).toBeUndefined();
});
test("counts officers out of action", () => {
  const s = scene();
  s.riders.find((r) => r.kind === "police")!.mode = "wrecked";
  expect(readHud(s).copsDown).toBe(1);
});
