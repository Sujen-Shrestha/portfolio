import enUrl from "../assets/voices-en.mp3";
import enMarks from "../assets/voices-en.json";
import neUrl from "../assets/voices-ne.mp3";
import neMarks from "../assets/voices-ne.json";
import type { Sound } from "../save";
import type { Language } from "../text";
import { createCues, heard, type Line } from "./cues";
import { heatLevel } from "../sim/police";
import { signalLit, TUMBLE } from "../sim/riding";
import { roadAt } from "../sim/track";
import { flashing } from "../sim/traffic";
import { COUNTDOWN, type RaceState } from "../sim/types";

type Marks = Record<string, [number, number][]>;
const VOICES: Record<Language, { url: string; marks: Marks }> = { ne: { url: neUrl, marks: neMarks as unknown as Marks }, en: { url: enUrl, marks: enMarks as unknown as Marks } };
const BEAT = 60 / 110;
const LEVEL = 0.55;
// A madal phrase in sixteenths: D = low head, t = high head, - = rest.
const MADAL = "D--tD-t-D-tt-Dt-D--tD-t-DtDt-tDt";
// An original tune in a major pentatonic, as semitones above A4; null rests. One note per eighth.
const TUNE = [0, null, 2, 4, 7, null, 4, 2, 0, 2, 4, null, 2, null, null, null, 7, null, 9, 7, 4, null, 7, 4, 2, 4, 2, 0, -3, null, null, null];

/** Everything but the voices is synthesised. Nothing plays until resume() is called from a click or key press. */
export function createAudio() {
  let ctx: AudioContext | null = null, master: GainNode, voiceOut: GainNode, musicOut: GainNode, noise: AudioBuffer, on: Sound = { voice: true, effects: true, music: true };
  let engine: { a: OscillatorNode; b: OscillatorNode; g: GainNode; f: BiquadFilterNode }, wind: GainNode, siren: { o: OscillatorNode; g: GainNode };
  let nextNote = 0, count = 0, lastHorn = 0, lastSlide = 0, lastPass = 0, lastSpeed = 0, wasBraking = false;
  let language: Language = "en", speaking = 0, bed: GainNode, tune: GainNode, water: GainNode, wasLit = false, lastGear = 0, lastMoo = 0, lastBell = 0;
  const cues = createCues(), voices: Partial<Record<Language, AudioBuffer>> = {}, fetching = new Set<Language>();

  /** Fetch the chosen language once. The race never waits for it; without voices the rest still plays. */
  function loadVoices() {
    const c = ctx, l = language;
    if (!c || voices[l] || fetching.has(l)) return;
    fetching.add(l);
    fetch(VOICES[l].url).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((b) => { voices[l] = b; }).catch(() => {}).finally(() => fetching.delete(l));
  }
  let rough: GainNode, pack: { o: OscillatorNode; g: GainNode };

  function build() {
    const c = (ctx = new AudioContext());
    // Three outputs the player can switch off separately; "master" carries the effects.
    const press = c.createDynamicsCompressor();
    press.connect(c.destination);
    const out = (open: boolean) => { const g = c.createGain(); g.gain.value = open ? LEVEL : 0; g.connect(press); return g; };
    master = out(on.effects); voiceOut = out(on.voice); musicOut = out(on.music);
    // Engines and music sit on beds of their own, which dip while someone is shouting.
    bed = c.createGain();
    bed.connect(master);
    tune = c.createGain();
    tune.connect(musicOut);
    loadVoices();
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    const osc = (type: OscillatorType, to: AudioNode) => { const o = c.createOscillator(); o.type = type; o.connect(to); o.start(); return o; };
    const quiet = (to: AudioNode) => { const g = c.createGain(); g.gain.value = 0; g.connect(to); return g; };
    const g = quiet(bed), f = c.createBiquadFilter();
    f.type = "lowpass"; f.connect(g);
    engine = { a: osc("sawtooth", f), b: osc("square", f), g, f };
    wind = quiet(master);
    const src = c.createBufferSource(), band = c.createBiquadFilter();
    src.buffer = noise; src.loop = true; band.type = "bandpass"; band.frequency.value = 900; band.Q.value = 0.5;
    src.connect(band).connect(wind); src.start();
    // Tyres on dirt, or a bike scraping along the tar.
    rough = quiet(master);
    const rs = c.createBufferSource(), rf = c.createBiquadFilter();
    rs.buffer = noise; rs.loop = true; rs.playbackRate.value = 0.45; rf.type = "lowpass"; rf.frequency.value = 1500;
    rs.connect(rf).connect(rough); rs.start();
    // A waterfall, or the lake lapping.
    water = quiet(master);
    const ws = c.createBufferSource(), wf = c.createBiquadFilter();
    ws.buffer = noise; ws.loop = true; ws.playbackRate.value = 0.7; wf.type = "bandpass"; wf.frequency.value = 650; wf.Q.value = 0.3;
    ws.connect(wf).connect(water); ws.start();
    // The nearest rival's engine.
    const pg = quiet(bed), pf = c.createBiquadFilter();
    pf.type = "lowpass"; pf.frequency.value = 700; pf.connect(pg);
    pack = { o: osc("sawtooth", pf), g: pg };
    const sg = quiet(master);
    siren = { o: osc("triangle", sg), g: sg };
    nextNote = c.currentTime + 0.1;
  }

  const tone = (type: OscillatorType, from: number, to: number, len: number, vol: number, at = ctx!.currentTime, dest = master) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(dest); o.start(at); o.stop(at + len + 0.02);
  };
  const hiss = (freq: number, len: number, vol: number, at = ctx!.currentTime, out = master) => {
    const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
    s.buffer = noise; f.type = "lowpass"; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(120, at + len);
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.4, len);
  };
  /** A breathy flute, like a bansuri. */
  const flute = (semi: number, at: number, len: number, out = master) => {
    const o = ctx!.createOscillator(), v = ctx!.createOscillator(), vg = ctx!.createGain(), g = ctx!.createGain();
    o.frequency.value = 440 * 2 ** (semi / 12); v.frequency.value = 5.5; vg.gain.value = 5;
    v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.075, at + 0.05); g.gain.linearRampToValueAtTime(0.0001, at + len);
    o.connect(g).connect(out);
    for (const n of [o, v]) { n.start(at); n.stop(at + len + 0.02); }
  };
  /** A voice-like whoop that slides up, then falls. */
  const whoop = (at: number, base: number, vol: number) => {
    const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(), g = ctx!.createGain();
    o.type = "sawtooth"; f.type = "bandpass"; f.Q.value = 3.5;
    o.frequency.setValueAtTime(base, at); o.frequency.exponentialRampToValueAtTime(base * 1.9, at + 0.16); o.frequency.exponentialRampToValueAtTime(base * 1.2, at + 0.42);
    f.frequency.setValueAtTime(600, at); f.frequency.linearRampToValueAtTime(1500, at + 0.18); f.frequency.linearRampToValueAtTime(800, at + 0.42);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.05); g.gain.linearRampToValueAtTime(0.0001, at + 0.44);
    o.connect(f).connect(g).connect(master); o.start(at); o.stop(at + 0.46);
  };
  const cheer = (at: number, vol: number) => { whoop(at, 260, vol); whoop(at + 0.07, 330, vol * 0.7); whoop(at + 0.34, 300, vol); };
  const screech = (at: number, len: number, vol: number) => { tone("sawtooth", 1250, 820, len, vol, at); tone("sawtooth", 1310, 860, len, vol * 0.7, at); hiss(5000, len, vol * 1.6, at); };
  /** One stroke of the kick-starter: a clunk and a cough of the engine. */
  const crank = (at: number) => { tone("square", 320, 90, 0.07, 0.12, at); for (let i = 0; i < 4; i++) tone("sawtooth", 95 - i * 9, 48, 0.07, 0.2, at + 0.05 + i * 0.075); };
  /** Play one take of a recorded line. */
  const speak = (line: Line, vol: number, at = ctx!.currentTime) => {
    const voice = voices[language];
    if (!on.voice || !voice || speaking >= 3) return;
    const takes = VOICES[language].marks[line], [from, len] = takes[Math.floor(Math.random() * takes.length)];
    const src = ctx!.createBufferSource(), g = ctx!.createGain(), echo = ctx!.createDelay(0.3), eg = ctx!.createGain();
    src.buffer = voice; g.gain.value = vol * 1.5; echo.delayTime.value = 0.13; eg.gain.value = 0.2;
    src.connect(g).connect(voiceOut); g.connect(echo).connect(eg).connect(voiceOut); // a little open air
    speaking++;
    src.onended = () => { speaking--; };
    src.start(at, from, len + 0.03);
    if (vol > 0.5) for (const b of [bed, tune]) { b.gain.setTargetAtTime(0.45, at, 0.03); b.gain.setTargetAtTime(1, at + len, 0.15); }
  };
  const whistle = (at: number) => { for (const d of [0, 0.2]) { tone("square", 2100, 2050, d ? 0.5 : 0.14, 0.06, at + d); tone("square", 2230, 2190, d ? 0.5 : 0.14, 0.05, at + d); } };
  const bell = (at: number, vol: number) => { for (const [f, k] of [[523, 1], [1244, 0.5], [2090, 0.28]]) tone("sine", f, f * 0.998, 1.8, vol * k, at); };
  const moo = (at: number, vol: number) => { const o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); o.type = "sawtooth"; f.type = "lowpass"; f.frequency.setValueAtTime(260, at); f.frequency.linearRampToValueAtTime(760, at + 0.5); f.frequency.linearRampToValueAtTime(300, at + 1.2); o.frequency.setValueAtTime(118, at); o.frequency.linearRampToValueAtTime(158, at + 0.35); o.frequency.linearRampToValueAtTime(104, at + 1.2); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.15); g.gain.setValueAtTime(vol, at + 0.8); g.gain.linearRampToValueAtTime(0.0001, at + 1.25); o.connect(f).connect(g).connect(master); o.start(at); o.stop(at + 1.3); };
  /** The tuneful air horn of a painted bus or truck. */
  const airHorn = (at: number) => { [392, 494, 587, 494, 659, 587].forEach((f, i) => { tone("sawtooth", f, f, 0.13, 0.07, at + i * 0.12); tone("square", f / 2, f / 2, 0.13, 0.04, at + i * 0.12); }); };
  function music(now: number) {
    if (nextNote < now - 0.5) nextNote = now + 0.05; // after a pause, pick up from here
    while (nextNote < now + 0.15) {
      const m = MADAL[count % MADAL.length];
      if (m === "D") { tone("sine", 150, 62, 0.26, 0.34, nextNote, tune); hiss(500, 0.03, 0.08, nextNote, tune); }
      if (m === "t") { tone("sine", 420, 300, 0.09, 0.15, nextNote, tune); hiss(2600, 0.025, 0.07, nextNote, tune); }
      if (count % 2 === 0 && Math.floor(count / 64) % 2) { const n = TUNE[(count / 2) % TUNE.length]; if (n !== null) flute(n, nextNote, BEAT * 0.62, tune); }
      nextNote += BEAT / 4;
      count++;
    }
  }

  return {
    resume() { if (!ctx) build(); void ctx!.resume(); },
    pause() { void ctx?.suspend(); },
    update(s: RaceState) {
      if (!ctx || ctx.state !== "running") return;
      const t = ctx.currentTime, p = s.riders[0], pace = p.speed / p.bike.topSpeed, riding = p.mode === "riding";
      // Pitch climbs through each of five gears, then drops.
      const gear = Math.min(4.99, pace * 5), rpm = 48 + Math.floor(gear) * 7 + (gear % 1) * 46;
      engine.a.frequency.setTargetAtTime(rpm, t, 0.04);
      engine.b.frequency.setTargetAtTime(rpm * 0.502, t, 0.04);
      engine.f.frequency.setTargetAtTime(260 + pace * 900, t, 0.05);
      engine.g.gain.setTargetAtTime(riding ? 0.12 + pace * 0.06 : 0, t, 0.06);
      wind.gain.setTargetAtTime(pace * pace * 0.09, t, 0.1);
      const bike = p.fallen;
      const under = roadAt(s.map, p.z, p.x), loose = Math.abs(p.x - under.x) > under.half ? 0.3 : Math.max(under.rough * 0.16, under.surface === "gravel" ? 0.1 : under.surface === "snow" ? 0.06 : 0);
      const off = riding && p.speed > 4 && p.y < 0.2 ? loose * Math.min(1, p.speed / 15) : 0;
      rough.gain.setTargetAtTime(Math.max(off, bike && bike.y < 0.1 && bike.speed > 1 ? 0.45 * Math.min(1, bike.speed / 14) : 0), t, 0.04);
      const other = s.riders.filter((r) => r !== p && r.mode === "riding" && r.speed > 3).sort((a, b) => Math.abs(a.z - p.z) - Math.abs(b.z - p.z))[0];
      const far = other ? Math.abs(other.z - p.z) : 99;
      if (other) pack.o.frequency.setTargetAtTime((62 + other.speed * 2.4) * (1 + Math.max(-0.08, Math.min(0.08, (other.z - p.z) * (p.speed - other.speed) * 0.0006))), t, 0.08);
      pack.g.gain.setTargetAtTime(far < 30 ? 0.075 * (1 - far / 30) ** 2 : 0, t, 0.08);

      for (const c of cues(s)) {
        speak(c.line, c.vol);
        // The word spreads down the road.
        if (c.line === "mama") { speak("mamarun", 0.6, t + 0.75); whistle(t + 0.3); }
        if (c.line === "stop") whistle(t);
      }
      const lit = signalLit(p);
      if (lit !== wasLit && (lit || p.signal)) tone("square", lit ? 1500 : 1050, lit ? 1200 : 850, 0.022, 0.09);
      wasLit = lit;
      if (riding && Math.floor(gear) !== lastGear) { if (p.speed > 6) { tone("triangle", 210, 90, 0.05, 0.22); hiss(1600, 0.04, 0.12); } lastGear = Math.floor(gear); }
      const by = (id: string) => { const q = s.map.sites?.find((o) => o.id === id); return q ? Math.abs(q.z - p.z) : 9999; };
      water.gain.setTargetAtTime(0.4 * Math.max(0, 1 - by("falls") / 170) ** 2, t, 0.15);
      const shrine = Math.min(by("temple"), by("stupa"), by("barahi"));
      if (shrine < 90 && t - lastBell > 1.7) { lastBell = t; bell(t, 0.16 * (1.1 - shrine / 90)); }
      if (t - lastMoo > 5 && s.vehicles.some((v) => v.kind === "cow" && v.z > p.z && v.z - p.z < 38)) { lastMoo = t; moo(t, 0.22); }

      // Rider sounds that have no event of their own.
      if (s.phase === "countdown" && s.tick % 60 === 1) tone("square", 520, 520, 0.14, 0.12);
      if (s.phase === "racing" && s.tick === COUNTDOWN) tone("square", 1040, 1040, 0.4, 0.14);
      if (p.attack?.tick === 1) { const f = p.attack.kind === "kick" ? 900 : 2400; hiss(f, 0.16, 0.28, t + 0.05); }
      const braking = riding && lastSpeed - p.speed > 0.3 && p.speed > 12;
      if (braking && !wasBraking) screech(t, 0.3, 0.035);
      wasBraking = braking; lastSpeed = p.speed;
      if (p.mode === "crashed") {
        if (p.starting) { if (p.starting % 22 === 1) crank(t); }
        else if (p.modeTicks >= TUMBLE && p.modeTicks % 12 === 0) { hiss(700, 0.06, 0.4); tone("sine", 130, 60, 0.05, 0.25); }
      }
      if (t - lastPass > 0.7 && s.vehicles.some((v) => v.w > 1.2 && Math.abs(v.z - p.z) < 3 && Math.abs(v.speed - p.speed) > 12)) { lastPass = t; hiss(1500, 0.4, 0.3); }
      const chasing = heatLevel(s.heat) > 0 && s.pursuers.length > 0;
      siren.o.frequency.setTargetAtTime(s.tick % 60 < 30 ? 720 : 960, t, 0.02);
      siren.g.gain.setTargetAtTime(chasing ? 0.025 + heatLevel(s.heat) * 0.012 : 0, t, 0.2);
      music(t);

      for (const e of s.events) {
        if (!heard(e)) continue;
        if (e.type === "hit") { hiss(e.kind === "punch" ? 1800 : 1100, 0.12, 0.5); tone("sine", e.kind === "punch" ? 190 : 120, 45, 0.16, 0.6); if (e.kind === "weapon") tone("square", 900, 300, 0.07, 0.1); }
        if (e.type === "slide") { hiss(420, 3, 1); for (let i = 0; i < 9; i++) tone("sine", 90 - i * 3, 30, 0.35, 0.5, t + i * 0.22 + Math.random() * 0.1); }
        if (e.type === "crash") { const v = e.rider === "player" ? 1 : 0.6; hiss(3200, 0.7, 0.7 * v); if (e.rider === "player") { screech(t, 0.35, 0.07); for (const [d, f] of [[0.18, 900], [0.38, 1250], [0.55, 700]]) tone("triangle", f, f * 0.6, 0.14, 0.2, t + d); } tone("sine", 100, 32, 0.4, 0.7 * v); tone("square", 1400, 500, 0.12, 0.08 * v, t + 0.1); }
        if (e.type === "splash" && s.map.edge === "cliff") tone("sawtooth", 620, 70, 1.1, 0.25);
        else if (e.type === "splash") { hiss(1400, 1.1, 0.8); tone("sine", 240, 50, 0.5, 0.4); }
        if (e.type === "bump") { tone("triangle", 480, 130, 0.12, 0.45); tone("square", 1700, 700, 0.05, 0.09); hiss(2200, 0.09, 0.35); }
        if (e.type === "cheer") cheer(t, e.rider === "player" ? 0.18 : 0.1);
        if (e.type === "trample") { hiss(900, 0.3, 0.8); tone("sine", 150, 38, 0.3, 0.8); tone("sine", 110, 34, 0.25, 0.6, t + 0.12); }
        if (e.type === "nearmiss") { hiss(5200, 0.45, 0.6); tone("sawtooth", 620, 210, 0.4, 0.07); tone("triangle", 880, 1320, 0.18, 0.12, t + 0.22); }
        if (e.type === "steal") { tone("triangle", 660, 990, 0.1, 0.25); tone("triangle", 990, 1320, 0.16, 0.25, t + 0.1); }
        if (e.rider !== "player") continue;
        if (e.type === "lead") [0, 4, 7].forEach((n, i) => flute(n + 5, t + i * 0.09, 0.22));
        if (e.type === "start") { tone("sawtooth", 60, 210, 0.5, 0.3); hiss(900, 0.4, 0.2); }
        if (e.type === "stall") for (let i = 0; i < 3; i++) tone("sawtooth", 80 - i * 12, 40, 0.16, 0.25, t + i * 0.2);
        if (e.type === "jump") hiss(1300, 0.35, 0.18);
        if (e.type === "finish") cheer(t + 0.5, 0.35);
        if (e.type === "finish") [0, 4, 7, 12].forEach((n, i) => flute(n, t + i * 0.12, 0.35));
        if (e.type === "busted") { tone("square", 1900, 1700, 0.5, 0.1); tone("square", 1950, 1750, 0.5, 0.1, t + 0.55); }
      }
      if (riding && Math.abs(p.slip) > 1.4 && p.speed > 8 && p.y < 0.1 && t - lastSlide > 0.16) { lastSlide = t; hiss(4200 + Math.abs(p.slip) * 500, 0.2, 0.09); } // sliding on ice
      const oncoming = s.vehicles.find((v) => flashing(s, v));
      const big = oncoming && (oncoming.kind === "bus" || oncoming.kind === "coach" || oncoming.kind === "truck");
      if (oncoming && riding && t - lastHorn > 1.4) { lastHorn = t; if (big) airHorn(t); else for (const f of [392, 494]) { tone("square", f, f, 0.16, 0.07); tone("square", f, f, 0.34, 0.07, t + 0.2); } }
    },
    /** Switch the voices, effects and music on or off separately. */
    setSound(next: Sound) {
      on = next;
      if (ctx) for (const [g, open] of [[master, on.effects], [voiceOut, on.voice], [musicOut, on.music]] as const) g.gain.setTargetAtTime(open ? LEVEL : 0, ctx.currentTime, 0.02);
    },
    /** Shouts switch over as soon as the new language has loaded. */
    setLanguage(next: Language) { language = next; loadVoices(); },
    dispose() { void ctx?.close(); ctx = null; },
  };
}
