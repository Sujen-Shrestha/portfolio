import type { MapDef } from "../sim/types";
import { CHITWAN } from "./chitwan";
import { KATHMANDU } from "./kathmandu";
import { MUSTANG } from "./mustang";
import { POKHARA } from "./pokhara";
import { PRITHVI } from "./prithvi";
import { SINDHULI } from "./sindhuli";

/** Gentlest first. */
export const MAPS: MapDef[] = [POKHARA, CHITWAN, PRITHVI, KATHMANDU, MUSTANG, SINDHULI];
export const mapById = (id: string): MapDef => MAPS.find((m) => m.id === id) ?? POKHARA;
