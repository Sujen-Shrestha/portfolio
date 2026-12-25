import type { Difficulty } from "../data/difficulty";
import { MAPS } from "../data/maps";
import { RIVALS } from "../data/rivals";
import type { Input } from "../sim/types";
import type { Packed, Setup } from "./pack";

declare const __RULES__: string;
/** Fingerprint of the race rules, set when building. Browser and server must have the same. */
export const VERSION: string = __RULES__;

export const SEATS = 8;
export const NAME = 12;
/** What room codes are made of: nothing that looks like something else. */
export const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", CODE_LENGTH = 6;
/** The characters to pick from. */
export const LOOKS: string[] = ["player", ...RIVALS.map((r) => r.look)];

export type Join = { t: "join"; code: string | null; name: string; look: string; token: string | null; version: string };
export type Settings = { road?: string; level?: Difficulty; rivals?: boolean; look?: string; name?: string };
/** `n` numbers the first of the controls; there is one for each tick. */
export type Controls = { t: "input"; n: number; keys: number[] };
export type ToServer = Join | ({ t: "set" } & Settings) | { t: "start" } | Controls | { t: "leave" };

/** Someone in a room. `id` stays theirs for as long as they are in it. */
export type Member = { id: number; name: string; look: string; here: boolean };
export type RoomInfo = { t: "room"; code: string; you: number; token: string; host: number; members: Member[]; road: string; level: Difficulty; rivals: boolean; racing: boolean };
/** Why not: no such room, no place left, different rules, character taken, too many rooms, or asked for too much. */
export type Refusal = "gone" | "full" | "version" | "taken" | "busy";
export type Placing = { look: string; name: string | null; /** Ticks from the start; null if still on the road. */ time: number | null };
export type Begin = { t: "begin"; setup: Setup; names: Record<string, string>; you: string };
/** How the race stands, and the number of the last of your controls it includes. */
export type Told = { t: "state"; s: Packed; n: number | null };
export type ToBrowser = RoomInfo | Begin | Told | { t: "end"; table: Placing[] } | { t: "no"; why: Refusal };

const LIMIT = 512, BATCH = 60, ATTACKS = [null, "punch", "kick", "weapon"] as const, TOP = 200 * 16 + 15;
const LEVELS: Difficulty[] = ["easy", "normal", "hard"];

/** One tick of controls as a single number. */
export const keysOf = (i: Input): number => (i.throttle ? 1 : 0) + (i.brake ? 2 : 0) + ATTACKS.indexOf(i.attack) * 4 + (Math.round(Math.max(-1, Math.min(1, i.steer)) * 100) + 100) * 16;
export const inputOf = (k: number): Input => ({ throttle: !!(k & 1), brake: !!(k & 2), attack: ATTACKS[(k >> 2) & 3], steer: ((k >> 4) - 100) / 100 });

type Splitter = { segment(s: string): Iterable<{ segment: string }> };
const Segmenter = (Intl as unknown as { Segmenter?: new () => Splitter }).Segmenter;
const letters = (s: string) => (Segmenter ? Array.from(new Segmenter().segment(s), (p) => p.segment) : [...s]);
/** A name fit to show: no hidden marks, and at most 12 characters as a reader counts them. */
export function cleanName(raw: string): string {
  const plain = raw.normalize("NFC").replace(/\s+/g, " ").replace(/[^\P{C}\u200c\u200d]/gu, "").replace(/ +/g, " ").trim();
  return letters(plain).slice(0, NAME).map((c) => [...c].slice(0, 6).join("")).join("").trim();
}

const whole = (v: unknown, max: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= max;
const name = (v: unknown) => (typeof v === "string" && cleanName(v)) || null;
const isLook = (v: unknown): v is string => LOOKS.includes(v as string);
const isCode = (v: unknown): v is string => typeof v === "string" && v.length === CODE_LENGTH && [...v].every((c) => CODE.includes(c));

/** What a browser sent, or null if it is anything but a proper message. */
export function readToServer(text: string): ToServer | null {
  if (text.length > LIMIT || new TextEncoder().encode(text).length > LIMIT) return null;
  let m: Record<string, unknown>;
  try { m = JSON.parse(text); } catch { return null; }
  if (typeof m !== "object" || m === null || Array.isArray(m)) return null;
  if (m.t === "start" || m.t === "leave") return { t: m.t };
  if (m.t === "input") return whole(m.n, 1e9) && Array.isArray(m.keys) && m.keys.length > 0 && m.keys.length <= BATCH && m.keys.every((k) => whole(k, TOP)) ? { t: "input", n: m.n, keys: m.keys } : null;
  if (m.t === "join") {
    const called = name(m.name);
    if (!called || !isLook(m.look) || !(m.code === null || isCode(m.code)) || !(m.token === null || (typeof m.token === "string" && /^[\w-]{16,64}$/.test(m.token))) || typeof m.version !== "string" || m.version.length > 40) return null;
    return { t: "join", code: m.code, name: called, look: m.look, token: m.token, version: m.version };
  }
  if (m.t !== "set") return null;
  const out: { t: "set" } & Settings = { t: "set" };
  if (m.road !== undefined) { if (!MAPS.some((q) => q.id === m.road)) return null; out.road = m.road as string; }
  if (m.level !== undefined) { if (!LEVELS.includes(m.level as Difficulty)) return null; out.level = m.level as Difficulty; }
  if (m.rivals !== undefined) { if (typeof m.rivals !== "boolean") return null; out.rivals = m.rivals; }
  if (m.look !== undefined) { if (!isLook(m.look)) return null; out.look = m.look; }
  if (m.name !== undefined) { const called = name(m.name); if (!called) return null; out.name = called; }
  return out;
}
