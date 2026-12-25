import { beforeEach, describe, expect, test } from "vitest";
import { keysOf, LOOKS, VERSION, type Begin, type RoomInfo, type ToBrowser } from "../src/game/online/messages";
import { createRooms, type Rooms } from "./rooms";

const GO = keysOf({ throttle: true, brake: false, steer: 0, attack: null });
let clock = 0, seed = 1, rooms: Rooms;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
beforeEach(() => { clock = 1_000_000; seed = 1; rooms = createRooms({ now: () => clock, random, maxRooms: 3 }); });

/** One browser. `ride` keeps the throttle held, as a real one sends controls all the time. */
function browser(address = "1.1.1.1") {
  const got: ToBrowser[] = []; let closed = false, slow = false, n = 0;
  const line = rooms.connect(address, { send: (m) => { got.push(m); }, busy: () => slow, close: () => { closed = true; } });
  const say = (m: object) => line.message(JSON.stringify(m));
  return {
    got, say, line, hang: () => line.closed(), get closed() { return closed; }, set slow(v: boolean) { slow = v; },
    join: (code: string | null, name = "Sujen", look = "player", token: string | null = null, version = VERSION) => say({ t: "join", code, name, look, token, version }),
    ride: (keys = [GO, GO, GO]) => { say({ t: "input", n, keys }); n += keys.length; },
    all: <T extends ToBrowser["t"]>(t: T) => got.filter((m): m is Extract<ToBrowser, { t: T }> => m.t === t),
    get room() { return got.filter((m): m is RoomInfo => m.t === "room").at(-1)!; },
    get last() { return got.at(-1); },
    get refused() { return got.filter((m) => m.t === "no").at(-1); },
  };
}
type Browser = ReturnType<typeof browser>;
const pass = (seconds: number, riding: Browser[] = []) => { for (let i = 0; i < seconds * 20; i++) { for (const b of riding) b.ride(); clock += 50; rooms.tick(); } };
function pair() { const a = browser(), b = browser("2.2.2.2"); a.join(null); b.join(a.room.code, "Asha", "momo"); return [a, b] as const; }
const where = (b: Browser) => b.all("state").at(-1)!.s.t;

describe("making and joining", () => {
  test("a new room has a code, a host and sensible settings", () => {
    const a = browser(); a.join(null, "Sujen", "yeti");
    expect(a.room.code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/); expect(a.room.token).toMatch(/^[\w-]{16,64}$/);
    expect(a.room).toMatchObject({ host: a.room.you, road: "pokhara", level: "normal", rivals: true, racing: false, members: [{ name: "Sujen", look: "yeti", here: true }] });
  });
  test("whoever has the code comes in, and everyone is told", () => {
    const [a, b] = pair();
    for (const x of [a, b]) expect(x.room.members.map((m) => m.name)).toEqual(["Sujen", "Asha"]);
    expect(b.room.host).toBe(a.room.you); expect(b.room.token).not.toBe(a.room.token);
    expect(JSON.stringify(b.got)).not.toContain(a.room.token); // it is the key to their seat
  });
  test("a code that leads nowhere", () => { const a = browser(); a.join("ABCDEF"); expect(a.refused).toEqual({ t: "no", why: "gone" }); });
  test("a ninth person finds it full", () => {
    const a = browser(); a.join(null);
    LOOKS.slice(1).forEach((look, i) => browser(`9.9.9.${i}`).join(a.room.code, "x", look));
    const late = browser("8.8.8.8"); late.join(a.room.code); expect(late.refused).toEqual({ t: "no", why: "full" }); expect(a.room.members).toHaveLength(8);
  });
  test("other rules, other version: reload first", () => { const a = browser(); a.join(null, "S", "player", null, "old"); expect(a.refused).toEqual({ t: "no", why: "version" }); });
  test("the house is only so big", () => {
    for (const ip of ["1", "2", "3"]) browser(ip).join(null);
    const d = browser("4"); d.join(null); expect(d.refused).toEqual({ t: "no", why: "busy" });
  });
  test("one address cannot keep making rooms", () => {
    rooms = createRooms({ now: () => clock, random, maxRooms: 100 });
    for (let i = 0; i < 6; i++) browser().join(null);
    const more = browser(); more.join(null); expect(more.refused).toEqual({ t: "no", why: "busy" });
    const other = browser("7"); other.join(null); expect(other.room.code).toBeTruthy();
    clock += 11 * 60_000; rooms.tick(); const later = browser(); later.join(null); expect(later.room.code).toBeTruthy();
  });
  test("joining twice on one connection does nothing more", () => { const a = browser(); a.join(null); const code = a.room.code; a.join(null); expect(a.room.code).toBe(code); expect(rooms.count().rooms).toBe(1); });
});

describe("in the room", () => {
  test("someone whose character is taken arrives as a free one", () => { const a = browser(), b = browser(); a.join(null, "A", "yeti"); b.join(a.room.code, "B", "yeti"); expect(b.room.members[1].look).toBe("player"); });
  test("two want the same character: one gets it, the other is told and keeps theirs", () => {
    const [a, b] = pair(); a.say({ t: "set", look: "hero" }); b.say({ t: "set", look: "hero" });
    expect(b.refused).toEqual({ t: "no", why: "taken" }); expect(a.refused).toBeUndefined(); expect(a.room.members.map((m) => m.look)).toEqual(["hero", "momo"]);
  });
  test("only the host chooses the road and starts", () => {
    const [a, b] = pair(); b.say({ t: "set", road: "mustang", level: "hard", rivals: false }); b.say({ t: "start" });
    expect(a.room).toMatchObject({ road: "pokhara", racing: false });
    a.say({ t: "set", road: "mustang", level: "hard", rivals: false }); expect(b.room).toMatchObject({ road: "mustang", level: "hard", rivals: false });
    a.say({ t: "start" }); expect(b.room.racing).toBe(true); expect(b.all("begin")).toHaveLength(1);
  });
  test("when the host leaves, whoever has been there longest takes over", () => {
    const [a, b] = pair(), c = browser("3"); c.join(a.room.code, "Kiran", "dai"); a.say({ t: "leave" });
    expect(c.room.host).toBe(b.room.you); expect(c.room.members.map((m) => m.name)).toEqual(["Asha", "Kiran"]);
  });
  test("a host who only blinks keeps the room; one who is gone for good does not", () => {
    const [a, b] = pair(), { code, token, you } = a.room; a.hang(); pass(2);
    expect(b.room.members[0].here).toBe(false); expect(b.room.host).toBe(you);
    const again = browser(); again.join(code, "Sujen", "player", token); expect(again.room.you).toBe(you); expect(b.room.members[0].here).toBe(true);
    again.hang(); pass(6); expect(b.room.host).toBe(b.room.you);
    pass(30); expect(b.room.members.map((m) => m.name)).toEqual(["Asha"]);
  });
  test("a wrong key does not open someone's seat", () => { const [a, b] = pair(); a.hang(); const x = browser(); x.join(a.room.code, "X", "player", "a".repeat(24)); expect(x.room.you).not.toBe(a.room.you); expect(b.room.members).toHaveLength(3); });
});

describe("racing", () => {
  test("it waits for every browser to be ready, but not for ever", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(3, [a]);
    expect(where(a)).toBe(0); pass(1, [a, b]); expect(where(a)).toBeGreaterThan(30);
    const c = browser("3"), d = browser("4"); c.join(null); d.join(c.room.code, "D", "dai"); c.say({ t: "start" }); pass(9, [c]); expect(where(c)).toBeGreaterThan(30);
  });
  test("60 steps a second, told 20 times a second", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(1, [a, b]); const n = a.all("state").length, t = where(a);
    pass(10, [a, b]); expect(where(a) - t).toBeGreaterThanOrEqual(597); expect(where(a) - t).toBeLessThanOrEqual(603); expect(Math.abs(a.all("state").length - n - 200)).toBeLessThanOrEqual(2);
  });
  test("each is told which of their controls were used", () => { const [a, b] = pair(); a.say({ t: "start" }); pass(5, [a, b]); const s = a.all("state").at(-1)!; expect(s.n).toBeGreaterThan(280); expect(s.n).toBeLessThanOrEqual(300); });
  test("both start with the same race, each under their own character", () => {
    const [a, b] = pair(); a.say({ t: "start" }); const [x, y] = [a, b].map((q) => q.all("begin")[0] as Begin);
    expect(x.setup).toEqual(y.setup); expect([x.you, y.you]).toEqual(["player", "momo"]); expect(x.names).toEqual({ player: "Sujen", momo: "Asha" });
  });
  test("late controls are caught up with, never piled up", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(5, [a, b]);
    pass(0.5, [b]); a.ride(Array(30).fill(GO)); pass(3, [a, b]); const s = a.all("state").at(-1)!;
    expect(5 * 60 + 30 + 180 - s.n!).toBeLessThan(10);
  });
  test("a blow sent in a late bundle still lands on the server", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(4, [a, b]); pass(0.5, [b]);
    const keys = Array(30).fill(GO); keys[3] = keysOf({ throttle: true, brake: false, steer: 0, attack: "punch" }); a.ride(keys);
    let swung = false; for (let i = 0; i < 20; i++) { pass(0.05, [a, b]); swung ||= !!rooms.peek(a.room.code)!.riders.find((r) => r.id === "person-player")!.attack; } expect(swung).toBe(true);
  });
  test("after two seconds of silence the computer rides, and hands back on return", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(4, [a, b]); const bike = () => rooms.peek(a.room.code)!.riders.find((r) => r.id === "person-player")!, STOP = keysOf({ throttle: false, brake: true, steer: 0, attack: null });
    for (let i = 0; i < 80; i++) { a.ride([STOP, STOP, STOP]); pass(0.05, [b]); } expect(bike().speed).toBe(0);
    pass(1.5, [b]); expect(bike().speed).toBe(0); pass(4, [b]); expect(bike().speed).toBeGreaterThan(10);
    for (let i = 0; i < 100; i++) { a.ride([STOP, STOP, STOP]); pass(0.05, [b]); } expect(bike().speed).toBe(0);
  });
  test("dropping out and coming back gives the same bike and the whole picture", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(6, [a, b]); const { code, token } = b.room; b.hang(); pass(3, [a]);
    const again = browser("2.2.2.2"); again.join(code, "Asha", "momo", token);
    expect(again.all("begin")).toHaveLength(1); pass(1, [a, again]); expect(again.all("state")[0].s.r!.length).toBeGreaterThan(8); expect(where(again)).toBe(where(a));
  });
  test("a second window takes the seat from the first", () => { const [a, b] = pair(); const { code, token, you } = b.room, again = browser(); again.join(code, "Asha", "momo", token); expect(again.room.you).toBe(you); expect(b.closed).toBe(true); b.hang(); pass(1); expect(a.room.members[1].here).toBe(true); });
  test("whoever arrives during a race waits for the next one", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(3, [a, b]); const c = browser("3"); c.join(a.room.code, "Kiran", "dai"); pass(1, [a, b]);
    expect(c.room.racing).toBe(true); expect(c.all("begin")).toHaveLength(0); expect(c.all("state")).toHaveLength(0);
  });
  test("the host may leave mid-race: it goes on, and someone else can start the next", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(4, [a, b]); a.say({ t: "leave" }); const t = where(b); pass(2, [b]);
    expect(where(b)).toBeGreaterThan(t + 100); expect(b.room.host).toBe(b.room.you);
  });
  test("it ends for all when everyone is home, with the order, and the host can go again", () => {
    const [a, b] = pair(); a.say({ t: "set", rivals: false }); a.say({ t: "start" }); pass(4, [a, b]);
    const s = rooms.peek(a.room.code)!, [x, y] = s.riders; s.vehicles = []; s.riders = [x, y]; x.z = s.map.length - 100; y.z = s.map.length - 1; y.speed = 20; x.speed = 20;
    pass(15, [a, b]);
    for (const q of [a, b]) { expect(q.all("end")).toHaveLength(1); expect(q.all("end")[0].table.map((p) => [p.name, p.look])).toEqual([["Asha", "momo"], ["Sujen", "player"]]); expect(q.room.racing).toBe(false); }
    expect(a.all("end")[0].table[0].time).toBeGreaterThan(0);
    a.say({ t: "start" }); expect(b.all("begin")).toHaveLength(2);
  });
  test("someone who left or lost their connection does not keep the rest waiting", () => {
    const [a, b] = pair(); a.say({ t: "set", rivals: false }); a.say({ t: "start" }); pass(4, [a, b]); b.hang();
    const s = rooms.peek(a.room.code)!; s.vehicles = []; s.riders[0].z = s.map.length - 1; s.riders[0].speed = 20; pass(5, [a]);
    expect(a.all("end")).toHaveLength(1); expect(a.all("end")[0].table.map((p) => [p.name, p.time === null])).toEqual([["Sujen", false], ["Asha", true]]);
  });
  test("a connection that blinks as the other finishes does not cost them the race", () => {
    const [a, b] = pair(); a.say({ t: "set", rivals: false }); a.say({ t: "start" }); pass(4, [a, b]); const { code, token } = b.room;
    const s = rooms.peek(code)!; s.vehicles = []; s.riders[0].z = s.map.length - 1; s.riders[0].speed = 20; b.hang(); pass(2, [a]); expect(a.all("end")).toHaveLength(0);
    const again = browser(); again.join(code, "Asha", "momo", token); pass(5, [a, again]); expect(a.all("end")).toHaveLength(0);
  });
  test("a clogged connection is spared until it clears, and then told everything", () => {
    const [a, b] = pair(); a.say({ t: "start" }); pass(4, [a, b]); b.slow = true; const n = b.all("state").length; pass(2, [a, b]); expect(b.all("state")).toHaveLength(n); b.slow = false; pass(1, [a, b]); expect(where(b)).toBe(where(a));
  });
});

describe("housekeeping", () => {
  test("an empty room closes after a minute", () => { const a = browser(), code = (a.join(null), a.room.code); a.hang(); pass(50); expect(rooms.count().rooms).toBe(1); pass(15); expect(rooms.count().rooms).toBe(0); const b = browser(); b.join(code); expect(b.refused).toEqual({ t: "no", why: "gone" }); });
  test("one where nothing happens closes after fifteen, and says so", () => { const a = browser(); a.join(null); clock += 14 * 60_000; rooms.tick(); expect(a.closed).toBe(false); clock += 61_000; rooms.tick(); expect(a.last).toEqual({ t: "no", why: "gone" }); expect(rooms.count().rooms).toBe(0); });
  test("a flood of messages ends the connection", () => { const a = browser(); a.join(null); for (let i = 0; i < 400; i++) a.say({ t: "set", name: "x" }); expect(a.closed).toBe(true); });
  test("rubbish ends it too, without harm to anyone", () => { const [a, b] = pair(); for (let i = 0; i < 30; i++) b.line.message("{{{"); expect(b.closed).toBe(true); expect(a.closed).toBe(false); });
  test("trying code after code ends it", () => { const a = browser(); for (let i = 0; i < 12; i++) a.join("ABCDEF"); expect(a.closed).toBe(true); });
  test("before a new version no race starts, and those under way finish", () => { const [a, b] = pair(); a.say({ t: "start" }); pass(4, [a, b]); rooms.drain(); expect(rooms.count().racing).toBe(1); const c = browser("3"); c.join(null); expect(c.refused).toEqual({ t: "no", why: "busy" }); const t = where(a); pass(1, [a, b]); expect(where(a)).toBeGreaterThan(t); });
  test("one broken race does not stop the others", () => {
    const [a, b] = pair(), c = browser("3"); c.join(null); a.say({ t: "start" }); c.say({ t: "start" }); pass(4, [a, b, c]);
    (rooms.peek(a.room.code) as unknown as { riders: null }).riders = null; pass(1, [a, b, c]); const t = where(c); pass(1, [c]);
    expect(where(c)).toBeGreaterThan(t); expect(a.room.racing).toBe(false);
  });
});
