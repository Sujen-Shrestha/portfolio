# Sadak Raja: a Nepali bike racing and fighting game

"Sadak Raja" (King of the Road) is a working title. Items marked **[call]** are the author's proposals, not things Sujen asked for.

## Intent

A desktop app on the portfolio, opened from an icon like VS Code. It should show off Sujen's skill and keep people coming back. The riding and the combat must both feel excellent. It takes its spirit from https://roadrash.site/, but the setting is Nepal and the look is 2.5D.

## Goals

- 2.5D racing with a strong sense of speed, hills and bends.
- Combat with weight, timing and consequences.
- Police who change how you ride.
- Six maps, all in Nepal.
- Progress worth returning for.
- Rules that can support multiplayer later.

## Non-goals for this version

- Online multiplayer, accounts, or an online leaderboard.
- A large bike and scooter roster. The first version has four; more come later.
- Free-roaming 3D or realistic physics.

## Anti-goals

- Copying Road Rash's name, art, music, characters or code.
- Slowing the portfolio's first load.
- A technically correct game that feels floaty, unfair or dull.
- Disrespect to Nepali people, faiths or places. Temples and stupas are scenery, never targets.

## Approaches

| Approach | Trade-off |
|---|---|
| Real 3D (Three.js) with custom arcade physics | Most dramatic terrain, but most work and not the look wanted |
| **2.5D scrolling road on canvas with sprites (picked)** | Small and fast with retro charm; bends are a visual effect, so hairpins must be sold with art and handling |
| 3D with a physics engine | Realistic crashes, but heavier, twitchier and harder to sync online |

Sujen picked the 2.5D experience.

## How the game plays

### A race

1. Pick a map and level, then a bike. A race lasts about 2 to 3 minutes. **[call]**
2. Start among 8 riders: the player and 7 rivals. **[call]**
3. Finish in the top 3 to earn prize money and unlock progress. **[call]**
4. A race ends early if the bike is wrecked or the player is busted.

### Riding

- Accelerate, brake, steer. Bends push you outward; braking or easing off holds the line.
- Hills hide what is ahead, and crests at speed give a short jump.
- Slipstreaming behind a vehicle gives a speed boost. **[call]**
- Leaving the road slows you; roadside objects cause a crash.
- After a crash the rider tumbles, runs back to the bike and remounts. Target: back riding within 3 seconds.

### Combat

- **Moves:** punch, kick, and a weapon swing when armed. Attacks go left or right, toward the nearest rider in reach, or the side being steered.
- **Timing:** each attack has a wind-up, a hit window and a recovery. Punches are quick and weak. Kicks are slower and shove the target sideways.
- **Counter and steal:** punching during a rival's weapon wind-up takes the weapon.
- **Stamina:** each hit drains it. At zero, the rider falls. It slowly recovers when out of combat.
- **Consequences:** a shove can send someone into traffic, a roadside object or another rider.
- **Impact:** brief hit-stop, camera shake, a flash, sound and a clear stagger on every landed hit.
- **Weapons [call]:** lathi (bamboo stick), chain, and rolled-up umbrella. No khukuri or other blades, which keeps the tone cartoonish.
- **Rivals:** seven named riders with different aggression, skill and speed. They remember who hit them in the race and come after them. The violence is slapstick, with no blood.

### Police

- A heat meter with three levels. Fighting, hitting vehicles or speeding near a police bike or checkpoint raises it. **[call]**
- Level 1: one police bike pursues. Level 2: two police bikes that also strike with a baton. Level 3: a roadblock ahead with a visible gap.
- **Busted:** if an officer reaches you while you are down or almost stopped, the race ends and you pay a fine.
- **Escape:** stay out of sight long enough and heat falls. Officers can be knocked down, but that raises heat.
- Rivals can be chased and busted as well.
- Officers are fictional, with a generic uniform and no real insignia.

### Traffic

Microbuses, painted trucks, tempos, taxis, tractors, pedestrians at town edges, and cows. Pedestrians always jump clear. Hitting a cow crashes the rider and leaves the cow unbothered. **[call]**

### Maps

| Map | Look | What makes it play differently |
|---|---|---|
| Kathmandu Ring Road | Brick houses, stupa skyline, wires, dusk haze | Dense traffic, most police |
| Prithvi Highway | Trishuli gorge, suspension bridges, painted trucks | Long bends, oncoming trucks |
| Pokhara Lakeside | Phewa lake, Machhapuchhre, paragliders | Fast and open; the friendly first map |
| Mustang | Ochre cliffs, prayer flags, snow peaks | Gravel, crosswinds |
| Chitwan and the Terai | Sal forest, mustard fields, morning fog | Flat-out speed, low visibility, animals |
| Sindhuli, BP Highway | Terraced hills, stacked hairpins | Tight bends and steep climbs |

Each map has three levels that add distance, traffic, rival skill and police. **[call]**

### Bikes

Four to start, with fictional names: a 110cc scooter, a 150cc commuter, a 350cc classic and a 250cc dirt bike. They differ in speed, acceleration, handling and toughness. Each has three upgrade steps for engine, tyres and frame. **[call]**

### Reasons to return

- Prize money, bikes, upgrades and unlocked levels.
- Best time per map and level, with a ghost of your best run. **[call]**
- A daily challenge: one fixed setup per date in Nepal time, the same for every visitor. **[call]**
- About a dozen achievements. **[call]**

Pokhara level 1 is open from the start, with no sign-up or long intro.

## Look and sound

- **Style (asked for by Sujen):** the graphic style of the reference site's loading screen, made for Nepali taste. That means painted caricatures with big heads, huge grins and exaggerated faces, in moody purple-blue light with hot red and marigold accents.
- **Loading screen:** the seven rivals crowd a roadside chiya pasal (tea shop) at dusk, with steaming glasses of chiya, a carrom board, a street dog, a parked painted truck and Machhapuchhre behind. The logo, सडक राजा with "Sadak Raja" beneath, sits on a scratched truck-art plate. It shows real loading progress and a rotating Nepali road-sign joke.
- **Place loading screens (asked for by Sujen):** every map has its own painted scene in the same style, shown while that place loads, with its name in Devanagari and English. Each features the place and one or two of the rivals:
  - Kathmandu Ring Road: brick houses, tangled wires, a stupa skyline and a jammed microbus.
  - Prithvi Highway: painted trucks squeezing past above the Trishuli and a suspension bridge.
  - Pokhara Lakeside: Phewa lake boats, paragliders and Machhapuchhre.
  - Mustang: ochre cliffs, prayer flags and a rider fighting the wind.
  - Chitwan and the Terai: foggy sal forest, mustard fields and an unimpressed rhino.
  - Sindhuli, BP Highway: stacked hairpins and terraces with a bus leaning round a bend.
- The same art carries through the menu, results and busted screens and the rival portraits. In-race sprites share the big-headed proportions, painted shading and palette. **[call]**
- The composition, characters and logo are original. Nothing is traced from the reference, no real person is depicted, and the humour is affectionate, not mocking.
- Interface text is English with Nepali flavour: Devanagari titles and signs, and short Nepali shouts as text. Sujen should check the Nepali before release.
- All art is original. Bike, rider and vehicle sprites are rendered ahead of time from simple models built in code, which gives consistent lean and attack frames. **[call]**
- Music and effects are original and made in the browser with Web Audio, with a madal-style rhythm. Sound starts after the first click and has a mute button.

## How it is built

- TypeScript and HTML canvas, with React only for the window and menus. No game engine and no new runtime dependency.
- Code lives in `src/game/`:
  - `sim/`: riding, combat, rivals, police and traffic. No drawing, sound or browser access. It runs at a fixed 60 steps per second from player inputs and a random seed.
  - `render/`: road projection, sprites, backdrops and effects.
  - `audio/`, `input/`, `ui/`, and `data/` for maps, bikes and rivals.
  - `save.ts`: versioned browser save.
- Because the rules depend only on inputs and a seed, a race can be replayed exactly. That powers ghosts and tests now, and gives multiplayer a clean base later.
- Maps are data, so a new map needs no engine changes.

### Fitting into the desktop

- New `sadak` entry in `AppId` and `APPS`, an `AppIcon`, and a place in `RIGHT_ICONS` below VS Code. Desktop search picks it up automatically.
- The game is a separate lazy-loaded chunk. Target: under 3 MB including art, and no meaningful growth in the first load.
- The app context needs a new flag saying whether its window is active. The game pauses when its window loses focus or is minimised, because minimised windows stay mounted.
- Esc pauses rather than closing the window. Game keys must not reach the desktop's `/` search shortcut or its secret-key listener. Ctrl/Cmd+K still works and pauses the race.
- The canvas follows window resizing and has a full-screen button.

### Controls

- **Keyboard:** arrows or WASD to ride, J punch, K kick, L weapon, Esc pause.
- **Phone:** on-screen steering, brake and attack buttons with automatic acceleration, best in landscape.
- Gamepad support is left for later. **[call]**

### Performance and failure cases

- Target 60 frames per second on an ordinary laptop and at least 30 on a mid-range phone. Drawing resolution drops automatically if frames run slow.
- If saving is blocked, the game still plays and says progress will not be kept. A damaged save resets without crashing.
- Reduced-motion settings turn off shake and flashes.
- If the game fails to load, its window shows a retry button and the desktop keeps working.
- Analytics: race started, race finished and busted, through the existing `track` function, with no personal data.

## Testing

- Automated tests for the rules: identical replay from the same seed, hit timing, weapon steals, stamina, heat, busts, prize money and saves. This adds Vitest as a development dependency. **[call]**
- Simulated races on all 18 map levels to prove each can be finished and won.
- Browser checks for opening, pausing, resizing, closing mid-race and phone layout.

## Build order

1. One complete race on Pokhara: riding, rivals, combat, police, sound and final-quality art.
2. **Stop for Sujen to play it.** Tune the feel until it is approved.
3. The other five maps.
4. Garage, upgrades, daily challenge, ghosts and achievements.
5. Phone controls, performance and polish.

Later versions: more Nepali bikes and scooters, then multiplayer, which needs a server because the site is currently static files.

## Left to the builder

Exact speeds, damage, prices, rival names, sprite sizes and interface layout, within the goals above.

## Update: the map screen and the other five maps (asked for by Sujen after playing Pokhara)

- After Play, a screen offers all six maps. Each card shows its picture, distance, difficulty out of five and the actual shape of the route. All maps are open from the start; the last choice is remembered. **[call]**
- Maps stay data (`src/game/data/`). New fields cover what makes each play differently: road width, traffic, patrols, wind, what lies past the left edge, and a render theme (`src/game/render/themes.ts`).
- Each map's own scenery is a separate sprite sheet (`assets/sets/`), downloaded only when that map is chosen.
- Loading pictures for the five new maps are stills from the game until paintings arrive; prompts are in `tools/sprites/PAINTINGS.md`.
