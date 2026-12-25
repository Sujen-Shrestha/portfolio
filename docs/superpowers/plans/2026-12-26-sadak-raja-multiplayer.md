# Sadak Raja: riding with friends — Implementation Plan

> **For agentic workers:** built natively, task by task, in the main session (Sujen: "yes start building"). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Up to 8 people race the six Levels roads together over the internet, while solo play stays exactly as it is and never needs the server.

**Architecture:** The race rules in `src/game/sim` learn to follow several people. A small Node server runs those same rules, one race per room, and sends each browser the state 20 times a second. The browser puts its own player first under the id `player`, so drawing, sound and dashboard work as in solo.

**Tech Stack:** TypeScript, Vite, React 18, Vitest, Playwright; on the server Node 22, `ws`, esbuild for bundling, Docker.

**Spec:** `docs/superpowers/specs/2026-12-25-sadak-raja-multiplayer-design.md`

## Measured on the home server, 2026-12-26

i5-4310U, 4 threads, 88 Mbit/s upload. Rules plus packing state for 8 people a room; sending over the network not included.

| Full rooms | People | One core | Steps that ran late |
|---|---|---|---|
| 10 | 80 | 60% | 0% |
| 20 | 160 | 67% | 0% |
| 40 | 320 | 89% | 0% |
| 60 | 480 | 101% | 99% |

Packs were 0.8 KB, so about 16 KB/s a person. The processor is the limit, not the internet. **Starting limit: 10 rooms**, raised after the real load test in Task 9. (The spec's 5 was a guess made before measuring.)

## Global Constraints

- Solo (`Endless`, `Levels`) makes no request to the game server. `same.test.ts` passes without `-u`.
- 8 people a room; names at most 12 characters; codes 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.
- Race stepped 60 times a second; state sent 20 times a second; at most 25 KB/s a person.
- Back on the road 8 seconds (480 ticks) after a wreck or arrest. Race ends 90 seconds (5400 ticks) after the first person finishes.
- Computer takes over after 2 seconds of silence. Empty rooms close after 1 minute, idle ones after 15.
- Online races change neither money nor records.
- All text in English and Nepali. No Latin letters or digits in Nepali text.
- The server trusts only controls, never positions. Nothing is stored.

## Review Focus

- A phone locks or takes a call mid-race: the bike rides on, and the player gets it back on return. (Task 6)
- Two people pick the same character at once: one gets it, the other is told and keeps theirs. (Task 4)
- The host leaves during a race or countdown: the race goes on and someone else can start the next. (Task 4)
- A link to a room that has closed: a plain message and a way to make a new room, never a blank screen. (Task 5)
- The server restarts mid-race: everyone gets a message and can return to solo at once. (Task 5)

---

## Stage 1: rules for several people (released alone)

### Task 1: A record for each person

**Files:** Create `src/game/sim/people.ts`; modify `types.ts`, `race.ts`, `police.ts`, `combat.ts`, `riding.ts`, `traffic.ts`, `prowlers.ts`, `rivals.ts`; test `people.test.ts`.

**Interfaces — produces:**
- `type Track = { heat; unseenTicks; lastOffence; pursuers; arresting; lastAlarm; brush; knocked; shoving; mercyUntil; leading }`. `RaceState = Track & { …; people: Record<RiderId, Track> | null; endsAt: number | null }`. In solo `people` is null and the race itself is the one record.
- `trackOf(state, r: Rider): Track`, `peopleIn(state): Rider[]`, `nearestPerson(state, z): Rider`, `chasedBy(state, officer: RiderId): Rider | undefined`
- `createRace({ …, people?: { look: string }[] })`: ids `person-<look>`; computer rivals take the looks left over; `rivals: 0` leaves them out.
- `step`: with `people` set, a person with no input is ridden by the computer.

- [ ] Write failing tests: two people carry separate heat; each is arrested alone; officers never chase two people at once; the most wanted is served first; a vehicle never reappears within 85 m of anyone; a slide is skipped if anyone is within 90 m; an animal and a hostile rival go for the nearest person; people can knock down, trample and kick each other over the edge; a person without input keeps riding.
- [ ] Run them and see them fail; implement; run them and `same.test.ts` without `-u`; run the whole suite.

### Task 2: Coming back, and the end of a race

**Files:** Modify `race.ts`; test `people.test.ts`.

- [ ] Failing tests: 480 ticks after a wreck, an arrest or a fall over the edge a person is riding again on the tarmac, bike and stamina 100, protected, heat 0; solo still ends at once; the race ends when all people have finished, or 5400 ticks after the first; computer rivals do not hold it open.
- [ ] Implement `comeBack(state, r)` and `ended(state)`; whole suite, browser suite, build. Commit and deploy.

## Stage 2: server and rooms

### Task 3: Messages

**Files:** Create `src/game/online/messages.ts`, `src/game/online/pack.ts`; tests beside them.

**Interfaces — produces:**
- `VERSION: string` (hash of `src/game/sim` and `src/game/online`, set at build)
- `ToServer`: `join {code|null, name, look, token|null, version}`, `set {road?, level?, rivals?, look?, name?}`, `start`, `input {n, keys}`, `leave`
- `ToBrowser`: `room {code, you, token, people, road, level, rivals, racing}`, `begin {seed, people, …}`, `state`, `end {table}`, `no {why: "gone"|"full"|"version"|"taken"|"busy"}`
- `readToServer(text): ToServer | null` (null for anything malformed or over 512 bytes)
- `pack(state, id, last): Packed` and `unpack(packed, state): void`, everything within 500 m ahead and 150 m behind

- [ ] Failing tests: round trip keeps places to 1 cm; a pack stays under 1.25 KB on every road; malformed, oversized and hostile messages give null. Implement. Commit.

### Task 4: Rooms

**Files:** Create `server/rooms.ts` (no networking), `server/main.ts` (`ws`), `server/tsconfig.json`; tests `server/rooms.test.ts`, `server/main.test.ts`.

**Interfaces — produces:** `createRooms({ now, random, maxRooms })` with `join`, `leave`, `message`, `tick`.

- [ ] Failing tests: make, join by code, full, gone, busy, same look at once, host passes to the longest present, joining mid-race waits, reconnect by token, silent for 2 s, limits per address, wrong origin refused, rooms close on time. Implement. Commit.

### Task 5: Room screens

**Files:** Create `src/game/online/client.ts`, `src/game/ui/Room.tsx`; modify `Choose.tsx`, `Game.tsx`, `text.ts`, `game.css`; test `tests/online.e2e.ts`.

- [ ] Failing browser tests: make a room, open its link in a second browser, both see both names; choose road; closed room; server down with Retry; **solo with the server blocked makes no request to it**; phones upright and sideways in both languages. Implement; online code loads only when chosen. Commit.

**Art, made by Sujen** (`src/game/assets/online-*.webp`, loaded only with the online code): `join` behind making or joining a room; `room` behind the room; `start` while the road loads; `wait` for whoever arrives mid-race; `signal` when the connection is lost or the server cannot be reached; `won` for first place; `lost` for the rest. Titles and buttons keep clear of the faces, on wide and upright screens.

## Stage 3: racing together

### Task 6: Riding

**Files:** Create `src/game/online/play.ts`; modify `Game.tsx`, `scene.ts` (names, `setMyLook`), `sprites.ts` (`lookOf("person-yeti") === "yeti"`).

**Interfaces — produces:** `createPlay(begin, send)` with `state: RaceState` (you first, id `player`), `step(input)`, `receive(packed)`.

- [ ] Failing tests with a pretend network of 150 ms, 30 ms jitter and 500 ms gaps: own bike answers in the same tick; after steady riding it is within 0.2 m of the server's word; others within 1 m of where the server has them; a crash shows once; reconnecting gives the bike back. Implement. Commit.

### Task 7: Two browsers, one race

- [ ] Browser test: two browsers finish the same race with the same order; one drops out and returns; pause does not stop the other; the race ends and both are back in the room. Commit.

## Stage 4: live

### Task 8: Results and wording

- [ ] Finishing order with names over the `won` or `lost` picture, no money or records touched (test compares the save before and after); patch notes raised to `NEWS = 2`. Commit.

### Task 9: Server and release

**Files:** Create `server/Dockerfile`, `server/setup.md` (commands for Sujen, and how to undo them); modify `package.json` (`deploy` sends both).

- [ ] Container: restarts by itself, no special rights, 512 MB, 2 processors, bound to `127.0.0.1:8090`. nginx `location /play` with upgrade headers.
- [ ] Load test on the real server with pretend players over real connections; set the room limit to half of what holds.
- [ ] Sujen plays with a friend on another network. Then deploy.
