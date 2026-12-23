import { expect, test } from "vitest";
import { readHud } from "./readHud";
import { metres } from "../text";
import { createRace } from "../sim/race";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { mapById } from "../data/maps";
import { route } from "./MiniMap";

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

const on = (id: string, z: number, x = -2) => { const s = createRace({ map: mapById(id), seed: 1, playerBike: BIKES.commuter }); s.phase = "racing"; s.tick = 400; Object.assign(s.riders[0], { z, x, speed: 20 }); return s; };
test("before a fork both ways are named, with how far and what road, and the one you are lined up for is marked", () => {
  const f = mapById("chitwan").forks![0], s = on("chitwan", f.from - 150, -3);
  const d = readHud(s).fork!;
  expect(d.left).toMatchObject({ name: "National Park", road: "gravel" });
  expect(d.right.road).toBe("good road");
  expect(d.right.metres).toBeGreaterThan(d.left.metres);
  expect(d.side).toBe(-1);
  s.riders[0].x = 3;
  expect(readHud(s).fork!.side).toBe(1);
  s.riders[0].z = f.from + 60;
  expect(readHud(s).fork).toBeNull();
  expect(readHud(on("pokhara", 1000)).fork).toBeNull();
});
test("a landslide ahead is called out until it is behind", () => {
  const z = mapById("sindhuli").slides![0], s = on("sindhuli", z - 150);
  expect(readHud(s).warn).toBeNull();
  s.vehicles.push({ id: 9999, kind: "rock", z, x: 2, speed: 0, w: 2, l: 2, y: 0 });
  expect(readHud(s).warn).toBe("Landslide! Keep left");
  s.riders[0].z = z + 30;
  expect(readHud(s).warn).toBeNull();
});
test("the Ring Road comes round almost to where it began; forks show as two lines", () => {
  const m = mapById("kathmandu"), r = route(m), [ax, ay] = r.at(0), [bx, by] = r.at(m.length), far = Math.max(...Array.from({ length: 60 }, (_, i) => { const [x, y] = r.at((i / 60) * m.length); return Math.hypot(x - ax, y - ay); }));
  expect(Math.hypot(bx - ax, by - ay)).toBeLessThan(far * 0.35);
  const c = mapById("chitwan"), f = c.forks![0], mid = (f.from + f.to) / 2, [lx, ly] = route(c).at(mid, -1), [rx, ry] = route(c).at(mid, 1);
  expect(Math.hypot(lx - rx, ly - ry)).toBeGreaterThan(4);
  expect(route(c).at(f.from - 200, -1)).toEqual(route(c).at(f.from - 200, 1));
});
