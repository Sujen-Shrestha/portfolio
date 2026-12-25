import { BIKES } from "../src/game/data/bikes";
import type { Difficulty } from "../src/game/data/difficulty";
import { mapById } from "../src/game/data/maps";
import { CODE, CODE_LENGTH, inputOf, LOOKS, readToServer, SEATS, VERSION, type Join, type Placing, type Refusal, type Settings, type ToBrowser } from "../src/game/online/messages";
import { freshMemory, pack, type Memory, type Setup } from "../src/game/online/pack";
import { createRace, position, step } from "../src/game/sim/race";
import { TICKS, type Input, type RaceState, type SimEvent } from "../src/game/sim/types";

/** A connection to one browser. */
export type Line = { send(m: ToBrowser): void; /** Whether it is still busy with what it was sent. */ busy(): boolean; close(): void };
type Options = { now: () => number; random: () => number; maxRooms: number; /** Rooms one address may make in ten minutes. */ perAddress?: number; log?: (what: string, e: unknown) => void };

const SECOND = 1000, MINUTE = 60 * SECOND;
const READY = 8 * SECOND; // how long a race waits for the slowest to load the road
const SILENT = 2 * SECOND; // then the computer rides
const BLINK = 4 * SECOND; // a lost connection counts as still racing for this long
const HOST_AWAY = 5 * SECOND, AWAY = 30 * SECOND, EMPTY = MINUTE, IDLE_ROOM = 15 * MINUTE, LONGEST = 12 * MINUTE;
const EVERY = 3, CATCH_UP = 15; // steps between messages, and the most made up for after a stall
const PILE = 9, KEEP = 3; // controls waiting at which some are skipped, and how many stay
const TALK = 60, BURST = 150, STRIKES = 10; // messages a second and in one go; and mistakes forgiven
const PER_ADDRESS = 6, WINDOW = 10 * MINUTE; // rooms one address may make in a while

type Member = { id: number; token: string; name: string; look: string; line: Line | null; /** When the connection went. */ left: number };
type Racer = { look: string; member: Member | null; queue: { n: number; k: number }[]; held: number | null; used: number | null; heard: number; ready: boolean; told: Memory; news: SimEvent[]; /** Fewest controls left waiting lately. */ spare: number };
type Race = { setup: Setup; names: Record<string, string>; state: RaceState; racers: Racer[]; asked: number; /** When it got going, and how many steps have been taken or written off since. */ from: number | null; steps: number; sent: number };
type Room = { code: string; members: Member[]; host: number; road: string; level: Difficulty; rivals: boolean; race: Race | null; touched: number; emptied: number | null };

/** All rooms and the races in them. Knows nothing of networks or real time. */
export function createRooms({ now, random, maxRooms, perAddress = PER_ADDRESS, log = () => {} }: Options) {
  const rooms = new Map<string, Room>(), made = new Map<string, number[]>();
  let people = 0, draining = false;
  const letters = (n: number) => Array.from({ length: n }, () => CODE[Math.floor(random() * CODE.length)]).join("");
  const here = (r: Room) => r.members.filter((m) => m.line);

  function tell(r: Room) {
    const members = r.members.map((m) => ({ id: m.id, name: m.name, look: m.look, here: !!m.line }));
    for (const m of r.members) m.line?.send({ t: "room", code: r.code, you: m.id, token: m.token, host: r.host, members, road: r.road, level: r.level, rivals: r.rivals, racing: !!r.race });
  }
  /** The longest present takes over from a host who has gone. */
  const newHost = (r: Room) => { const next = r.members.find((m) => m.line) ?? r.members[0]; if (next) r.host = next.id; };
  function remove(r: Room, m: Member) {
    r.members = r.members.filter((o) => o !== m);
    for (const q of r.race?.racers ?? []) if (q.member === m) q.member = null;
    if (r.host === m.id) newHost(r);
    if (!r.members.length) rooms.delete(r.code); else tell(r);
  }
  function close(r: Room) {
    rooms.delete(r.code);
    for (const m of here(r)) { m.line!.send({ t: "no", why: "gone" }); m.line!.close(); }
  }

  function start(r: Room) {
    const setup: Setup = { seed: Math.floor(random() * 2 ** 31), road: r.road, level: r.level, rivals: r.rivals, people: here(r).map((m) => ({ look: m.look })) };
    const racers = here(r).map((m): Racer => ({ look: m.look, member: m, queue: [], held: null, used: null, heard: now(), ready: false, told: freshMemory(), news: [], spare: Infinity }));
    const state = createRace({ map: mapById(setup.road), seed: setup.seed, level: setup.level, playerBike: BIKES.commuter, people: setup.people, rivals: setup.rivals ? SEATS - 1 : 0 });
    r.race = { setup, names: Object.fromEntries(racers.map((q) => [q.look, q.member!.name])), state, racers, asked: now(), from: null, steps: 0, sent: -EVERY };
    tell(r);
    for (const q of racers) begin(r.race, q);
  }
  const begin = (race: Race, q: Racer) => q.member?.line?.send({ t: "begin", setup: race.setup, names: race.names, you: q.look });

  /** The controls for the next step: the oldest waiting, or those last held; none at all once they have gone quiet. */
  function controls(q: Racer): Input | null {
    if (!q.member || now() - q.heard > SILENT) { q.queue = []; return null; }
    const skip = () => { const lost = inputOf(q.queue.shift()!.k); if (lost.attack && q.queue.length && !inputOf(q.queue[0].k).attack) q.queue[0].k += (["punch", "kick", "weapon"].indexOf(lost.attack) + 1) * 4; }; // a blow is never lost
    if (q.queue.length > PILE) while (q.queue.length > KEEP) skip();
    const next = q.queue.shift();
    q.spare = Math.min(q.spare, q.queue.length);
    if (!next) return q.held === null ? null : { ...inputOf(q.held), attack: null };
    q.held = next.k; q.used = next.n;
    return inputOf(next.k);
  }

  function advance(r: Room, race: Race) {
    const t = now(), { state } = race, there = race.racers.filter((q) => q.member?.line);
    if (race.from === null) {
      for (const q of race.racers) if (q.ready && q.queue.length) { q.used = q.queue[q.queue.length - 1].n; q.queue = []; }
      if (there.some((q) => !q.ready) && t - race.asked < READY) { report(race, there); return; }
      race.from = t;
      for (const q of race.racers) q.heard = Math.max(q.heard, t);
      return;
    }
    const due = Math.floor(((t - race.from) * TICKS) / SECOND) - race.steps;
    race.steps += due; // whatever is not caught up with is let go
    for (let i = 0; i < Math.min(due, CATCH_UP) && state.phase !== "over"; i++) {
      const inputs: Record<string, Input> = {};
      for (const q of race.racers) { const input = controls(q); if (input) inputs[`person-${q.look}`] = input; }
      step(state, inputs);
      if (state.events.length) for (const q of race.racers) if (q.news.length < 200) q.news.push(...state.events);
      if (state.tick % TICKS === 0) for (const q of race.racers) { if (q.spare >= 2 && q.spare < Infinity && q.queue.length) q.queue.shift(); q.spare = Infinity; } // lose needless delay a little at a time
    }
    if (finished(race, t)) { report(race, there, true); const table = placings(race); for (const q of there) q.member!.line!.send({ t: "end", table }); r.race = null; r.touched = t; sweep(r, t); tell(r); }
    else if (state.tick - race.sent >= EVERY) report(race, there);
  }
  function report(race: Race, there: Racer[], always = false) {
    race.sent = race.state.tick;
    for (const q of there) {
      if (!always && q.member!.line!.busy()) continue;
      q.member!.line!.send({ t: "state", s: pack(race.state, `person-${q.look}`, q.told, q.news), n: q.used });
      q.news = [];
    }
  }
  /** Over when the rules say so, or when nobody still here has any way to go. */
  function finished(race: Race, t: number) {
    const { state, racers } = race, home = (q: Racer) => state.riders.find((o) => o.id === `person-${q.look}`)!.mode === "finished", there = racers.filter((q) => q.member && (q.member.line || t - q.member.left < BLINK));
    if (state.phase === "over" || t - race.asked > LONGEST) return true;
    return there.length ? there.every(home) : racers.every((q) => !q.member || t - q.member.left > AWAY);
  }
  const placings = ({ state, names }: Race): Placing[] =>
    state.riders.filter((o) => o.kind !== "police").sort((a, b) => position(state, a.id) - position(state, b.id)).map((o) => {
      const look = o.kind === "player" ? o.id.slice("person-".length) : LOOKS[Number(o.id.split("-")[1]) + 1];
      return { look, name: o.kind === "player" ? names[look] : null, time: o.finishTick };
    });

  /** Lets go of those who have been away too long. A place in a race is held to its end. */
  function sweep(r: Room, t: number) {
    const host = r.members.find((m) => m.id === r.host);
    if (host && !host.line && t - host.left > HOST_AWAY && here(r).length) { newHost(r); tell(r); }
    if (here(r).length) for (const m of r.members) if (!m.line && t - m.left > AWAY && !r.race?.racers.some((q) => q.member === m)) remove(r, m);
    if (here(r).length) r.emptied = null; else r.emptied ??= t;
  }

  function join(m: Join, line: Line, address: string): { room: Room; member: Member } | Refusal {
    if (m.version !== VERSION) return "version";
    let r = m.code ? rooms.get(m.code) : undefined;
    if (m.code && !r) return "gone";
    if (r && m.token) {
      const back = r.members.find((o) => o.token === m.token);
      if (back) {
        const old = back.line; back.line = line; old?.close();
        tell(r);
        const q = r.race?.racers.find((o) => o.member === back);
        if (q) { Object.assign(q, { told: freshMemory(), news: [], queue: [], used: null, held: null }); begin(r.race!, q); }
        return { room: r, member: back };
      }
    }
    if (r && r.members.length >= SEATS) return "full";
    if (!r) {
      const lately = (made.get(address) ?? []).filter((at) => now() - at < WINDOW);
      if (draining || rooms.size >= maxRooms || lately.length >= perAddress) return "busy";
      made.set(address, [...lately, now()]);
      let code = letters(CODE_LENGTH); while (rooms.has(code)) code = letters(CODE_LENGTH);
      r = { code, members: [], host: -1, road: "pokhara", level: "normal", rivals: true, race: null, touched: now(), emptied: null };
      rooms.set(code, r);
    }
    const free = (look: string) => !r!.members.some((o) => o.look === look);
    const member: Member = { id: ++people, token: letters(26), name: m.name, look: free(m.look) ? m.look : LOOKS.find(free)!, line, left: 0 };
    r.members.push(member);
    if (r.members.length === 1) r.host = member.id;
    r.touched = now();
    tell(r);
    return { room: r, member };
  }

  function change(r: Room, m: Member, s: Settings) {
    if (s.look && s.look !== m.look) { if (r.members.some((o) => o !== m && o.look === s.look)) m.line?.send({ t: "no", why: "taken" }); else m.look = s.look; }
    if (s.name) m.name = s.name;
    if (r.host === m.id) { r.road = s.road ?? r.road; r.level = s.level ?? r.level; r.rivals = s.rivals ?? r.rivals; }
    tell(r);
  }

  return {
    /** A browser has connected; what it says goes to `message`. */
    connect(address: string, line: Line) {
      let seat: { room: Room; member: Member } | null = null, strikes = 0, allowance = BURST, last = now();
      const strike = () => { if (++strikes >= STRIKES) line.close(); };
      const mine = () => seat !== null && seat.member.line === line && rooms.get(seat.room.code) === seat.room;
      return {
        message(text: string) {
          const t = now(); allowance = Math.min(BURST, allowance + ((t - last) * TALK) / SECOND) - 1; last = t;
          if (strikes >= STRIKES) return;
          if (allowance < 0) { strikes = STRIKES; line.close(); return; }
          const m = readToServer(text);
          if (!m) { strike(); return; }
          if (m.t === "join") {
            if (mine()) return;
            const got = join(m, line, address);
            if (typeof got === "string") { line.send({ t: "no", why: got }); strike(); } else seat = got;
            return;
          }
          if (!mine()) return;
          const { room, member } = seat!; room.touched = t;
          if (m.t === "leave") { member.line = null; remove(room, member); seat = null; }
          else if (m.t === "set") change(room, member, m);
          else if (m.t === "start") { if (room.host !== member.id || room.race) return; if (draining) line.send({ t: "no", why: "busy" }); else start(room); }
          else {
            const q = room.race?.racers.find((o) => o.member === member);
            if (!q) return;
            q.heard = t; q.ready = true;
            m.keys.forEach((k, i) => q.queue.push({ n: m.n + i, k }));
            if (q.queue.length > 120) q.queue.splice(0, q.queue.length - 120);
          }
        },
        closed() {
          if (!mine()) return;
          Object.assign(seat!.member, { line: null, left: now() });
          sweep(seat!.room, now()); tell(seat!.room);
        },
      };
    },
    /** Call often: moves every race on by the time that has passed. */
    tick() {
      const t = now();
      for (const r of [...rooms.values()]) {
        if (r.race) { try { advance(r, r.race); } catch (e) { log(`race in ${r.code}`, e); r.race = null; tell(r); } }
        sweep(r, t);
        if ((r.emptied !== null && t - r.emptied > EMPTY) || (!r.race && t - r.touched > IDLE_ROOM)) close(r);
      }
      for (const [address, at] of made) if (t - at[at.length - 1] > WINDOW) made.delete(address);
    },
    /** From now on no new rooms or races; those under way may finish. */
    drain() { draining = true; },
    count: () => ({ rooms: rooms.size, people: [...rooms.values()].reduce((n, r) => n + here(r).length, 0), racing: [...rooms.values()].filter((r) => r.race).length }),
    /** The race in a room, for tests. */
    peek: (code: string) => rooms.get(code)?.race?.state,
  };
}
export type Rooms = ReturnType<typeof createRooms>;
