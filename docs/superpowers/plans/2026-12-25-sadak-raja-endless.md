# Sadak Raja Endless Travel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an endless ride through Nepal on randomly generated roads, chosen from a new Endless / Levels screen.

**Architecture:** A trip is a chain of ordinary races ("legs"), each on a freshly generated `MapDef`. `sim/trip.ts` decides place, rules and carry-over; `data/wild.ts` builds the road; `Game.tsx` swaps legs behind a one-second dip. Rules move from a lookup by level onto the race state, so a leg can have rules of its own.

**Tech Stack:** TypeScript, React 18, canvas, Vitest, Playwright. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-25-sadak-raja-endless-design.md`

## Global Constraints

- Order: mustang, pokhara, prithvi, chitwan, kathmandu, sindhuli, then round again.
- Legs are 5000 to 7000 m, a multiple of 5.
- Deadly left edge only at pokhara (lake), prithvi (river), sindhuli (cliff); bridges drop everywhere.
- The six existing races must give identical results. No change to `data/{pokhara,mustang,...}.ts` geometry.
- Same place, leg and seed give the same road. No `Math.random` in `sim/` or `data/`; use `next` from `sim/rng.ts`.
- All text in English and Nepali, in `text.ts`. Old saves must keep loading.
- Rs 500 per new place reached; an arrest costs `FINE`.
- Nothing is committed, pushed or deployed until Sujen asks. Each task ends with its tests passing instead of a commit.

## Review Focus

- Arriving at a gate while crashed, airborne or sliding: the trip continues upright and riding, never stuck. (Task 3)
- The next place fails to download mid-ride: the dip waits with Retry, and distance is kept. (Task 6)
- Pausing, hiding the tab or closing the window during the dip: no hidden race runs, and Resume works. (Task 6)
- A very long trip (leg 40): rules stay at their caps, numbers stay finite, distance text fits. (Tasks 1, 5)
- Dying within a metre of the gate, or on the tick of crossing: exactly one outcome, saved once. (Task 3)

---

### Task 1: Rules on the race state, and the difficulty curve

**Files:** Modify `src/game/data/difficulty.ts`, `sim/types.ts`, `sim/{race,traffic,riding,rivals,police,prowlers}.ts`. Create `src/game/data/legs.ts`, `src/game/data/legs.test.ts`, `src/game/sim/same.test.ts`.

**Interfaces — Produces:**
- `export type Rules` gains `bustTicks: number` (45 for all three levels) and `fewBeasts: boolean` (true only for easy; replaces `state.level === "easy"` in prowlers).
- `RaceState.rules: Rules`. `createRace` takes `rules?: Rules`, default `RULES[level]`. Every `RULES[state.level]` in `sim/` becomes `state.rules`; `BUST_TICKS` becomes `state.rules.bustTicks`.
- `legs.ts`: `ROUTE: string[]`; `placeOf(leg: number): string`; `lapOf(leg: number): number` (1-based); `legRules(leg: number): Rules`; `legRivals(leg: number): number`. Legs count from 1.

- [ ] **Step 1:** Before touching any code, write `same.test.ts`: for each of `MAPS` × `LEVELS`, run the scripted rider from `testkit.ts` for 3600 ticks at seed 11 and snapshot `[tick, rng, heat, ...riders.map(r => [r.mode, r.z.toFixed(6), r.x.toFixed(6), r.frame])]`. Run it to record the snapshot from today's code.
- [ ] **Step 2:** Write `legs.test.ts`:
  - `[1,2,3,4,5,6,7].map(placeOf)` equals `["mustang","pokhara","prithvi","chitwan","kathmandu","sindhuli","mustang"]`.
  - `spread` for legs 1-6 is `[1.9, 1.5, 1.2, 1, 0.8, 0.7]`; leg 7 is 0.65; leg 12 is 0.45; legs 13 and 40 are 0.4.
  - `pursuers` for legs 1-7 is `[1,1,2,2,3,3,4]`; leg 13 is 5; `officers >= pursuers` always.
  - `legRivals` for legs 1-7 is `[3,4,5,6,7,7,7]`.
  - `roadblocks` is false for legs 1-2, true from 3. `bustTicks` is 45 for legs 1-5, 39 at 6, 36 at 7, 27 at 12, 24 from 13.
  - Over legs 1-60: `spread`, `mercy`, `knockAt`, `bustTicks` never rise; `aggression`, `pace`, `pursuers` never fall; `pace <= 1.5`, `mercy >= 90`, `knockAt >= 8`, `aggression <= 2.5`.
  - Leg 4 matches Normal and leg 5 matches Hard on `aggression, pace, knocks, knockAt, mercy, hunts, mauled`; leg 1 matches Easy.
- [ ] **Step 3:** Implement. Legs 2-3 interpolate Easy to Normal; legs 6-13 interpolate Hard to the caps above.
- [ ] **Step 4:** `npx vitest run src/game/data/legs.test.ts src/game/sim` passes with the Step 1 snapshot unchanged; `npx tsc --noEmit` is clean.

### Task 2: The road generator

**Files:** Create `src/game/data/wild.ts` (generator), `src/game/data/recipes.ts` (one recipe per place), `src/game/data/wild.test.ts`. Modify `data/course.ts` only to export what is missing (`Dress` type).

**Interfaces — Consumes:** `road, vary, forkRoad, bridge, rail, lay, pit, halfBad, shapeLand, dress, placeSites, standClear` from `course.ts`. **Produces:** `wildMap(place: string, leg: number, seed: number): MapDef`.

- `id` is the place's own id (scenery and paintings key on it); `course` is `"wild"`; `theme, half, edge, drop, hills, wind, animals, rain, traffic, areas, routes, pace` come from the hand-made map.
- A recipe holds: bend limit, climb limit, prop lists and `every` (as in that map's own `dress` call), landmark `Marks` with names, and which features may appear: `bridge, fork, slide, gravel, snow, narrow, tilt, half-mended`.
- Method: cut the leg into 250-400 m cells. The first 150 m and last 300 m are plain. Shuffle landmarks and features, give each its own cell(s) (a fork takes three and a plain cell either side), and fill the rest with bends. Bends alternate direction, so the road never circles. Climb is steered back toward level so the total stays within ±90 m.
- Intensity `k = min(1, (leg - 1) / 12)` scales bend sharpness from 55% to 100% of the recipe limit, features from 3 to 8, and pothole spacing from 220 m to 90 m.
- The gate stands at `length`, as in every race.

- [ ] **Step 1:** Write `wild.test.ts`, over all six places, legs 1, 6 and 13, seeds 1-25:
  - same arguments give deeply equal maps; seeds 1 and 2 give different curves.
  - `length` is 5000-7000 and a multiple of 5; `segments.length * 5 >= length + 1700`; every `curve`, `y`, `half` is finite; `|curve|` is within the recipe limit.
  - `edge` is as in Global Constraints; edge places have `lake` set on every segment before the finish.
  - nothing but poles, gates and fork-island props stands within the tarmac; no prop stands on a deck.
  - forks, slides and bridges are at least 200 m apart; none within 150 m of the start or 300 m of the end.
  - at least three landmarks appear, and their order differs between some seeds.
  - generating takes under 60 ms.
- [ ] **Step 2:** Run it: fails, `wildMap` not defined.
- [ ] **Step 3:** Implement generator and recipes.
- [ ] **Step 4:** Add a riding test: the scripted rider at Easy rules reaches the end of at least 20 of 24 roads (4 seeds × 6 places), and no failure is at the same spot regardless of steering. Run: passes.
- [ ] **Step 5:** Render stills of two seeds per place and look at them: landmarks upright, no props on the road, no holes in the land. Fix what is wrong.

### Task 3: The trip

**Files:** Create `src/game/sim/trip.ts`, `src/game/sim/trip.test.ts`.

**Interfaces — Consumes:** Tasks 1 and 2, `createRace`. **Produces:**
- `type Trip = { seed: number; leg: number; before: number; reached: number; race: RaceState }` (`before`: metres in finished legs; `reached`: places reached after the first).
- `startTrip(seed: number, bike: Bike): Trip`
- `nextLeg(t: Trip, map?: MapDef): Trip`, using a map built in advance if given; `aheadMap(t: Trip): MapDef` builds it.
- `tripMetres(t: Trip): number`; `crossed(t: Trip): boolean` (the player's mode is `finished`).

- [ ] **Step 1:** Write tests:
  - `nextLeg` keeps `speed, x (clamped inside the new road), stamina, weapon, heat`, and sets `frame` to `min(100, old + 20)`; `leg`, `before` and `reached` advance.
  - the new race starts in phase `racing` with `safeTicks` and `mercyUntil` 120 ticks ahead, and no vehicle, animal or rival within 150 m.
  - officers chasing at the gate are in `pursuers`, 30-60 m behind, at the player's speed; heat 0 brings none.
  - crossing while airborne, sliding or mid-blow arrives upright: `mode riding, y 0, vx 0, slip 0, attack null, fallen null`.
  - for each of wrecked, off a cliff, in the lake, busted: `race.phase` is `over` and `crossed` is false, including when it happens on the last metre.
  - `tripMetres` never decreases across a gate; the same seed and inputs give the same trip over two legs.
- [ ] **Step 2:** Run: fails. **Step 3:** Implement. **Step 4:** Run: passes.
- [ ] **Step 5:** Balance check with the scripted rider over 30 seeds: print the distance reached. Median must fall between legs 3 and 8, and no seed may pass leg 16. Tune the numbers in `legs.ts` that Task 1 does not pin, or report if pinned ones must change.

### Task 4: Saving trips

**Files:** Modify `src/game/save.ts`, `src/game/save.test.ts`.

**Interfaces — Produces:** `type TripRun = { m: number; places: number }`; `Save.trips: TripRun[]` (longest first, three kept); `settleTrip(save: Save, t: Trip): Save`; `LEG_PRIZE = 500`.

- [ ] **Step 1:** Tests: a save without `trips` loads as `[]`; junk entries are dropped; three longest are kept in order; reaching 3 new places pays 1500; an arrest also costs `FINE`, never below 0; race records are untouched.
- [ ] **Step 2:** Run: fails. **Step 3:** Implement. **Step 4:** Run: passes.

### Task 5: Screens

**Files:** Create `src/game/ui/Choose.tsx`. Modify `ui/{Menu,Maps,Hud,Dash,readHud,Results,Records}.tsx`/`.ts`, `text.ts`, `game.css`, and their tests.

**Interfaces — Produces:** `Choose({ save, onEndless, onLevels, onBack })`; `readHud(s, language, trip?: Trip)` adds `trip: { total: string; place: Words; left: string } | null`; `readTrip(t, before: Save, after: Save): Result` with `outcome` as for races plus `distance, places, best: boolean`.

Copy: Endless / अनन्त यात्रा; "Ride through Nepal until something stops you." / "केहीले नरोकुन्जेल नेपाल यात्रा।"; Levels / तहहरू; "Six roads, one finish line each." / "छवटा बाटो, हरेकको एउटै अन्त्य।"; Longest trip / सबैभन्दा लामो यात्रा; Next place / अर्को ठाउँ; Places reached / पुगेका ठाउँ; Welcome to {place} / {place}मा स्वागत छ; Ride again / फेरि यात्रा.

- [ ] **Step 1:** Unit tests: `readHud` shows total and distance left, and hides race position on a trip; without a trip its output is unchanged; `readTrip` marks a new best; 412.6 km at leg 40 is formatted in both languages.
- [ ] **Step 2:** Implement. Play opens Choose with Endless first; Levels opens today's map screen. Escape and Back: map screen to Choose to menu. Records shows the three longest trips above the race tables.
- [ ] **Step 3:** Screenshots of Choose, dashboard, result and Records at 1280×800, 844×390, 390×664, in both languages. Nothing overlaps or is cut off.

### Task 6: Riding a trip in the game

**Files:** Modify `src/game/load.ts`, `render/scene.ts`, `ui/Game.tsx`, `ui/Loading.tsx`, `game.css`. Create `tests/endless.e2e.ts`.

**Interfaces — Produces:** `load.ts` splits `loadPlace(id)` into `fetchPlace(id): Promise<void>` (download and decode only) and `usePlace(id): void` (make it the one drawn); `loadPlace` still does both. `scene.enter(state)` swaps race without the reset flash.

- `scene.ts` keeps its view of the hills by map object, not `map.id`: two Mustangs have different roads.
- `Game.tsx` holds `trip: Trip | null`. During a leg, once 40% through, it calls `fetchPlace` for the next place and builds `aheadMap` in idle time. On `crossed`: screen `"gate"`, dim, `usePlace`, `nextLeg`, draw two frames unseen, lift. The farewell camera and results wait are skipped at gates.
- `"gate"` counts as riding for the keyboard, so a held throttle carries through. Pausing during it lands on Paused in the new place.

- [ ] **Step 1:** Write `endless.e2e.ts`: Play shows both choices and Levels still reaches the map screen; Endless starts in Mustang; moved to 20 m before the gate, the ride arrives in Pokhara at over 80% of its speed with distance still rising; blocking Pokhara's files shows Retry, and Retry continues with the same distance; hiding the tab during the dip ends on Paused, and Resume rides; ending in the lake shows distance and saves it once; Ride Again starts at Mustang; works by touch at 390×664.
- [ ] **Step 2:** Run: fails. **Step 3:** Implement. **Step 4:** Run: passes.
- [ ] **Step 5:** Measure the longest frame through ten gates. Hidden by the dip it may reach 250 ms; within the two seconds after, none over 50 ms on this machine.

### Task 7: Everything together

- [ ] **Step 1:** Run unit tests in shards and the browser suite in shards side by side; rerun any failure alone and report it either way.
- [ ] **Step 2:** `npm run build`; check the size added to the first download stays under 15 kB gzipped.
- [ ] **Step 3:** One fresh review of the whole change against the spec; fix what it finds.
- [ ] **Step 4:** Report, and ask before deploying to the live site.
