import { LEVELS, type Difficulty } from "./data/difficulty";
import { position } from "./sim/race";
import { digits, LANGUAGES, TEXT, type Language } from "./text";
import { COUNTDOWN, TICKS, type MapDef, type RaceState } from "./sim/types";

/** Which sounds are on. */
export type Sound = { voice: boolean; effects: boolean; music: boolean };
/** Money in rupees; best times in seconds by map id. */
export type Save = { version: 1; money: number; best: Record<string, number>; sound: Sound; level: Difficulty; language: Language; /** The map last chosen. */ map: string };

const KEY = "sadak-raja:save";
export const PRIZES = [5000, 3000, 1500];
export const FINE = 1000;
/** Until the player chooses, follow the browser. */
const native = (): Language => (typeof navigator !== "undefined" && /^ne\b/i.test(navigator.language ?? "") ? "ne" : "en");
const blank = (): Save => ({ version: 1, money: 0, best: {}, sound: { voice: true, effects: true, music: true }, level: "normal", language: native(), map: "pokhara" });
/** Easy and hard races keep their own best times. */
export const bestKey = (map: MapDef, level: Difficulty) => (level === "normal" ? map.course : `${map.course}:${level}`);
/** Saves from before sounds were split hold a single mute switch. */
function readSound(v: Record<string, unknown> | null): Sound {
  const s = (v?.sound && typeof v.sound === "object" ? v.sound : {}) as Record<string, unknown>, on = v?.muted !== true;
  const pick = (k: string) => (typeof s[k] === "boolean" ? (s[k] as boolean) : on);
  return { voice: pick("voice"), effects: pick("effects"), music: pick("music") };
}

const amount = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v >= 0;
const store = (s?: Storage) => s ?? window.localStorage; // reading the property itself can throw

function read(storage?: Storage): Record<string, unknown> | null {
  const raw = store(storage).getItem(KEY);
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : null;
  } catch { return null; }
}
const newer = (v: Record<string, unknown> | null) => typeof v?.version === "number" && v.version > 1;

/** persistent is false when progress cannot be kept: storage is blocked, or belongs to a newer game. */
export function loadSave(storage?: Storage): { save: Save; persistent: boolean } {
  try {
    const v = read(storage);
    if (newer(v)) return { save: blank(), persistent: false };
    const best = v?.best && typeof v.best === "object" ? Object.entries(v.best).filter(([, t]) => amount(t)) : [];
    return { save: { version: 1, money: amount(v?.money) ? v.money : 0, best: Object.fromEntries(best), sound: readSound(v), level: LEVELS.find((l) => l === v?.level) ?? "normal", language: LANGUAGES.find((l) => l === v?.language) ?? native(), map: typeof v?.map === "string" ? v.map : "pokhara" }, persistent: true };
  } catch { return { save: blank(), persistent: false }; }
}

export function writeSave(save: Save, storage?: Storage): boolean {
  try {
    if (newer(read(storage))) return false;
    store(storage).setItem(KEY, JSON.stringify(save));
    return true;
  } catch { return false; }
}

export const raceSeconds = (s: RaceState) => (s.riders[0].finishTick === null ? null : (s.riders[0].finishTick - COUNTDOWN) / TICKS);

export function settle(save: Save, s: RaceState): Save {
  const mode = s.riders[0].mode, time = raceSeconds(s);
  if (mode === "busted") return { ...save, money: Math.max(0, save.money - FINE) };
  if (mode !== "finished" || time === null) return save;
  const key = bestKey(s.map, s.level), old = save.best[key];
  return {
    ...save,
    money: save.money + (PRIZES[position(s, "player") - 1] ?? 0),
    best: old !== undefined && old <= time ? save.best : { ...save.best, [key]: time },
  };
}

export const rupees = (n: number, l: Language = "en") => `${TEXT[l].rs} ${digits(l, n.toLocaleString("en-IN"))}`;
export const fineText = (change: number, l: Language = "en") => (change < 0 ? `${TEXT[l].finePaid}: ${rupees(-change, l)}` : TEXT[l].noFine);
