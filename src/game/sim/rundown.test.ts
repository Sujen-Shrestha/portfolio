import { expect, test } from "vitest";
import { BIKES } from "../data/bikes";
import { mapById, MAPS } from "../data/maps";
import { between } from "../data/course";
import { createRace, IDLE, step } from "./race";
import { TUMBLE } from "./riding";

function meet(x: number, speed = 25) {
  const s = createRace({ map: mapById("pokhara"), seed: 3, playerBike: BIKES.commuter }), [me, foe] = s.riders;
  Object.assign(s, { phase: "racing", tick: 400, vehicles: [], prowlers: [] });
  s.riders.slice(2).forEach((r, i) => Object.assign(r, { z: 2000 + i * 30 }));
  Object.assign(me, { z: 300, x: 0, speed });
  Object.assign(foe, { z: 304, x, speed: 0, mode: "crashed", modeTicks: TUMBLE + 5, stamina: 80, fallen: { z: 340, x: 4, y: 0, speed: 0, vx: 0, vy: 0 } });
  const seen: string[] = [];
  for (let i = 0; i < 20; i++) { step(s, { player: { ...IDLE, throttle: true } }); for (const e of s.events) if (e.type === "trample") seen.push(`${e.rider}>${e.other}`); }
  return { me, foe, seen };
}

test("the player can run down a rival who is off the bike", () => {
  const { me, foe, seen } = meet(0);
  expect(seen).toEqual([`player>${foe.id}`]);
  expect(foe.stamina).toBeLessThan(80);
  expect(foe.modeTicks).toBeLessThan(TUMBLE);
  expect(foe.grudges.player).toBeGreaterThan(0);
  expect(me.mode).toBe("riding");
});

test("riding past them, or creeping, does no harm", () => {
  expect(meet(2.5).seen).toEqual([]);
  expect(meet(0, 0).seen).toEqual([]);
});

test("every divided road is marked at both points of its island, and nothing marks the tarmac", () => {
  for (const m of MAPS) for (const f of m.forks ?? []) {
    const island = m.segments.flatMap((s, i) => { const g = between(s); return g && i * 5 >= f.from && i * 5 < f.to ? s.props.filter((p) => p.kind === "divide" || p.kind === "barricade").map((p) => ({ ...p, z: i * 5, g })) : []; });
    expect(island.filter((p) => p.kind === "divide"), m.id).toHaveLength(1);
    expect(island[0].kind, m.id).toBe("divide");
    expect(island.some((p) => p.z > f.to - 90), m.id).toBe(true);
    for (const p of island) { expect(p.x - 1.2, `${m.id} ${p.z}`).toBeGreaterThan(p.g[0]); expect(p.x + 1.2, `${m.id} ${p.z}`).toBeLessThan(p.g[1]); }
    expect(m.segments.filter((s, i) => i * 5 < f.to && i * 5 > f.to - 130 && s.props.some((p) => p.say === "merge")).length, m.id).toBeGreaterThan(0);
  }
});
