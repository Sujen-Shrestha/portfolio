# Sadak Raja: riding with friends

Status: approved by Sujen on 26 December 2026.

## What and why

Sadak Raja is played alone against the computer. This adds online races against real people. One person makes a room and shares its link; friends open it on a phone or computer and race together on one of the six Levels roads. No accounts and nothing to install.

Decided by Sujen:

- Single player stays as it is and never needs the server.
- Online races run on Sujen's home server (option 1 under Approaches).

Everything marked **(proposed)** is a suggestion he has not ruled on separately. Approving this document accepts them.

## Goals

- Tapping a shared link leads to a room in one step, then a race.
- Up to 8 people in a race. Computer rivals fill the empty places.
- Your own bike answers at once, whatever the connection.
- Everyone sees the same punches, falls, arrests and finishing order.
- A lost connection never stops the race for the others.

## Not in this version

- Endless with friends, matchmaking with strangers, public room lists, chat, voice, accounts, online leaderboards, spectators.

## What would make it a failure

- Solo play changes, slows down, or waits for the server.
- Someone is knocked out early and has nothing to do for three minutes.
- Someone beside you on your screen is really metres away, so punches miss for no visible reason.

## Approaches

| | For | Against |
|---|---|---|
| **1. The home server runs the race (chosen)** | One true result; anyone can leave; harder to cheat | Most work; depends on the home connection |
| 2. One player's browser runs it | Less for the server to do | Race stops if that player leaves; they have no delay and others do |
| 3. Every browser runs it, sharing controls | Very little data | Everyone waits for the slowest; small differences split the race |

Sujen chose 1. Friends will often be on phones, where one bad connection would spoil 2 or 3 for everybody.

## What players see

```
Play
 ├─ Endless        as now
 ├─ Levels         as now
 └─ With friends   → make a room, or type a code

 Room  KTM4XR                 [Copy link] [Share]
 ┌──────────────────────────────────────────────┐
 │ ★ Sujen      Yeti Don                        │
 │   Asha       Momo Maharani                   │
 │   (computer) ×6                              │
 ├──────────────────────────────────────────────┤
 │ Road: Pokhara ▾   Difficulty: Normal ▾       │
 │ Computer riders: on ▾           [ Start ]    │
 └──────────────────────────────────────────────┘
```

- The link is `/sadak-raja/?room=KTM4XR`. It opens straight into the room after loading.
- On first use you type a name of up to 12 characters, in any script. The browser remembers it.
- **Characters (proposed):** you pick any free one of the eight existing riders. This changes looks only: all people ride the same bike and start without a weapon.
- The host, marked ★, picks the road, difficulty and whether computer riders join, and starts the race. One person can start alone. If the host leaves, the person who has been there longest becomes host.
- Someone who opens the link during a race waits in the room and rides in the next one.
- In the race, people have their name above them; computer riders do not. The dashboard is the same as solo.
- Pause opens a menu with Resume, Settings and Leave. The race carries on, and the menu says so.
- At the end everyone sees the finishing order with names, then returns to the room. The host can start again.
- All new text is in English and Nepali, and works by keyboard, touch and on small phones, like the other screens.

### Race rules that differ online

- **Nobody is out early (proposed).** Going over the edge, being arrested, being trampled or wrecking the bike costs time instead of ending the race: after 8 seconds you are put back on the road where you left it, with a working bike and a few seconds of protection. Solo keeps its present rules.
- **Friends can kick each other over the edge (proposed).** The same kick as solo, softened by the rule above.
- **The end:** when every person has finished, or 90 seconds after the first person does. Those still riding are placed by distance. Computer riders do not hold the race open.
- **Money and records (proposed):** online races change neither. Solo prizes, best times and trips stay as they are.

### When the connection goes

- After 2 seconds without word from a player, the computer rides their bike. The browser keeps trying to reconnect, and they take over again on return. This also covers a phone call or a locked screen.
- A place is held for the whole race.
- If the server cannot be reached, "With friends" says so and offers Retry. Endless and Levels are unaffected.

## How it works

### 1. Rules for several people

`src/game/sim` contains no browser code, so the server can run the same files. But it assumes that `riders[0]`, with the id `player`, is the only person. This has to change in `race`, `police`, `traffic`, `combat`, `riding`, `rivals`, `prowlers` and `weather`.

- These fields move from the race to a record per person: `heat`, `unseenTicks`, `lastOffence`, `pursuers`, `arresting`, `lastAlarm`, `brush`, `knocked`, `shoving`, `mercyUntil`, `leading`. (`busts` is per rider already.)
- **Police:** the difficulty still sets how many officers a race has. Each goes after one person at a time, the most wanted first. Each person is chased and arrested on their own account. There is one roadblock at a time, ahead of the most wanted person.
- **Traffic:** a vehicle may only reappear where no person is near. Landslides are set off by the first person to come close, and are skipped if anyone is too near to be fair.
- **Computer rivals and animals** go for the nearest person.
- **Solo must not change.** With one person, every choice above gives today's result, with the random numbers drawn in the same order. The 18 recorded races in `same.test.ts` must pass **without being recorded again**. This step is finished and released before anything online is built on it.

### 2. Server

- A small TypeScript program in `server/`, using the `ws` package and importing `src/game/sim`. It is bundled into one file. It keeps rooms in memory only and stores nothing.
- Each room steps its race 60 times a second, and sends the state 20 times a second.
- Each person is sent only what is near them, and slowly changing values only when they change. Target: at most 25 KB/s for each person.
- Players send only their controls (throttle, brake, steer, attack), numbered. The server never accepts a position or a result.
- Limits: 20 rooms (measured: 20 full rooms ran without a stall, 40 began to slow), 8 people each; small messages only; a cap on messages a second and on rooms made per address; connections only from the site itself. Empty rooms close after 1 minute, idle ones after 15. The limit on rooms is a setting.
- Room codes have 6 characters, chosen at random without look-alikes such as O and 0. Whoever has the code can join.
- Names are cut to 12 characters, stripped of control characters, and only ever shown as text.
- On joining, the browser and server compare versions. If they differ the player is told to reload.

### 3. Browser

- **You come first.** On arrival, each state is rearranged so that you are `riders[0]` with the id `player`, and your own record fills the fields that solo uses. Drawing, sound, mirrors and the dashboard then work as in solo. They only gain names above people and your chosen character.
- **Your own bike** runs on the same riding rules in your browser at once. When the server's word arrives, the browser starts from it and replays the controls not yet acknowledged. Small differences are eased away; large ones, such as a crash, are applied at once.
- **Everyone else** is drawn where they should be *now*: moved on from their last known place by their speed. Drawing them late, as many games do, would show a rider beside you about 7 m behind at 35 m/s with a 0.2 s delay.
- **Blows:** your swing starts at once. Whether it landed is the server's word, so the hit, sound and fall follow a moment later.
- Online code is loaded only after choosing "With friends" or opening a room link. Solo makes no request to the game server.

### 4. Where it runs

- Address: `wss://sujenshrestha.com.np/play`, through the existing Cloudflare tunnel and nginx. No new port is opened on the router.
- A Docker container restarts by itself after a crash or reboot, runs without special rights, has limits on memory and processor, and listens only on the server itself.
- **Needs Sujen once:** creating the container and adding the `/play` rule to nginx both need his password on the server. He will get the exact commands, with a way to undo them. After that, `npm run deploy` sends the site and the server program together.
- On a new version the server takes no new races, lets running ones end (at most 10 minutes), then restarts.

## Testing

- **Solo unchanged:** the recorded races; the existing unit and browser tests; and a browser test that plays Endless and Levels with the game server blocked, and checks that nothing tried to reach it.
- **Rules:** tests with 2 and 8 people for police, arrests, traffic, landslides, animals, coming back after 8 seconds, and the end of the race.
- **Server:** joining, leaving, host change, reconnecting, limits, malformed messages, version mismatch.
- **Bad connections:** two browsers in one race with 150 ms of delay, jitter and short gaps. Both must agree on the finishing order. Riders shown side by side must be within 1 m of the server's view while riding steadily.
- **Load:** 10 full rooms on the real server, checking that steps keep time and measuring the upload used.
- **By hand:** Sujen and at least one friend on another network, on phones.

## Order of work

1. Rules for several people. Nothing visible changes. Released on its own.
2. The server and rooms: make, join, pick, start, leave.
3. Racing together: your own bike, other riders, blows, reconnecting.
4. Results, wording, phones, load test, and going live.

## Risks

- **Home internet:** measured at about 88 Mbit/s of upload. 10 full rooms should need about 10 Mbit/s. In a bench test without real connections, the processor ran out first, at about 40 full rooms.
- **Distance:** friends far from Nepal will have more delay. Riding will still feel immediate; fights will be less exact.
- **Outages:** if power or internet at home fails, the whole site is down, as it is today.

## Left to the builder

The message format, how state is trimmed, the easing amounts, the look of the room screen within the existing style, and file layout inside `server/` and the online part of `src/game`.
