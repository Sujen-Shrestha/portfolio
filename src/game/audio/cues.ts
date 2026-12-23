import { COUNTDOWN, type RaceState } from "../sim/types";

/** Spoken lines, recorded in assets/voices.mp3 by tools/voices/build.py. */
export const LINES = ["mama", "mamarun", "stop", "caught", "ouch", "ammai", "hurray", "yes", "taunt", "taunt2", "mine", "first", "nostart", "help", "three", "two", "one", "go", "lakeside", "chowk"] as const;
export type Line = (typeof LINES)[number];
export type Cue = { line: Line; vol: number };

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

    const near = (id?: string) => { const r = s.riders.find((o) => o.id === id); return !!r && Math.abs(r.z - p.z) < 30; };
    const alarm = s.events.some((e) => e.type === "alarm");
    for (const e of s.events) {
      const me = e.rider === "player";
      if (e.type === "alarm") say("mama");
      if (e.type === "heat" && !alarm) say("stop", 0.9, 240);
      if (e.type === "hit" && e.other === "player") { say("ouch", 0.9, 50); if (e.rider.startsWith("rival")) say(s.tick % 2 ? "taunt" : "taunt2", 0.7, 260, "taunt"); }
      if (e.type === "hit" && me) say("ouch", 0.55, 50, "theirs");
      if (e.type === "crash") { if (me) say("ammai"); else if (near(e.rider)) say("ammai", 0.45, 120, "far"); }
      if (e.type === "cheer" && (me || near(e.rider))) say(s.tick % 2 ? "yes" : "hurray", me ? 0.9 : 0.6, 90, "cheer");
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
    // A conductor leaning out of the door, calling for passengers.
    const van = s.vehicles.find((v) => (v.kind === "micro" || v.kind === "microbus" || v.kind === "bus") && v.speed > 0 && v.z - p.z > 0 && v.z - p.z < 22);
    if (van) say(van.id % 2 ? "lakeside" : "chowk", 0.6, 900, "conductor");
    return out;
  };
}
