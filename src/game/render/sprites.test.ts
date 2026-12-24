import { readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import atlas from "../assets/atlas.json";
import crew from "../assets/crew.json";
import gang from "../assets/gang-sheet.json";
import pokhara from "../assets/sets/pokhara.json";
import { POKHARA } from "../data/pokhara";
import { BIKES } from "../data/bikes";
import { createRace } from "../sim/race";
import { bikeFrame, LEAN_STEP, riderFrame, riderTilt, vehicleFrame } from "./sprites";
import type { Rider, VehicleKind } from "../sim/types";

const names = new Set([...Object.keys(atlas), ...Object.keys(crew), ...Object.keys(gang)]);
const base = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });

test("every rider has a frame for every state the game can show", () => {
  expect(base.riders).toHaveLength(13);
  const missing = new Set<string>();
  const need = (r: Rider) => { const f = riderFrame(r, 0); if (!names.has(f)) missing.add(f); };
  for (const r of base.riders) {
    for (const lean of [-1, -0.5, 0, 0.5, 1]) need({ ...r, lean });
    for (const weapon of ["lathi", "chain", "umbrella"] as const) {
      for (const kind of ["punch", "kick", "weapon"] as const) {
        for (let tick = 0; tick < 35; tick++) need({ ...r, weapon, attack: { kind, side: 1, tick, landed: false } });
      }
    }
    need({ ...r, lastHitTick: 0 });
    for (let cheerTicks = 0; cheerTicks <= 80; cheerTicks++) need({ ...r, cheerTicks });
    for (let starting = 1; starting < 30; starting++) need({ ...r, mode: "crashed", modeTicks: 200, starting });
    for (let modeTicks = 0; modeTicks < 60; modeTicks++) for (const speed of [0, 20]) { const f = bikeFrame({ ...r, modeTicks, fallen: { z: 0, x: 0, y: 0, vx: 0, vy: 0, speed } }); if (!names.has(f)) missing.add(f); }
    for (let modeTicks = 0; modeTicks <= 150; modeTicks++) need({ ...r, mode: "crashed", modeTicks });
    for (const mode of ["busted", "wrecked", "finished"] as const) need({ ...r, mode, modeTicks: 500 });
  }
  expect([...missing]).toEqual([]);
});

test("different states look different", () => {
  const r = base.riders[0];
  const of = (p: Partial<Rider>) => riderFrame({ ...r, ...p }, 1000);
  const frames = [
    of({}), of({ lean: -1 }), of({ lean: 1 }), of({ lastHitTick: 995 }), of({ mode: "crashed", modeTicks: 5 }), of({ mode: "crashed", modeTicks: 120 }),
    of({ attack: { kind: "punch", side: 1, tick: 1, landed: false } }), of({ attack: { kind: "punch", side: 1, tick: 7, landed: false } }),
    of({ cheerTicks: 40 }), of({ mode: "crashed", modeTicks: 200, starting: 5 }), of({ mode: "busted" }),
    of({ attack: { kind: "kick", side: 1, tick: 15, landed: false } }),
  ];
  expect(new Set(frames).size).toBe(frames.length);
});

test("vehicles, props and the roadblock have art", () => {
  const kinds: VehicleKind[] = ["microbus", "bus", "coach", "micro", "jeep", "truck", "tempo", "taxi", "tractor", "cow", "pedestrian"];
  const need = kinds.flatMap((kind) => [1, -1].map((speed) => vehicleFrame({ id: 1, kind, z: 0, x: 0, speed, w: 1, l: 1 }, 0)));
  const props = POKHARA.segments.flatMap((s) => s.props.map((p) => p.kind));
  expect([...new Set([...need, ...props, "barrier", "gate", "checkpost", "stupa", "house", "pine"])].filter((n) => !names.has(n) && !(n in pokhara))).toEqual([]);
});

test("the atlas stays under 2.2 MB", () => {
  const file = new URL("../assets/atlas.webp", import.meta.url);
  expect(statSync(file).size).toBeLessThan(2.2 * 1024 * 1024);
  expect(readFileSync(file).subarray(8, 12).toString()).toBe("WEBP");
});

test("leaning is one smooth sweep: the frame plus the tilt never jumps", () => {
  const r = base.riders[0];
  let last = -Infinity;
  for (let lean = -1; lean <= 1.0001; lean += 0.02) {
    const angle = Number(riderFrame({ ...r, lean }, 1000).split("lean")[1]) * LEAN_STEP + riderTilt({ ...r, lean }, 1000);
    if (last > -Infinity) { expect(angle - last).toBeGreaterThan(0); expect(angle - last).toBeLessThan(0.02); }
    last = angle;
  }
  expect(riderTilt({ ...r, lean: 0.3, mode: "crashed" }, 1000)).toBe(0);
});

test("a wrecked rider ends up lying down, however long the camera stays", () => {
  const r = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter }).riders[0];
  for (const modeTicks of [60, 100, 170]) expect(riderFrame({ ...r, mode: "wrecked", modeTicks }, 0)).toBe("player/tumble-3");
});
