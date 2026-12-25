import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";
import "./game.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { BIKES } from "../data/bikes";
import { mapById } from "../data/maps";
import { createKeyboard } from "../input/keyboard";
import { createAudio } from "../audio/audio";
import { placeOf } from "../data/legs";
import { fetchPlace, loadAssets, loadPlace, usePlace } from "../load";
import { setMyLook } from "../render/sprites";
import type { Begin, ToBrowser } from "../online/messages";
import type { Client, View } from "../online/client";
import type { Play } from "../online/play";
import { createLoop } from "../loop";
import { createScene, type Scene } from "../render/scene";
import { loadSave, NEWS, raceSeconds, settle, settleTrip, writeSave, type Save } from "../save";
import { OUTRO } from "../render/outro";
import { createRace, position, step } from "../sim/race";
import { createForecast } from "../sim/standings";
import { aheadMap, crossed, nextLeg, startTrip, type Trip } from "../sim/trip";
import { TICKS, type MapDef, type RaceState } from "../sim/types";
import { Choose } from "./Choose";
import { Hud } from "./Hud";
import { readHud, type HudData } from "./readHud";
import { paintMirror } from "../render/mirror";
import { Loading, PlaceLoading } from "./Loading";
import { Maps } from "./Maps";
import { Menu } from "./Menu";
import { News, Note, Paused, Sheet } from "./Overlays";
import { nextFocus, wayOf } from "./nav";
import { Records } from "./Records";
import { Settings } from "./Settings";
import { handheld, Touch } from "./Touch";
import { Lang } from "./lang";
import { digits, TEXT } from "../text";
import { endingArt, readResult, readTrip, Results, type Result } from "./Results";
import { track } from "../../analytics";

/** The browser's own, not the game's. */
const screen_ = () => window.screen?.orientation as unknown;
type Screen = "loading" | "news" | "failed" | "menu" | "choose" | "maps" | "records" | "settings" | "place" | "racing" | "gate" | "stuck" | "paused" | "over" | "online";
/** What is said at the foot of the view when riding together. */
type Word = "ready" | "home" | "away" | `back ${number}` | null;
/** Everything for riding together, downloaded when it is first wanted. */
type Together = typeof import("./Room");
/** The bike has the keyboard: on the road, about to be, or passing from one place to the next. */
const riding = (s: Screen) => s === "racing" || s === "place" || s === "gate";
const FAREWELL = OUTRO + 20; // ticks before the results, while the camera pulls back
const DIM = 34; // of those, how many the picture takes to fade out
const HANDS_OFF = 350; // ms before a key can press anything on the results, as fists are still flying
const GATE_MS = 480; // for the dark to close over a gate
const GATE_LATE = 6000; // ms in the dark before offering a way out
const PLACE_MS = 1300; // long enough to enjoy the painting
const BACK_AFTER = 8 * TICKS; // out of a race together after a mishap
const AT_THE_LINE = 1300; // ms to take in the finish of a race together
/** The room a link leads to. */
const invited = () => new URLSearchParams(window.location.search).get("room")?.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || null;

export default function Game({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [hud, setHud] = useState<HudData | null>(null);
  const race = useRef<RaceState | null>(null), scene = useRef<Scene | null>(null);
  /** A ride without end, or null in an ordinary race. The road beyond the next gate is made ready on the way. */
  const trip = useRef<Trip | null>(null), ahead = useRef<{ leg: number; map?: MapDef } | null>(null);
  /** Riding together: the download, the line to the room, the race as this browser rides it, and what is shown of them. */
  const mod = useRef<Together | null>(null), client = useRef<Client | null>(null), shared = useRef<Play | null>(null), ending = useRef(false);
  const [view, setView] = useState<View | null>(null), [word, setWord] = useState<Word>(null), [unlinked, setUnlinked] = useState(false), code = useRef<string | null>(null), said = useRef<Word>(null);
  const passing = useRef(false), away = useRef(false); // through a gate this moment; and whether the player looked elsewhere meanwhile
  const keys = useRef<ReturnType<typeof createKeyboard> | null>(null);
  const loop = useRef<ReturnType<typeof createLoop> | null>(null);
  const [progress, setProgress] = useState(0);
  const [{ save, persistent }, setSaved] = useState(loadSave);
  const [result, setResult] = useState<Result | null>(null);
  const forecast = useRef<ReturnType<typeof createForecast> | null>(null); // everyone else's times, once the player is home
  const audio = useRef<ReturnType<typeof createAudio> | null>(null);
  const alive = useRef(true), focused = useRef(active), saveRef = useRef(save);
  const [full, setFull] = useState(false);
  const now = useRef(screen), back = useRef<"menu" | "paused">("menu"); // where settings was opened from
  const [touch, setTouch] = useState(handheld), [dim, setDim] = useState(false), [opening, setOpening] = useState(false), shown = useRef(0);
  if (now.current !== screen) shown.current = performance.now();
  now.current = screen;
  focused.current = active;
  saveRef.current = save;

  const keep = useCallback((next: typeof save) => {
    const ok = writeSave(next);
    setSaved({ save: next, persistent: ok });
  }, []);

  const load = useCallback(() => {
    setScreen("loading");
    loadAssets(setProgress, saveRef.current.language).then(() => {
      const s = saveRef.current, unread = s.news < NEWS;
      if (invited()) return void enter.current(invited());
      if (unread) keep({ ...s, news: NEWS });
      setScreen(unread ? "news" : "menu");
    }, () => setScreen("failed"));
  }, []);
  useEffect(load, [load]);

  const showResult = useCallback(() => {
    const table = forecast.current?.finish();
    if (table) setResult((r) => r && { ...r, table });
    setScreen("over");
    setDim(false);
  }, []);

  /** Money and distance are still to be written down for this trip. */
  const owed = useRef(false);
  const bank = useCallback(() => {
    const t = trip.current;
    if (!t || !owed.current) return;
    owed.current = false;
    keep(settleTrip(saveRef.current, crossed(t) ? { ...t, reached: t.reached + 1 } : t)); // stopped at the gate: that place was reached
  }, [keep]);
  const hold = (t: Trip) => { trip.current = t; race.current = t.race; ahead.current = null; };
  /** From one place to the next, in the dark between them. If its scenery will not come, wait: the trip is not lost. */
  const gate = useCallback(async (afresh = false) => {
    const t = trip.current!, place = placeOf(t.leg + 1), still = (q: Trip) => alive.current && trip.current === q;
    passing.current = true;
    setScreen("gate");
    const dark = new Promise((r) => setTimeout(r, GATE_MS));
    try { await Promise.race([fetchPlace(place, afresh), new Promise((_, late) => setTimeout(late, GATE_LATE))]); } catch { await dark; if (still(t)) setScreen("stuck"); return; }
    await dark;
    if (!still(t)) return;
    await usePlace(place);
    const n = nextLeg(t, ahead.current?.leg === t.leg + 1 ? ahead.current.map : undefined);
    hold(n);
    scene.current?.enter();
    // The first frames of a new road take longest. Get them over with unseen, until they run smoothly.
    for (let i = 0, smooth = 0, last = performance.now(); i < 12 && smooth < 2 && still(n); i++) {
      scene.current?.draw(n.race, 1);
      await new Promise((r) => { const t = setTimeout(r, 100); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r); }); }); // a hidden page has no frames
      const t = performance.now();
      smooth = t - last < 25 ? smooth + 1 : 0;
      last = t;
    }
    if (!still(n)) return;
    passing.current = false;
    setHud(readHud(n.race, saveRef.current.language, n));
    setOpening(true);
    const here = focused.current && document.hasFocus() && !document.hidden && !away.current;
    away.current = false;
    setScreen(here ? "racing" : "paused");
  }, []);

  // Engine lifetime: everything started here is stopped when the window closes.
  useEffect(() => {
    const el = root.current!;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sc = (scene.current = createScene(canvas.current!, { reducedMotion }));
    const kb = (keys.current = createKeyboard(el, () => riding(now.current)));
    const au = (audio.current = createAudio());
    au.setSound(saveRef.current.sound);
    au.setLanguage(saveRef.current.language);
    sc.setLanguage(saveRef.current.language);
    alive.current = true;
    let quality = 1, after = 0, bars = 0, turn = 0;

    const fit = () => {
      sc.resize(el.clientWidth, el.clientHeight, Math.min(window.devicePixelRatio || 1, 1.5) * quality);
      if (race.current) sc.draw(race.current, 1);
    };
    const lp = (loop.current = createLoop({
      step() {
        if (passing.current || !race.current) return;
        const s = race.current, t = trip.current, p = shared.current;
        if (p) {
          const me = s.riders[0], live = p.step(now.current === "racing" && !ending.current ? kb.read(!!me.weapon) : null);
          if (live) { sc.notice(s); au.update(s); if (s.tick % 6 === 0) setHud(readHud(s, saveRef.current.language, null, p.names)); }
          const next: Word = client.current?.view.away ? "away" : p.waiting ? "ready" : me.mode === "finished" ? "home" : me.mode === "wrecked" || me.mode === "busted" ? `back ${Math.max(1, Math.ceil((BACK_AFTER - me.modeTicks) / TICKS))}` : null;
          if (next !== said.current) setWord((said.current = next));
          return;
        }
        step(s, { player: kb.read(!!s.riders[0].weapon) });
        sc.notice(s);
        const home = s.riders[0].mode === "finished";
        if (s.tick % 6 === 0 && s.phase !== "over") setHud(readHud(s, saveRef.current.language, t));
        if (t && s.tick % 30 === 0 && !ahead.current && s.riders[0].z > s.map.length * 0.4) {
          const next = (ahead.current = { leg: t.leg + 1 } as { leg: number; map?: MapDef });
          fetchPlace(placeOf(next.leg)).catch(() => {}); // asked for again at the gate
          (window.requestIdleCallback ?? setTimeout)(() => { if (ahead.current === next) next.map = aheadMap(t); });
        }
        after = s.phase === "over" ? after + 1 : 0;
        au.update(s);
        if (t && crossed(t)) { after = 0; void gate(); return; }
        if (after > 1 && home) forecast.current?.advance(24);
        if (after === FAREWELL - DIM) setDim(true);
        if (after === FAREWELL) showResult();
        // Bank the result at the line; only the results screen waits.
        if (after !== 1) return;
        owed.current = false;
        const before = saveRef.current, next = t ? settleTrip(before, t) : settle(before, s), done = t ? readTrip(t, before, next) : readResult(s, before, next);
        keep(next);
        setResult(done);
        new Image().src = endingArt(done.outcome, done.place, done.edge, done.turn); // on its way before the fade ends
        forecast.current = home ? createForecast(s) : null;
        setHud(null); // nothing left to steer: clear the view
        if (t) track("game_trip_ended", { place: s.map.id, outcome: done.outcome, metres: done.trip!.m, places: t.reached });
        else if (done.outcome === "busted") track("game_busted", { map: s.map.id });
        else track("game_race_finished", { map: s.map.id, outcome: done.outcome, position: position(s, "player"), seconds: raceSeconds(s) });
      },
      draw(alpha) {
        const s = race.current;
        if (!s) return;
        sc.draw(s, alpha);
        // One glass a frame, turn about.
        turn ^= 1;
        const glass = s.riders[0].mode === "riding" ? el.querySelectorAll<HTMLCanvasElement>(".sr-glass")[turn] : undefined;
        if (glass) paintMirror(glass, s, turn ? 1 : -1);
        // The bars follow every frame; the rest of the dashboard can update less often.
        bars += (s.riders[0].lean - bars) * 0.3;
        el.querySelector<HTMLElement>(".sr-bars")?.style.setProperty("transform", `rotate(${(bars * 4.5).toFixed(2)}deg)`);
      },
      onSlow() { if (quality > 0.5) { quality = Math.max(0.5, quality * 0.75); fit(); } },
    }));
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    // The page may never come back from here; if it does, the trip goes on and is written down when it ends.
    let kept: Save | null = null;
    const gone = () => { if (trip.current && owed.current) { kept = saveRef.current; bank(); } };
    const back = (e: PageTransitionEvent) => { if (e.persisted && kept) { keep(kept); owed.current = true; } kept = null; };
    window.addEventListener("pagehide", gone);
    window.addEventListener("pageshow", back);
    return () => { bank(); window.removeEventListener("pagehide", gone); window.removeEventListener("pageshow", back); client.current?.dispose(); client.current = shared.current = null; setMyLook("player"); lp.stop(); kb.dispose(); ro.disconnect(); sc.dispose(); au.dispose(); race.current = trip.current = null; passing.current = away.current = false; alive.current = false; };
  }, [keep, showResult, gate, bank]);

  const pause = useCallback(() => {
    keys.current?.clear();
    if (now.current === "gate") away.current = true; // paused as soon as it is through
    if (now.current !== "racing" || passing.current) return;
    if (shared.current) { if (!ending.current) setScreen("paused"); }
    else if (race.current?.phase === "over") showResult(); else setScreen("paused");
  }, [showResult]);

  /** Put the keyboard where it is useful: the bike while riding, otherwise the main button. */
  const takeFocus = useCallback(() => {
    const el = root.current;
    if (!el || !focused.current || document.querySelector(".search-overlay")) return;
    const busy = riding(now.current) || now.current === "loading";
    (busy ? el : el.querySelector<HTMLElement>("[data-first]") ?? el.querySelector<HTMLElement>(".sr-btn.hot") ?? el).focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    // Together, the race goes on behind the menus.
    if (screen === "racing" || (shared.current && (screen === "paused" || screen === "settings"))) { loop.current?.start(); audio.current?.resume(); }
    takeFocus();
    return () => { loop.current?.stop(); audio.current?.pause(); };
  }, [screen, takeFocus]);

  // The room's screens change under one roof: hand on the keyboard when nothing there has it any more.
  const part = screen === "online" && view ? `${view.where} ${!!view.table} ${!!view.room?.racing}` : "";
  useEffect(() => { const on = document.activeElement; if (part && (on === root.current || on === document.body)) takeFocus(); }, [part, takeFocus]);

  // Thumbs on the glass bring up the touch controls; riding by key puts them away.
  useEffect(() => { if (keys.current) keys.current.pad.auto = touch; }, [touch]);

  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else root.current?.requestFullscreen?.().catch(() => {});
  }, []);

  // Pause whenever the player's attention goes elsewhere.
  useEffect(() => {
    if (active) return takeFocus();
    pause();
    // A background window must not keep the keyboard.
    const on = document.activeElement;
    if (on instanceof HTMLElement && root.current?.contains(on)) on.blur();
  }, [active, pause, takeFocus]);
  useEffect(() => {
    const el = root.current!;
    // No related target means a focused button was just removed, not that attention moved.
    const out = (e: FocusEvent) => { if (e.relatedTarget && !el.contains(e.relatedTarget as Node)) pause(); };
    const hide = () => { if (document.hidden) pause(); };
    /** Off the road, arrows move between the buttons and Enter presses one, whatever has the keyboard. */
    const menuKey = (e: KeyboardEvent) => {
      const busy = riding(now.current), press = e.key === "Enter" || e.key === " ", way = wayOf(e);
      if (busy && way) setTouch(false);
      if (busy || e.ctrlKey || e.metaKey || e.altKey || (!press && !way)) return;
      const all = [...el.querySelectorAll<HTMLElement>("button:not(.sr-corner)")].filter((b) => b.offsetParent), on = document.activeElement as HTMLElement, at = all.indexOf(on);
      const main = el.querySelector<HTMLElement>("[data-first]") ?? el.querySelector<HTMLElement>(".sr-btn.hot");
      if (press) {
        const early = now.current === "over" && performance.now() - shown.current < HANDS_OFF;
        if (e.repeat || early) return e.preventDefault();
        if (on !== el && el.contains(on)) return; // the button does it itself
        e.preventDefault();
        return el.querySelector<HTMLElement>(".sr-btn.hot")?.click();
      }
      e.preventDefault();
      const to = at < 0 ? main : all[nextFocus(all.map((b) => { const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }), at, way!)];
      to?.focus();
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.key !== "Escape") return; // someone is typing
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") return void setTimeout(pause); // once search is open
      if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); return fullscreen(); }
      if (e.key !== "Escape" || (now.current !== "racing" && now.current !== "gate" && now.current !== "choose" && now.current !== "paused" && now.current !== "over" && now.current !== "settings" && now.current !== "maps" && now.current !== "records" && now.current !== "news" && now.current !== "online")) return menuKey(e);
      e.preventDefault();
      e.stopPropagation();
      if (now.current === "online") { if (client.current?.view.where !== "room") goHome.current(); return; } // leaving friends takes a press on the button
      if (now.current === "racing" || now.current === "gate") pause();
      else if (now.current === "settings") setScreen(back.current);
      else setScreen(now.current === "paused" ? "racing" : now.current === "maps" ? "choose" : "menu");
    };
    // A click on bare desktop or title bar leaves the keyboard with nobody: take it back, first press included.
    const stray = (e: KeyboardEvent) => {
      if (e.target !== document.body || !focused.current || document.querySelector(".search-overlay")) return;
      takeFocus();
      if (el.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, code: e.code, repeat: e.repeat, ctrlKey: e.ctrlKey, metaKey: e.metaKey, altKey: e.altKey, shiftKey: e.shiftKey, bubbles: true, cancelable: true }))) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const thumb = (e: PointerEvent) => { if (e.pointerType === "touch") setTouch(true); };
    el.addEventListener("pointerdown", thumb, true);
    window.addEventListener("keydown", stray, true);
    el.addEventListener("focusout", out);
    el.addEventListener("keydown", key);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hide);
    return () => { el.removeEventListener("pointerdown", thumb, true); window.removeEventListener("keydown", stray, true); el.removeEventListener("focusout", out); el.removeEventListener("keydown", key); window.removeEventListener("blur", pause); document.removeEventListener("visibilitychange", hide); };
  }, [pause, fullscreen, takeFocus]);

  useEffect(() => {
    let was = false;
    const change = () => {
      const on = document.fullscreenElement === root.current;
      setFull(on);
      if (was && !on) pause(); // Esc leaves full screen before the game hears it
      was = on;
      takeFocus();
    };
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, [pause, takeFocus]);

  /** Ends what is shared on this screen; the room itself may go on. The race goes with it at once: left behind for even a frame, it would be settled as a solo one. */
  const letGo = useCallback(() => { if (shared.current) race.current = null; shared.current = null; ending.current = false; said.current = null; setWord(null); setMyLook("player"); scene.current?.setNames({}); setHud(null); setDim(false); }, []);
  const goHome = useRef(() => {});
  goHome.current = () => { client.current?.leave(); letGo(); race.current = null; code.current = null; setScreen("choose"); };
  const onView = useCallback((v: View) => {
    setView(v);
    if (window.location.pathname.startsWith("/sadak-raja")) window.history.replaceState(window.history.state, "", v.room ? `?room=${v.room.code}` : v.where === "out" ? window.location.pathname : window.location.href);
    // The race is over for this browser if its room is gone, or has stopped racing without a word.
    if (shared.current && !ending.current && (v.where !== "room" || (!v.away && v.room && !v.room.racing))) { letGo(); setScreen("online"); }
  }, [letGo]);
  const onRace = useCallback((m: Extract<ToBrowser, { t: "begin" | "state" | "end" }>) => {
    const p = shared.current;
    if (m.t === "state") p?.receive(m);
    else if (m.t === "begin") { if (p && p.setup.seed === m.setup.seed && !ending.current) p.again(); else void setOff.current(m); }
    else if (p) {
      ending.current = true;
      setTimeout(() => { if (shared.current === p) setDim(true); }, AT_THE_LINE - 550);
      setTimeout(() => { if (shared.current !== p) return; letGo(); setScreen("online"); }, AT_THE_LINE);
    }
  }, [letGo]);
  const enter = useRef(async (_: string | null) => {});
  /** To the room a link names, or to the door. */
  enter.current = async (to) => {
    leave();
    code.current = to;
    setUnlinked(false);
    setScreen("online");
    try { mod.current ??= await import("./Room"); } catch { if (alive.current) setUnlinked(true); return; }
    if (!alive.current) return;
    client.current ??= mod.current.connect({ onView, onRace });
    const me = mod.current.readMe();
    setView(client.current.view);
    if (to && me.name) client.current.open(to, me.name, me.look);
  };
  /** A race together begins. The server waits for everyone a while, and rides for whoever is late. */
  const setOff = useRef(async (_: Begin) => {});
  setOff.current = async (m) => {
    letGo();
    const p = (shared.current = mod.current!.createPlay(m, (n, keys) => client.current?.send({ t: "input", n, keys }))), mine = () => alive.current && shared.current === p, map = p.state.map;
    client.current?.seen();
    race.current = null;
    audio.current?.resume();
    setScreen("place");
    setProgress(0.15);
    try { await loadPlace(map.id); } catch { if (mine()) { client.current?.leave(); letGo(); setScreen("failed"); } return; }
    const trial = createRace({ map, seed: 1, playerBike: BIKES.commuter });
    for (let i = 0; i < 3 && mine(); i++) { scene.current?.draw(trial, 1); await new Promise((r) => setTimeout(r, 30)); }
    if (!mine()) return;
    setProgress(1);
    race.current = p.state;
    setMyLook(p.look);
    passing.current = away.current = false;
    scene.current?.reset();
    scene.current?.setNames(p.names);
    setOpening(true);
    setHud(readHud(p.state, saveRef.current.language, null, p.names));
    track("game_online_race_started", { map: map.id, people: m.setup.people.length });
    setScreen(focused.current && document.hasFocus() && !document.hidden ? "racing" : "paused");
  };

  const endless = useRef(false);
  /** Leaving a trip halfway still counts how far it went. */
  const leave = () => { bank(); trip.current = null; passing.current = false; };
  const play = async (forever = false) => {
    leave();
    endless.current = forever;
    audio.current?.resume(); // the click that lets the browser play sound
    if (handheld() && document.fullscreenEnabled && !document.fullscreenElement) // a phone turns on its side where it can
      root.current?.requestFullscreen({ navigationUI: "hide" }).then(() => (screen_() as { lock?: (o: string) => Promise<void> })?.lock?.("landscape")).catch(() => {});
    setScreen("place");
    setProgress(0.15);
    const hold = new Promise((r) => setTimeout(r, PLACE_MS));
    const seed = Date.now() | 0, map = forever ? startTrip(seed, BIKES.commuter).race.map : mapById(saveRef.current.map);
    try { await loadPlace(map.id); } catch { if (alive.current) setScreen("failed"); return; }
    // The very first frames take a second to paint. Get that over with behind the picture.
    const trial = createRace({ map, seed: 1, playerBike: BIKES.commuter });
    for (let i = 0; i < 3 && alive.current; i++) {
      scene.current?.draw(trial, 1);
      await new Promise((r) => setTimeout(r, 30));
    }
    if (alive.current) setProgress(1);
    await hold;
    if (!alive.current) return;
    begin(seed);
  };
  const begin = (seed = Date.now() | 0) => {
    passing.current = away.current = false;
    if (endless.current) { hold(startTrip(seed, BIKES.commuter)); owed.current = true; }
    else race.current = createRace({ map: mapById(saveRef.current.map), seed, playerBike: BIKES.commuter, level: saveRef.current.level });
    scene.current?.reset();
    setDim(false);
    setOpening(true);
    setHud(readHud(race.current!, saveRef.current.language, trip.current));
    if (trip.current) track("game_trip_started"); else track("game_race_started", { map: race.current!.map.id, level: saveRef.current.level });
    setScreen(focused.current && document.hasFocus() ? "racing" : "paused");
  };
  const change = (part: Partial<Save>) => {
    const next = { ...save, ...part };
    audio.current?.setSound(next.sound);
    audio.current?.setLanguage(next.language);
    scene.current?.setLanguage(next.language);
    if (race.current) { scene.current?.draw(race.current, 1); setHud(readHud(race.current, next.language, trip.current, shared.current?.names)); }
    keep(next);
  };
  const settings = (from: typeof back.current) => { back.current = from; setScreen("settings"); };

  const t = TEXT[save.language];
  return (
    <Lang.Provider value={save.language}>
    <div className="sadak" lang={save.language} ref={root} tabIndex={-1} data-state={screen} data-touch={touch || undefined} data-handheld={handheld() || undefined}>
      <canvas ref={canvas} aria-label={t.raceView} />
      {hud && (screen === "racing" || screen === "gate" || screen === "paused") && <Hud d={hud} />}
      {touch && (screen === "racing" || screen === "gate") && !dim && hud && <Touch keys={() => keys.current} onPause={pause} />}
      {opening && <div className="sr-curtain open" onAnimationEnd={() => setOpening(false)} />}
      {dim && screen === "racing" && <div className="sr-curtain" />}
      {(screen === "gate" || screen === "stuck") && <div className={screen === "stuck" ? "sr-curtain shut" : "sr-curtain"} />}
      {screen === "stuck" && <Sheet title={t.failed}><div className="sr-actions"><button className="sr-btn hot" onClick={() => gate(true)}>{t.retry}</button><button className="sr-btn" onClick={() => { leave(); setScreen("menu"); }}>{t.quit}</button></div></Sheet>}
      {screen === "loading" && <Loading progress={progress} />}
      {screen === "failed" && <Sheet title={t.failed}><button className="sr-btn hot" onClick={load}>{t.retry}</button></Sheet>}
      {screen === "news" && <News onClose={() => setScreen("menu")} />}
      {screen === "menu" && <Menu save={save} persistent={persistent} onPlay={() => setScreen("choose")} onRecords={() => setScreen("records")} onSettings={() => settings("menu")} onLanguage={(language) => change({ language })} />}
      {screen === "choose" && <Choose save={save} onEndless={() => play(true)} onLevels={() => setScreen("maps")} onFriends={() => enter.current(null)} onBack={() => setScreen("menu")} />}
      {screen === "online" && (mod.current && client.current && view ? <mod.current.Room view={view} client={client.current} code={code.current} onBack={() => goHome.current()} /> : unlinked ? <Sheet title={t.online.lost}><p>{t.online.lostWhy}</p><div className="sr-actions"><button className="sr-btn hot" onClick={() => enter.current(code.current)}>{t.retry}</button><button className="sr-btn" onClick={() => goHome.current()}>{t.back}</button></div></Sheet> : <Loading progress={0.5} />)}
      {word && (screen === "racing" || screen === "paused") && <Note>{word === "ready" ? t.online.ready : word === "home" ? t.online.home : word === "away" ? t.online.away : `${t.online.back} ${digits(save.language, word.slice(5))}`}</Note>}
      {screen === "maps" && <Maps save={save} onPick={(map) => change({ map })} onLevel={(level) => change({ level })} onRide={() => play()} onBack={() => setScreen("choose")} />}
      {screen === "records" && <Records save={save} onLevel={(level) => change({ level })} onBack={() => setScreen("menu")} />}
      {screen === "settings" && <Settings save={save} persistent={persistent} midRace={back.current === "paused"} onChange={change} onBack={() => setScreen(back.current)} />}
      {screen === "place" && <PlaceLoading map={shared.current?.state.map ?? mapById(endless.current ? placeOf(1) : save.map)} art={shared.current ? mod.current?.START_ART : undefined} progress={progress} />}
      {screen === "paused" && <Paused onResume={() => setScreen("racing")} onRestart={shared.current ? undefined : () => (endless.current ? play(true) : begin())} onSettings={() => settings("paused")} onQuit={() => { if (shared.current) return goHome.current(); leave(); setScreen("menu"); }} />}
      {screen === "over" && result && <Results r={result} save={save} persistent={persistent} onAgain={() => (endless.current ? play(true) : begin())} onMaps={() => setScreen("maps")} onMenu={() => setScreen("menu")} />}
      {document.fullscreenEnabled && <button className="sr-corner" onMouseDown={(e) => e.preventDefault()} onClick={fullscreen} aria-label={full ? t.exitFullScreen : t.fullScreen} title={full ? t.exitFullScreen : t.fullScreen}>{full ? "✕" : "⛶"}</button>}
    </div>
    </Lang.Provider>
  );
}
