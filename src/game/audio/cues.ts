import { COUNTDOWN, type RaceState, type SimEvent } from "../sim/types";

/** Spoken lines, recorded in assets/voices-<language>.mp3 by tools/voices/build.py. */
export const LINES = ["mama", "mamarun", "stop", "caught", "ouch", "ammai", "phew", "hurray", "yes", "taunt", "taunt2", "mine", "first", "nostart", "help", "three", "two", "one", "go", "lakeside", "barahi", "falls", "stupa", "museum", "temple", "sarangkot"] as const;
export type Line = (typeof LINES)[number];
export type Cue = { line: Line; vol: number };

/** What the player does, and what is done to them. Everyone else goes about it in silence. */
export const heard = (e: SimEvent) => e.rider === "player" || (e.other === "player" && (e.type === "hit" || e.type === "crash" || e.type === "bump" || e.type === "trample"));

/** Decides who says what, from the race alone. Each kind of line has its own rest. */
export function createCues() {
  let said: Partial<Record<string, number>> = {}, last = -1;
  return (s: RaceState): Cue[] => {
    if (s.tick < last) said = {}; // a new race
    last = s.tick;
    const out: Cue[] = [], p = s.riders[0];
    const say = (line: Line, vol = 1, rest = 0, key: string = line) => {
      if (s.tick - (said[key] ?? -1e9) < rest) return;
      said[key] = s.tick;
      out.push({ line, vol });
    };
    if (s.phase === "countdown" && s.tick % (COUNTDOWN / 3) === 1) say((["three", "two", "one"] as const)[Math.floor(s.tick / (COUNTDOWN / 3))]);
    if (s.phase === "racing" && s.tick === COUNTDOWN) say("go");

    const alarm = s.events.some((e) => e.type === "alarm");
    for (const e of s.events) {
      if (e.type === "alarm") say("mama");
      if (!heard(e)) continue;
      const me = e.rider === "player";
      if (e.type === "heat" && !alarm) say("stop", 0.9, 240);
      if (e.type === "hit" && e.other === "player") say("ouch", 0.9, 50); // only ever the player's own voice
      if (e.type === "crash" && me) say("ammai");
      if (e.type === "trample" && e.other === "player") say("ammai");
      if (e.type === "bite") say("ouch", 0.9, 50);
      if (e.type === "nearmiss") say("phew", 0.9, 150);
      if (e.type === "cheer") say(s.tick % 2 ? "yes" : "hurray", 0.9, 90, "cheer");
      if (!me) continue;
      if (e.type === "busted") say("caught");
      if (e.type === "steal") say("mine");
      if (e.type === "lead") say("first", 1, 600);
      if (e.type === "stall") say("nostart");
      if (e.type === "splash") say("help");
      if (e.type === "finish") say("hurray");
    }
    if (s.phase !== "racing" || p.mode !== "riding") return out;
    if (s.riders.some((r) => s.pursuers.includes(r.id) && r.mode === "riding" && Math.abs(r.z - p.z) < 10)) say("stop", 0.9, 480);
    // A conductor leaning out of the door, calling the next famous place.
    const next = s.map.sites?.find((q) => q.z > p.z)?.id as Line | undefined;
    const van = s.vehicles.find((v) => (v.kind === "micro" || v.kind === "microbus" || v.kind === "bus") && v.speed > 0 && v.z - p.z > 0 && v.z - p.z < 22);
    if (van && next && LINES.includes(next)) say(next, 0.6, 900, "conductor");
    return out;
  };
}
