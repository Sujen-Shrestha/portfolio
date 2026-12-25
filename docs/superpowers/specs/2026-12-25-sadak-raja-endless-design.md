# Sadak Raja: endless travel through Nepal

Status: approved by Sujen on 2026-12-25, with the choice screen added. Multiplayer is a separate project with its own design, after this one.

## Intent

One long ride through Nepal with no finish line. It starts gently and becomes insane the further you get. You ride until something ends it, then try to beat your distance.

## Decided by Sujen

- Order of places: Mustang, Pokhara, Prithvi Highway, Chitwan, Kathmandu, Sindhuli.
- Difficulty rises slowly, then becomes insane with distance.
- The trip ends when the bike is wrecked, the rider goes off a cliff or into a lake, or the police catch them.
- The road is randomly generated, not the hand-made courses.
- Pressing Play opens a choice: Endless or Levels (the six existing races). The player can pick either.

## Goals

- A different road every trip, still recognisably each place.
- Every generated road can be ridden. A death is the rider's mistake, never an impossible road.
- Smooth on the phones that run today's races.

## Non-goals

- Online leaderboard, new vehicles or scenery art, saving a trip halfway, multiplayer.
- Changing the six existing races. They must play exactly as now.

## Approaches considered

1. Hand-made courses joined leg by leg. Keeps the real roads, but every trip is the same.
2. One continuous road through the hand-made courses. Best looking, but light, width and edge are fixed per map throughout the drawing and riding code, so it needs a large rework.
3. **Randomly generated road (picked by Sujen).** Different every time. The real layouts are lost; placing each place's own landmarks along the road wins some of that back.

## Design (builder's calls unless listed above)

### The road

- A trip is a chain of legs, one per place, 5 to 7 km each. After Sindhuli it returns to Mustang and difficulty keeps climbing.
- A new generator returns an ordinary `MapDef` from place, leg number and seed. It uses the existing tools in `data/course.ts` (`road`, `dress`, `bridge`, `lay`, `pit`, `forkRoad`, `placeSites`, `standClear`).
- Each place has a recipe: road width, how sharp and steep it gets, surfaces, edge, scenery, traffic mix, animals, and its landmarks, which appear in random order.
- Place character is kept: wind, snow and yaks in Mustang; lake and rain in Pokhara; river gorge, trucks and landslides on Prithvi; jungle forks, tigers and rhinos in Chitwan; narrow streets and dogs in Kathmandu; cliff hairpins in Sindhuli.
- The deadly left edge stays where it is today: lake at Pokhara, river on Prithvi, cliff at Sindhuli. Bridges keep their drop everywhere.
- Same seed, same road.

### Passing from one place to the next

- Each leg ends at a gate naming the next place. The screen dims for about a second and the ride resumes there at the same speed. Scenery, light and width belong to a whole map, so this short dip is needed even with generated roads.
- Carried over: speed, position across the road, bike damage, stamina, weapon, police heat, and officers already chasing.
- The next place's scenery is fetched and its road built during the current leg. If the fetch is late or fails, the dimmed screen waits and offers Retry; the trip is not lost.
- The rider is protected for two seconds after arriving, and the first 150 m are clear.

### Difficulty

Set by leg number, applied at each gate. The Easy/Normal/Hard choice does not apply.

| Leg | Place | Traffic gaps (1 = Normal) | Officers chasing at once | Rivals | Roadblocks | Arrest time |
|---|---|---|---|---|---|---|
| 1 | Mustang | 1.9 | 1 | 3 | no | 0.75 s |
| 2 | Pokhara | 1.5 | 1 | 4 | no | 0.75 s |
| 3 | Prithvi | 1.2 | 2 | 5 | yes | 0.75 s |
| 4 | Chitwan | 1.0 | 2 | 6 | yes | 0.75 s |
| 5 | Kathmandu | 0.8 | 3 | 7 | yes | 0.75 s |
| 6 | Sindhuli | 0.7 | 3 | 7 | yes | 0.65 s |
| 7-12 | second lap | 0.65 down to 0.45 | 4 | 7 | yes | 0.6 to 0.45 s |
| 13+ | third lap on | 0.4, held | 5 | 7 | yes | 0.4 s, held |

- Rival speed and aggression, which vehicles knock you off, and mercy after a fall follow the same curve: Easy at leg 1, Normal at leg 4, Hard at leg 5, beyond Hard after leg 6. Rival speed never exceeds what the player's bike can reach.
- Bends, bad surfaces, potholes and landslides also grow with the leg number.
- `RULES[state.level]` becomes rules carried on the race state, so existing races read the same numbers as today.
- These are starting values, tuned with the scripted rider.

### Falling off, and the end

- An ordinary crash is not the end. You remount, and the bike keeps its damage.
- Reaching a new place repairs the bike by one crash's worth, never above full. Without this, a handful of falls would end every trip in the first places.
- The trip ends with the bike finished, a fall off a cliff or bridge, the lake or river, or arrest. Being run over until stamina is gone also ends it, as in races now.
- There is no winning or finishing place.

### Screens

- Play opens a choice screen with two cards, Endless and Levels. Levels goes to today's map screen; Endless starts a trip. Back returns to the menu, and Back from the map screen returns to the choice. The Endless card shows the longest trip so far. Keys, touch and both languages work as on the other screens.
- While riding, the dashboard shows total distance, the current place and distance to the next. Race position is hidden.
- The result screen reuses the existing ending paintings and shows distance, places reached, what ended it, the best so far, and Ride Again.
- Records gains the three longest trips. Existing saves keep working.
- Money: Rs 500 for each new place reached; an arrest costs the usual fine.
- All text in English and Nepali.

## Checking it

- Many seeds for every place: the road is legal (edges, bends, fork and slide spacing, nothing standing on the road), and the same seed gives the same road.
- The scripted rider completes generated legs of every place at early difficulty, and gets less far as difficulty rises.
- Everything listed as carried over survives a gate; each of the endings ends the trip.
- The six existing races give identical results before and after.
- Browser tests: start a trip, cross a gate, end it, see the distance saved, on desktop and phone sizes. Frame time across a gate is measured.
- Test suites are split into parts that run side by side.
