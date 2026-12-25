import { VERSION, type Placing, type Refusal, type RoomInfo, type ToBrowser, type ToServer } from "./messages";

/** As much of a WebSocket as is needed. */
export type Socket = { send(text: string): void; close(): void; onopen: (() => void) | null; onclose: ((e: { code: number }) => void) | null; onmessage: ((e: { data: string }) => void) | null };
export type View = {
  /** Nowhere yet, on the way in, in a room, unreachable, or turned away. */
  where: "out" | "joining" | "room" | "lost" | "no"; why: Refusal | null;
  room: RoomInfo | null; /** Cut off, and dialling again. */ away: boolean; /** The character asked for was taken. */ taken: boolean;
  /** How the last race ended, until it has been looked at. */ table: Placing[] | null;
};
export const OUT: View = { where: "out", why: null, room: null, away: false, taken: false, table: null };
type Options = { dial: () => Socket; memory: { get(k: string): string | null; set(k: string, v: string): void }; onView: (v: View) => void; /** Begin, state and end of races. */ onRace: (m: Extract<ToBrowser, { t: "begin" | "state" | "end" }>) => void };

const KEY = "sadak-raja:room";
const ANSWER = 7000, SILENCE = 4000; // ms without an answer, or without news in a race, that mean the line is dead
const PAUSES = [400, 1000, 2000, 3000], PATIENCE = 45_000; // ms between attempts, and in all
const TAKEN_OVER = 1000; // how the server ends a line on purpose

/** Keeps one browser connected to its room. */
export function createClient({ dial, memory, onView, onRace }: Options) {
  let view = OUT, line: Socket | null = null, who = { code: null as string | null, name: "", look: "player" }, tries = 0, cutAt = 0;
  let again: ReturnType<typeof setTimeout> | undefined, watch: ReturnType<typeof setTimeout> | undefined;
  const show = (part: Partial<View>) => { view = { ...view, ...part }; onView(view); };
  const key = (code: string | null) => { try { const k = JSON.parse(memory.get(KEY) ?? "null"); return k && k.code === code && typeof k.token === "string" ? (k.token as string) : null; } catch { return null; } };
  const hangUp = () => { clearTimeout(again); clearTimeout(watch); const l = line; line = null; if (l) { l.onopen = l.onclose = l.onmessage = null; l.close(); } };
  const expect = (ms: number) => { clearTimeout(watch); watch = setTimeout(() => { hangUp(); cut(1006); }, ms); };
  const send = (m: ToServer) => { if (line && (m.t === "set" || (m.t === "start" && view.room?.host === view.room?.you))) expect(ANSWER); try { line?.send(JSON.stringify(m)); } catch { /* still opening: whatever matters is said again */ } };

  function connect() {
    hangUp();
    const l = (line = dial());
    expect(ANSWER);
    l.onopen = () => send({ t: "join", code: who.code, name: who.name, look: who.look, token: key(who.code), version: VERSION });
    l.onclose = (e) => { if (line === l) { line = null; cut(e.code); } };
    l.onmessage = (e) => hear(JSON.parse(e.data));
  }
  function cut(code: number) {
    clearTimeout(watch);
    if (code === TAKEN_OVER) { show({ where: view.where === "no" ? "no" : "lost", away: false }); return; }
    if (!tries) cutAt = Date.now();
    const waiting = !!view.room;
    if (waiting ? Date.now() - cutAt > PATIENCE : tries >= 1) { tries = 0; show({ where: "lost", away: false }); return; }
    if (waiting) show({ away: true });
    again = setTimeout(connect, PAUSES[Math.min(tries++, PAUSES.length - 1)]);
  }
  function hear(m: ToBrowser) {
    clearTimeout(watch);
    if (m.t === "room") {
      tries = 0; who = { ...who, code: m.code };
      memory.set(KEY, JSON.stringify({ code: m.code, token: m.token }));
      show({ where: "room", why: null, room: m, away: false, taken: false });
      return;
    }
    if (m.t === "no") {
      if (m.why === "taken" || (m.why === "busy" && view.where === "room" && !view.away)) { show({ taken: m.why === "taken" }); return; }
      hangUp(); tries = 0; show({ where: "no", why: m.why, room: null, away: false });
      return;
    }
    if (m.t === "state") expect(SILENCE);
    onRace(m);
    if (m.t === "end") show({ table: m.table });
  }
  return {
    get view() { return view; },
    /** Into the room with this code, or a new one. */
    open(code: string | null, name: string, look: string) { who = { code, name, look }; tries = 0; show({ ...OUT, where: "joining" }); connect(); },
    retry() { tries = 0; show({ where: "joining", why: null }); connect(); },
    send,
    /** The table has been looked at. */
    seen() { show({ table: null }); },
    leave() { send({ t: "leave" }); hangUp(); show(OUT); },
    dispose() { hangUp(); },
  };
}
export type Client = ReturnType<typeof createClient>;
