import { readFileSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import atlas from "../assets/atlas.json";
import { RIVALS } from "../data/rivals";
import { POKHARA } from "../data/pokhara";
import { BIKES } from "../data/bikes";
import { createRace } from "../sim/race";
import { riderFrame, vehicleFrame } from "./sprites";
import type { Rider, VehicleKind } from "../sim/types";

const names = new Set(Object.keys(atlas));
const base = createRace({ map: POKHARA, seed: 1, playerBike: BIKES.commuter });

test("every rider has a frame for every state the game can show", () => {
  expect(base.riders).toHaveLength(10);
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
    of({ attack: { kind: "kick", side: 1, tick: 15, landed: false } }),
  ];
  expect(new Set(frames).size).toBe(frames.length);
});

test("vehicles, props and the roadblock have art", () => {
  const kinds: VehicleKind[] = ["microbus", "truck", "tempo", "taxi", "tractor", "cow", "pedestrian"];
  const need = kinds.flatMap((kind) => [1, -1].map((speed) => vehicleFrame({ id: 1, kind, z: 0, x: 0, speed, w: 1, l: 1 }, 0)));
  const props = POKHARA.segments.flatMap((s) => s.props.map((p) => p.kind));
  expect([...new Set([...need, ...props, "barrier", "gate"])].filter((n) => !names.has(n))).toEqual([]);
});

test("the atlas stays under 1.5 MB", () => {
  const file = new URL("../assets/atlas.webp", import.meta.url);
  expect(statSync(file).size).toBeLessThan(1.5 * 1024 * 1024);
  expect(readFileSync(file).subarray(8, 12).toString()).toBe("WEBP");
});
