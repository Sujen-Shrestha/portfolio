import { expect, test } from "vitest";
import { onBike } from "./tyre";
import { SIDE_LAMPS } from "./sprites";

const at = (frame: string, side: number, flip = false, turn = 0) => { const [x, y] = SIDE_LAMPS[frame.split("/")[0]]; return onBike(frame, flip, turn, side * x, y); };

test("side lights sit on the lamps drawn on the bike, however it leans", () => {
  // Where the lamps are in the drawings, in metres, measured from the sprites.
  const drawn: [string, number, number, number][] = [
    ["player/lean0", -1, -0.202, 0.733], ["player/lean0", 1, 0.206, 0.726], ["player/lean2", -1, 0.224, 0.725], ["player/lean2", 1, 0.607, 0.529], ["player/lean-2", 1, -0.213, 0.729], ["player/lean-1", -1, -0.422, 0.652],
    ["police/lean-2", -1, -0.604, 0.5], ["police/lean1", 1, 0.415, 0.62], ["chiya/lean2", 1, 0.537, 0.437], ["baje/lean-2", -1, -0.601, 0.504], ["dai/lean2", 1, 0.593, 0.497], ["yeti/lean2", 1, 0.615, 0.642], ["momo/lean-1", -1, -0.384, 0.554],
    ["player/punch-1", 1, 0.228, 0.721], ["police/kick-2", -1, -0.392, 0.634],
  ];
  for (const [frame, side, x, y] of drawn) { const p = at(frame, side); expect(Math.hypot(p.x - x, p.y - y), `${frame} ${side}`).toBeLessThan(0.05); }
});

test("a mirrored blow keeps each light on its own side, and a skid turns them with the bike", () => {
  const a = at("player/kick-2", 1), b = at("player/kick-2", -1, true);
  expect(b.x).toBeCloseTo(-a.x); expect(b.y).toBeCloseTo(a.y); expect(b.turn).toBeCloseTo(-a.turn);
  const skid = at("player/lean0", 1, false, 0.3), r = Math.hypot(...[at("player/lean0", 1)].flatMap((p) => [p.x, p.y]));
  expect(Math.hypot(skid.x, skid.y)).toBeCloseTo(r); expect(skid.y).toBeLessThan(at("player/lean0", 1).y); expect(skid.turn).toBeCloseTo(0.3);
});
