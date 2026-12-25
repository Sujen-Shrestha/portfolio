import { trackOf } from "./people";
import { snappingAt } from "./prowlers";
import { crash } from "./riding";
import { brink } from "./track";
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
  a.kind !== "police" || (b.kind !== "police" && (b.kind === "player" ? trackOf(state, b).pursuers.includes(a.id) : b.id === a.target));

/** Who a blow is meant for: the closest rider in reach, on the preferred side if anyone is there. */
function target(state: RaceState, a: Rider, side: number): Rider | undefined {
  const far = (b: Rider) => Math.abs(b.x - a.x) + ((b.x - a.x) * side < 0 ? 10 : 0);
  let best: Rider | undefined;
  for (const b of state.riders) if (inReach(a, b) && isMark(state, a, b) && (!best || far(b) < far(best))) best = b;
  return best;
}
const sideOf = (a: Rider, b: Rider, otherwise: -1 | 1): -1 | 1 => (b.x > a.x ? 1 : b.x < a.x ? -1 : otherwise);

export function stepCombat(state: RaceState, inputs: Record<RiderId, Input>) {
  for (const r of state.riders) {
    if (r.mode !== "riding") { r.attack = null; continue; }
    if (r.stamina < 100 && state.tick - r.lastHitTick > 4 * TICKS) r.stamina = Math.min(100, r.stamina + 6 * DT);

    if (r.attack) {
      r.attack.tick++;
      const m = moveOf(r);
      // Keep turning toward the target until the blow lands, so what is drawn is what hits.
      const mark = m && !r.attack.landed && r.attack.tick < m.windup + m.active ? target(state, r, r.attack.side) : undefined;
      if (mark) r.attack.side = sideOf(r, mark, r.attack.side);
      if (!m || r.attack.tick >= m.windup + m.active + m.recovery) r.attack = null;
      else if (!r.attack.landed && r.attack.tick >= m.windup && r.attack.tick < m.windup + m.active) strike(state, r, m);
      continue;
    }

    const input = inputs[r.id];
    if (!input?.attack || (input.attack === "weapon" && !r.weapon)) continue;
    // Steering only chooses between two enemies, or where to swing at thin air.
    const lean = Math.sign(input.steer), near = target(state, r, lean), side = near ? sideOf(r, near, 1) : snappingAt(state, r) || (lean < 0 ? -1 : 1);
    r.attack = { kind: input.attack, side, tick: 0, landed: false };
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
  // The player's boot sends whoever rides along a drop over it, barrier or not.
  const drop = kind === "kick" && a.kind === "player" ? brink(state.map, b.z, b.x, side) : null;
  if (b.stamina > 0 && drop === null) return;
  if (!a.weapon && b.weapon && b.kind !== "police") {
    a.weapon = b.weapon;
    b.weapon = null;
    state.events.push({ type: "steal", rider: a.id, other: b.id });
  }
  crash(state, b, a.id);
  if (drop !== null) Object.assign(b, { vx: side * (13 + 3 * drop), y: 0.6, vy: 5 }); // fast enough that no barrier holds them
}
