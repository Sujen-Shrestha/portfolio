import { crash } from "./riding";
import type { RaceState } from "./types";

/** Riders who run into something solid crash; the vehicle carries on. */
export function hitVehicles(state: RaceState) {
  for (const r of state.riders) {
    if (r.mode !== "riding" || r.safeTicks > 0 || r.y > 1.6) continue;
    const v = state.vehicles.find((o) =>
      o.kind !== "pedestrian" && Math.abs(o.x - r.x) < o.w / 2 + 0.35 && Math.abs(o.z - r.z) < o.l / 2 + 0.9);
    if (v) crash(state, r, `vehicle-${v.id}`);
  }
}
