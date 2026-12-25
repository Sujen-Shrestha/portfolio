import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createClient, type Socket, type View } from "./client";
import type { RoomInfo, ToBrowser } from "./messages";

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });
const ROOM: RoomInfo = { t: "room", code: "KTM4XR", you: 1, token: "a".repeat(26), host: 1, members: [{ id: 1, name: "Sujen", look: "player", here: true }], road: "pokhara", level: "normal", rivals: true, racing: false };

/** A line whose other end the test holds. */
function setup(up = true) {
  const lines: (Socket & { sent: any[]; shut: boolean })[] = [], views: View[] = [], got: ToBrowser[] = [], kept = new Map<string, string>();
  let works = up;
  const client = createClient({
    dial: () => { const s = { sent: [] as any[], shut: false, send(t: string) { s.sent.push(JSON.parse(t)); }, close() { s.shut = true; }, onopen: null, onclose: null, onmessage: null } as Socket & { sent: any[]; shut: boolean }; lines.push(s); setTimeout(() => (works ? s.onopen?.() : s.onclose?.({ code: 1006 })), 10); return s; },
    memory: { get: (k) => kept.get(k) ?? null, set: (k, v) => void kept.set(k, v) },
    onView: (v) => views.push(v), onRace: (m) => got.push(m),
  });
  const line = () => lines[lines.length - 1];
  return { client, lines, views, got, line, say: (m: ToBrowser) => line().onmessage?.({ data: JSON.stringify(m) }), cut: (code = 1006) => line().onclose?.({ code }), set works(v: boolean) { works = v; }, get view() { return views[views.length - 1]; } };
}
const inRoom = () => { const w = setup(); w.client.open(null, "Sujen", "player"); vi.advanceTimersByTime(20); w.say(ROOM); return w; };

test("nothing is dialled until asked", () => { const w = setup(); vi.advanceTimersByTime(60_000); expect(w.lines).toHaveLength(0); });
test("opening a room says who you are and shows it", () => { const w = inRoom(); expect(w.line().sent[0]).toMatchObject({ t: "join", code: null, name: "Sujen", look: "player", token: null }); expect(w.view).toMatchObject({ where: "room", room: { code: "KTM4XR" } }); });
test("a server that cannot be reached is said to be so, after a second try; Retry dials again", () => {
  const w = setup(false); w.client.open(null, "Sujen", "player"); vi.advanceTimersByTime(5000); expect(w.lines).toHaveLength(2); expect(w.view.where).toBe("lost");
  w.works = true; w.client.retry(); vi.advanceTimersByTime(20); w.say(ROOM); expect(w.view.where).toBe("room");
});
test("a line that never opens counts as unreachable", () => { const w = setup(); w.client.open(null, "S", "player"); const l = w.line(); l.onopen = null; vi.advanceTimersByTime(30_000); expect(w.view.where).toBe("lost"); });
test("a line cut in a room is dialled again, with the key to your seat", () => {
  const w = inRoom(); w.cut(); expect(w.view).toMatchObject({ where: "room", away: true }); vi.advanceTimersByTime(1000);
  expect(w.lines).toHaveLength(2); expect(w.line().sent[0]).toMatchObject({ t: "join", code: "KTM4XR", token: ROOM.token }); w.say(ROOM); expect(w.view).toMatchObject({ where: "room", away: false });
});
test("it gives up after a while", () => { const w = inRoom(); w.works = false; w.cut(); vi.advanceTimersByTime(90_000); expect(w.view.where).toBe("lost"); const n = w.lines.length; vi.advanceTimersByTime(60_000); expect(w.lines).toHaveLength(n); });
test("a race that falls silent is a cut line, whatever the browser thinks", () => { const w = inRoom(); w.say({ ...ROOM, racing: true }); w.say({ t: "state", s: { t: 3 }, n: null }); vi.advanceTimersByTime(6000); expect(w.lines.length).toBeGreaterThan(1); });
test("a room that has closed, as after a restart", () => { const w = inRoom(); w.cut(1012); vi.advanceTimersByTime(1000); w.say({ t: "no", why: "gone" }); expect(w.view).toMatchObject({ where: "no", why: "gone", room: null }); vi.advanceTimersByTime(60_000); expect(w.lines).toHaveLength(2); });
test("a seat taken over by another window is not fought for", () => { const w = inRoom(); w.cut(1000); vi.advanceTimersByTime(60_000); expect(w.lines).toHaveLength(1); expect(w.view.where).toBe("lost"); });
test("a character already taken keeps you in the room", () => { const w = inRoom(); w.say({ t: "no", why: "taken" }); expect(w.view).toMatchObject({ where: "room", taken: true }); w.client.send({ t: "set", look: "momo" }); w.say(ROOM); expect(w.view.taken).toBe(false); });
test("leaving says goodbye, hangs up and stays gone", () => { const w = inRoom(); w.client.leave(); expect(w.line().sent[w.line().sent.length - 1]).toEqual({ t: "leave" }); expect(w.line().shut).toBe(true); w.cut(1000); vi.advanceTimersByTime(60_000); expect(w.lines).toHaveLength(1); });
test("reloading the page finds the same seat", () => { const w = inRoom(); w.client.leave(); const v = inRoom(); v.client.dispose(); v.client.open("KTM4XR", "Sujen", "player"); vi.advanceTimersByTime(20); expect(v.line().sent[0].token).toBe(ROOM.token); v.client.open("ABCDEF", "Sujen", "player"); vi.advanceTimersByTime(20); expect(v.line().sent[0].token).toBeNull(); });
test("race news is passed on, the table is kept to show", () => { const w = inRoom(); const end: ToBrowser = { t: "end", table: [{ look: "player", name: "Sujen", time: 900 }] }; w.say(end); expect(w.got).toEqual([end]); expect(w.view.table).toHaveLength(1); w.client.seen(); expect(w.view.table).toBeNull(); });
