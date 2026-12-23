# Sadak Raja: Pokhara Race Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One complete, polished race on Pokhara level 1, playable in a desktop window: riding, seven rivals, combat, police, sound, and the caricature loading screen.

**Architecture:** A deterministic simulation in `src/game/sim/` advances 60 times a second from per-rider inputs and a seed. A canvas renderer reads its state and events. React supplies only the window, menus and overlays.

**Tech Stack:** TypeScript, HTML canvas, Web Audio, React 18, Vite 5. Development only: Vitest, Playwright, Three.js (sprite rendering), `@fontsource/yatra-one` (Devanagari lettering).

**Spec:** `docs/superpowers/specs/2026-12-23-nepal-bike-game-design.md`

**Scope:** Steps 1 and 2 of the spec's build order. The other five maps, the garage and upgrades, daily challenge, ghosts, achievements and phone controls get their own plans after Sujen approves the feel.

## Global Constraints

- No new runtime dependency and no game engine. The four tools above are `devDependencies`.
- `src/game/sim/` never imports from `render`, `audio`, `input` or `ui`, and never uses the DOM, `Date` or `Math.random`.
- The game is a lazy chunk under 3 MB including art. The desktop's first-load JavaScript grows by less than 5 KB.
- Never use the name "Road Rash" or its art, music, characters or code.
- Cartoon violence: no blood, no blades. Pedestrians always jump clear; cows are never harmed.
- Fictional bikes, riders and police; no real insignia, brands or people.
- English interface with Nepali titles, signs and shouts.
- Units: metres, seconds, m/s. `x = 0` is the road centre, positive is right. Road half-width is 5.
- Commit only the files a task names. Leave `.serena/` untracked.

## Review Focus

1. **A key is held when the window loses focus:** the bike must not keep accelerating on return. (Task 7)
2. **The tab sleeps for minutes:** the race resumes where it was, with no jump. (Task 6)
3. **The window closes mid-race:** sound and animation stop at once, and reopening works. (Task 7)
4. **The window shrinks to its 320 x 220 minimum:** the race stays visible and Resume stays reachable. (Task 7)
5. **The save is blocked, damaged or from a newer version:** the game still starts. (Task 9)

---

### Task 1: Track and riding

**Files:**
- Create: `src/game/sim/{types,rng,track,riding,race}.ts`, `src/game/data/{bikes,pokhara}.ts`
- Test: `src/game/sim/riding.test.ts`
- Modify: `package.json` (Vitest; `"test": "vitest run"`)

**Interfaces (used by every later task):**

```ts
type RiderId = string; // "player", "rival-0".."rival-6", "police-0"...
type Input = { throttle: boolean; brake: boolean; steer: number /* -1..1 */; attack: AttackKind | null };
type AttackKind = "punch" | "kick" | "weapon";
type Weapon = "lathi" | "chain" | "umbrella";
type Bike = { id: string; name: string; topSpeed: number; accel: number; grip: number; toughness: number };
type Rider = {
  id: RiderId; kind: "player" | "rival" | "police"; bike: Bike;
  z: number; x: number; y: number; speed: number; vx: number; vy: number;
  mode: "riding" | "crashed" | "finished" | "busted" | "wrecked"; modeTicks: number;
  stamina: number; frame: number; weapon: Weapon | null;
  attack: { kind: AttackKind; side: -1 | 1; tick: number; landed: boolean } | null;
  lastHitTick: number; grudges: Record<RiderId, number>; finishTick: number | null;
};
type Vehicle = { id: number; kind: "microbus" | "truck" | "tempo" | "taxi" | "tractor" | "cow" | "pedestrian"; z: number; x: number; speed: number; w: number; l: number };
type SimEvent = { type: "hit" | "steal" | "crash" | "jump" | "heat" | "busted" | "roadblock" | "finish"; rider: RiderId; other?: RiderId; kind?: AttackKind };
type Segment = { curve: number; y: number; surface: "tar" | "gravel"; props: { kind: string; x: number }[] }; // 5 m long
type MapDef = { id: string; name: string; nepali: string; segments: Segment[]; length: number };
type RaceState = {
  tick: number; rng: number; map: MapDef; riders: Rider[]; vehicles: Vehicle[];
  heat: number; unseenTicks: number; roadblock: { z: number; gapX: number } | null;
  phase: "countdown" | "racing" | "over"; events: SimEvent[]; // events are cleared each step
};
createRace(opts: { map: MapDef; seed: number; playerBike: Bike; rivals?: number }): RaceState
step(state: RaceState, inputs: Record<RiderId, Input>): void // mutates, one tick
next(state: { rng: number }): number // 0..1, mulberry32
sample(map: MapDef, z: number): { curve: number; y: number; slope: number; surface: string }
```

Pinned values: 60 ticks per second; countdown 180 ticks; Pokhara length 5200; commuter bike `topSpeed 38, accel 9, grip 1, toughness 1`; a crash lasts 150 ticks and costs `20 / toughness` frame; frame starts at 100; off-road speed cap is 40% of top speed.

- [ ] **Step 1:** Write tests: full throttle on a straight reaches 90% of 38 m/s within 9 s and never exceeds 38; full speed through the sharpest Pokhara bend without steering leaves the road, and braking plus steering does not; a crest at top speed emits `jump`; off-road speed settles at or below 15.2; hitting a roadside prop emits `crash` and the rider is `riding` again within 180 ticks; five crashes give `wrecked`; same seed and inputs for 3600 ticks give deep-equal states.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, modules missing.
- [ ] **Step 3:** Implement. Outward push is `curve * speed² * k / grip`; choose `k` so the tests hold. Slipstream adds 8% top speed within 12 m behind and 1.2 m beside another rider or vehicle.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "Add deterministic riding simulation".

### Task 2: Combat

**Files:** Create `src/game/sim/combat.ts`; modify `race.ts`; test `src/game/sim/combat.test.ts`

**Interfaces:** Produces `stepCombat(state, inputs): void`, called by `step`, and `ATTACKS`:

| Attack | Wind-up / active / recovery ticks | Stamina damage | Shove m/s |
|---|---|---|---|
| punch | 6 / 4 / 12 | 12 | 1 |
| kick | 14 / 5 / 20 | 18 | 4.5 |
| lathi | 12 / 5 / 18 | 26 | 2 |
| chain | 12 / 5 / 18 | 22 | 3 |
| umbrella | 10 / 5 / 14 | 16 | 1.5 |

Reach is 2.2 m sideways and 2.5 m along the road. Stamina is 100 and recovers 6 per second after 4 s without being hit. Zero stamina causes a crash and restores 60.

- [ ] **Step 1:** Write tests: a punch lands on tick 6, not earlier, and only once; the side is the steered side, otherwise the nearest rider's; a kick shoves a rider into a truck and that rider crashes; a punch landing in a weapon wind-up transfers the weapon and emits `steal`; `weapon` input when unarmed does nothing; crashed riders cannot hit or be hit; stamina follows the values above; a hit adds 1 to the victim's grudge against the attacker.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `combat.ts`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "Add combat".

### Task 3: Traffic and rivals

**Files:** Create `src/game/sim/{traffic,rivals}.ts`, `src/game/data/rivals.ts`; modify `race.ts`; test `src/game/sim/rivals.test.ts`

**Interfaces:** Produces `stepTraffic(state): void`; `rivalInput(state, rider): Input`; `RIVALS: { name: string; nepali: string; look: string; aggression: number; skill: number; weapon: Weapon | null }[]` (7 entries). `step` fills in missing inputs for rivals. Nepal drives on the left: same-direction traffic uses negative `x`.

- [ ] **Step 1:** Write tests: over 20 seeds with an idle player, at least 5 of 7 rivals finish; rivals brake or steer around a stopped truck in at least 90% of 50 trials; a rival with a grudge attacks that rider more often than one without; pedestrians are never overlapped; hitting a cow crashes the rider and leaves the cow's state unchanged; nothing spawns within 80 m of the player.
- [ ] **Step 2:** Add a scripted player to the test (steers to the centre, brakes for bends, punches riders in reach). Assert races last 120 to 180 s and it finishes in the top 3 in 30% to 80% of 30 seeds.
- [ ] **Step 3:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 4:** Implement, tuning rival skill until both ranges hold. Rivals far ahead ease off by up to 6% and those far behind gain up to 6%.
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Commit "Add rivals and traffic".

### Task 4: Police

**Files:** Create `src/game/sim/police.ts`; modify `race.ts`; test `src/game/sim/police.test.ts`

**Interfaces:** Produces `stepPolice(state): void`, `policeInput(state, rider): Input`, `heatLevel(heat: number): 0 | 1 | 2 | 3` with thresholds 25, 55 and 85 on a 0 to 100 scale.

Heat gains: a hit landed within 120 m of police +12; hitting a vehicle +8; above 25 m/s within 60 m of police +6 per second; knocking down an officer +30. After 6 s with no officer within 120 m, heat falls 5 per second. Patrol bikes wait at 1200 m and 3200 m.

- [ ] **Step 1:** Write tests: each gain and the decay; level 1 gives one pursuer, level 2 gives two that use the baton (lathi values), level 3 places one roadblock at least 250 m ahead with a gap at least 2.5 m wide; an officer within 4 m for 45 ticks while the player is crashed or below 3 m/s gives `busted`; no bust while riding at 10 m/s; a player can be busted neither during the countdown nor after finishing; a rival caught the same way is also busted; the scripted player reaches the finish in at least 60% of 30 seeds.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL.
- [ ] **Step 3:** Implement `police.ts`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit "Add police pursuit".

### Task 5: Sprites

**Files:** Create `tools/sprites/{index.html,models.ts,build.mjs}`, `src/game/assets/atlas.webp`, `src/game/assets/atlas.json`, `src/game/render/sprites.ts`; test `src/game/render/sprites.test.ts`; modify `package.json` (`"sprites": "node tools/sprites/build.mjs"`)

**Interfaces:** Produces `drawSprite(ctx, name: string, x: number, y: number, scale: number, flip?: boolean): void`, anchored bottom-centre, and `riderFrame(r: Rider): string`.

`build.mjs` opens the Vite page in Playwright, renders the Three.js models from behind with painted shading and dark outlines, and packs the atlas. Riders have heads about 1.6 times natural size.

- [ ] **Step 1:** Write a test that `atlas.json` holds every frame the game can ask for: each of 9 looks (player, 7 rivals, police) with 5 leans, punch, kick and weapon wind-up and hit, stagger, 4 tumble frames and running; every `Vehicle` kind; every prop kind used by Pokhara.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL, no atlas.
- [ ] **Step 3:** Build the models and run `npm run sprites`. Pokhara props: chiya pasal, prayer flags, chautari tree, boats, bamboo, Nepali road signs, stone wall.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Open the atlas and check that all nine riders are distinguishable at 64 px tall and that the atlas is under 1.5 MB.
- [ ] **Step 5:** Commit "Add sprite pipeline and Pokhara art".

### Task 6: Renderer and loop

**Files:** Create `src/game/render/{project,road,backdrop,effects,scene}.ts`, `src/game/loop.ts`; test `src/game/loop.test.ts`, `src/game/render/project.test.ts`

**Interfaces:**
- `project(camera: Camera, x: number, y: number, z: number, w: number, h: number): { sx: number; sy: number; scale: number } | null`
- `createScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean }): { draw(state: RaceState, alpha: number): void; resize(w: number, h: number, dpr: number): void; dispose(): void }`
- `createLoop(opts: { step(): void; draw(alpha: number): void; onSlow(): void }): { start(): void; stop(): void; frame(nowMs: number): void }`

- [ ] **Step 1:** Write tests: `frame` runs one step per 1/60 s; a 5-minute gap runs at most 5 steps; `onSlow` fires after 60 consecutive frames over 22 ms; points behind the camera project to `null`; nearer objects have a larger scale.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL. Implement, then rerun. Expected: PASS.
- [ ] **Step 3:** Draw 180 segments ahead, hidden behind crests correctly, with alternating road bands. The backdrop has four layers: sky, Machhapuchhre range, green hills, Phewa lake. The camera widens with speed and tilts slightly in bends.
- [ ] **Step 4:** Add effects from `events`: hit-stop of 3 ticks for punches and 5 for kicks and weapons (drawing holds while the simulation continues), shake, flash, dust, speed lines and Nepali shouts. Reduced motion removes shake, flash and hit-stop. `onSlow` lowers resolution by 25%, to no less than half.
- [ ] **Step 5:** Commit "Add 2.5D renderer".

### Task 7: Desktop app and controls

**Files:**
- Create: `src/game/ui/{Game,Hud,Overlays}.tsx`, `src/game/ui/game.css`, `src/game/input/keyboard.ts`, `tests/game.e2e.ts`, `playwright.config.ts`
- Modify: `src/desktop/apps.tsx` (`AppId`, `AppCtx`, `APPS`, `RIGHT_ICONS`), `src/desktop/Desktop.tsx:247`, `src/desktop/AppIcon.tsx`, `package.json` (`"test:e2e"`)

**Interfaces:**
- `AppCtx` gains `active: boolean`, set to `focused === w.id && !w.min`.
- App entry: `sadak`, title "Sadak Raja", size `[1024, 720]`, `bleed: true`, placed after `"vscode"`.
- `Game({ active }: { active: boolean })`, loaded with `React.lazy` inside an error boundary with a Retry button that calls `captureError`.
- `createKeyboard(el: HTMLElement): { read(): Input; clear(): void; dispose(): void }`

Controls: arrows or WASD, J punch, K kick, L weapon, Esc pause. The game stops propagation of every key it uses plus `/`, B and A, so the desktop never sees them. Ctrl/Cmd+K passes through and pauses.

- [ ] **Step 1:** Write browser tests: the desktop icon and desktop search both open the game, and it takes key presses without an extra click; Esc pauses and the window stays open; `/` does not open search; the Konami code in a race causes no frog rain; Ctrl+K opens search and pauses; minimising pauses; holding Up, clicking another window and returning leaves throttle off; closing mid-race leaves no running audio context or animation frame, and reopening works; at 320 x 220 the canvas fills the window and Resume is visible; a blocked game chunk shows Retry while the desktop still works.
- [ ] **Step 2:** Run `npm run test:e2e`. Expected: FAIL.
- [ ] **Step 3:** Implement. The HUD shows position, speed, distance left, stamina, frame, weapon, heat and the nearest rival's name and stamina. Add a full-screen button.
- [ ] **Step 4:** Run `npm run test:e2e` and `npm run build`. Expected: PASS, with the game in its own chunk and within the size limits.
- [ ] **Step 5:** Commit "Add Sadak Raja to the desktop".

### Task 8: Loading screen and menu art

**Files:** Create `src/game/ui/{Loading,Menu}.tsx`, `src/game/load.ts`, `src/game/assets/{gang,busted,place-pokhara}.webp`, `src/game/assets/portraits.webp`, `src/game/assets/logo.webp`; modify `Game.tsx`, `tests/game.e2e.ts`

**Interfaces:** Produces `loadAssets(onProgress: (fraction: number) => void): Promise<Assets>`, and `PlaceLoading({ map, progress }: { map: MapDef; progress: number })`, shown between the menu and the race. `MapDef` gains `loadingArt: string`. Later map plans each add their own `place-<id>.webp`.

Art direction for `gang.webp` (1600 x 1000, under 350 KB): painted 1990s airbrush caricature; big heads, huge grins, exaggerated faces; purple-blue dusk with hot red and marigold light. The seven rivals crowd a roadside chiya pasal with steaming chiya glasses, a carrom board, a street dog, a painted truck and Machhapuchhre behind. Each face matches its `RIVALS.look`. No lettering in the image, no real people, and not the reference's composition.

`place-pokhara.webp` (same size, limit and style): two rivals racing past Phewa lake, with painted boats, paragliders and Machhapuchhre. It is made with the chosen `gang.webp` as the style reference, so every place matches.

- [ ] **Step 1:** Produce three candidates for `gang.webp` with Higgsfield (approved by Sujen; report the credit cost before generating), and have Sujen pick one. Make `place-pokhara.webp`, the busted scene and seven portraits to match.
- [ ] **Step 2:** Build the logo in the sprite tool with Yatra One: सडक राजा above "Sadak Raja" on a scratched truck-art plate. Check that the Devanagari conjuncts and vowel signs are correct.
- [ ] **Step 3:** Write browser tests: progress rises to 100% and leads to the menu; a failed image shows Retry; Play shows the Pokhara loading art with पोखरा and "Pokhara Lakeside", stays at least 1.2 s so it can be seen, then starts the race; a race starts within two clicks of opening the app.
- [ ] **Step 4:** Implement the screen: slow drift across the art, progress shown as a road with a bike on it, and rotating road-sign jokes in Nepali and English. Reduced motion stops the drift.
- [ ] **Step 5:** Run `npm run test:e2e`. Expected: PASS. Commit "Add loading screen and menu".

### Task 9: Sound, results and save

**Files:** Create `src/game/audio/audio.ts`, `src/game/save.ts`, `src/game/ui/Results.tsx`; modify `Game.tsx`, `src/analytics.ts` only if its types require it; test `src/game/save.test.ts`

**Interfaces:**
- `createAudio(): { resume(): void; update(state: RaceState): void; setMuted(m: boolean): void; dispose(): void }`
- `type Save = { version: 1; money: number; best: Record<string, number>; muted: boolean }`
- `loadSave(storage?: Storage): { save: Save; persistent: boolean }`, `writeSave(save: Save, storage?: Storage): boolean`, key `sadak-raja:save`
- `settle(save: Save, state: RaceState): Save`

Prizes are Rs 5000, 3000 and 1500 for the top three. A bust costs Rs 1000, never taking money below 0.

- [ ] **Step 1:** Write tests: prizes and fine; best time changes only when faster and only on a finish; blocked storage gives defaults with `persistent: false`; damaged JSON gives defaults; a save with `version: 2` gives defaults and is not overwritten.
- [ ] **Step 2:** Run `npm test`. Expected: the new tests FAIL. Implement `save.ts`, then rerun. Expected: PASS.
- [ ] **Step 3:** Implement audio: engine pitch from speed, wind, hits, crash, horns, siren by heat level, and an original madal-style loop at about 110 beats per minute. It starts only after a click or key press.
- [ ] **Step 4:** Implement results for finished, wrecked and busted, with Race again as the default button. Show "Progress won't be saved in this browser" when not persistent. Track `game_race_started`, `game_race_finished` with position and time, and `game_busted`.
- [ ] **Step 5:** Run `npm test && npm run test:e2e && npm run build`. Expected: PASS. Commit "Add sound, results and saved progress".

### Task 10: Feel pass and Sujen's playtest

**Files:** Modify values in `src/game/data/`, `sim/` and `render/effects.ts`

- [ ] **Step 1:** Play full races in the browser and capture screenshots of the start, a bend, a crest, a landed kick, a police chase, a crash and each result screen. Fix anything unclear, ugly or unfair.
- [ ] **Step 2:** Measure frame time over a full race. Expected: a median under 16.7 ms at 1024 x 720.
- [ ] **Step 3:** Rerun `npm test && npm run test:e2e && npm run build`. Expected: PASS. Commit "Tune Pokhara race".
- [ ] **Step 4:** Stop. Ask Sujen to play it and judge riding, combat, police, difficulty, art and the Nepali text. Do not start the other maps until the feel is approved.
