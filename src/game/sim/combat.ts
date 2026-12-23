import { crash } from "./riding";
import { DT, TICKS, type Input, type RaceState, type Rider, type RiderId, type Weapon } from "./types";

type Move = { windup: number; active: number; recovery: number; damage: number; shove: number };
export const ATTACKS: Record<"punch" | "kick" | Weapon, Move> = {
  punch: { windup: 6, active: 4, recovery: 12, damage: 12, shove: 1 },
  kick: { windup: 14, active: 5, recovery: 20, damage: 18, shove: 4.5 },
  lathi: { windup: 12, active: 5, recovery: 18, damage: 26, shove: 2 },
  chain: { windup: 12, active: 5, recovery: 18, damage: 22, shove: 3 },
  umbrella: { windup: 10, active: 5, recovery: 14, damage: 16, shove: 1.5 },
};
export const REACH_X = 2.2;
export const REACH_Z = 2.5;

export function moveOf(r: Rider): Move | null {
  if (!r.attack) return null;
  if (r.attack.kind !== "weapon") return ATTACKS[r.attack.kind];
  return r.weapon ? ATTACKS[r.weapon] : null;
}

const inReach = (a: Rider, b: Rider) =>
  b !== a && b.mode === "riding" && b.safeTicks === 0 && Math.abs(b.x - a.x) <= REACH_X && Math.abs(b.z - a.z) <= REACH_Z && Math.abs(b.y - a.y) < 1.2;

/** Officers only strike whoever they are after, or whoever they are fighting off. */
const isMark = (state: RaceState, a: Rider, b: Rider) =>
  a.kind !== "police" || (b.kind !== "police" && (b.kind === "player" ? state.pursuers.includes(a.id) : b.id === a.target));

/** Closest rider in reach, optionally only on one side. */
function target(state: RaceState, a: Rider, side?: number): Rider | undefined {
  return state.riders
    .filter((b) => inReach(a, b) && isMark(state, a, b) && (side === undefined || (b.x - a.x) * side > -0.2))
    .sort((b, c) => Math.abs(b.x - a.x) - Math.abs(c.x - a.x))[0];
}

export function stepCombat(state: RaceState, inputs: Record<RiderId, Input>) {
  for (const r of state.riders) {
    if (r.mode !== "riding") { r.attack = null; continue; }
    if (r.stamina < 100 && state.tick - r.lastHitTick > 4 * TICKS) r.stamina = Math.min(100, r.stamina + 6 * DT);

    if (r.attack) {
      r.attack.tick++;
      const m = moveOf(r);
      if (!m || r.attack.tick >= m.windup + m.active + m.recovery) r.attack = null;
      else if (!r.attack.landed && r.attack.tick >= m.windup && r.attack.tick < m.windup + m.active) strike(state, r, m);
      continue;
    }

    const input = inputs[r.id];
    if (!input?.attack || (input.attack === "weapon" && !r.weapon)) continue;
    const near = target(state, r);
    const side = input.steer ? Math.sign(input.steer) : near ? Math.sign(near.x - r.x) || 1 : 1;
    r.attack = { kind: input.attack, side: side as -1 | 1, tick: 0, landed: false };
  }
}

function strike(state: RaceState, a: Rider, m: Move) {
  const { kind, side } = a.attack!;
  const b = target(state, a, side);
  if (!b) return;
  a.attack!.landed = true;

  const theirs = moveOf(b);
  if (kind === "punch" && !a.weapon && b.attack?.kind === "weapon" && theirs && b.attack.tick <= theirs.windup) {
    a.weapon = b.weapon;
    b.weapon = null;
    state.events.push({ type: "steal", rider: a.id, other: b.id });
  }
  b.attack = null;
  b.stamina = Math.max(0, b.stamina - m.damage);
  b.speed = Math.max(0, b.speed - m.damage * 0.22); // a blow knocks you off your stride
  b.lastHitTick = state.tick;
  b.lastHitBy = a.id;
  b.vx += side * m.shove;
  b.grudges[a.id] = (b.grudges[a.id] ?? 0) + 1;
  state.events.push({ type: "hit", rider: a.id, other: b.id, kind });
  if (b.stamina > 0) return;
  if (!a.weapon && b.weapon && b.kind !== "police") {
    a.weapon = b.weapon;
    b.weapon = null;
    state.events.push({ type: "steal", rider: a.id, other: b.id });
  }
  crash(state, b, a.id);
}
