import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";
import "./game.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { BIKES } from "../data/bikes";
import { mapById } from "../data/maps";
import { createKeyboard } from "../input/keyboard";
import { createAudio } from "../audio/audio";
import { loadAssets, loadPlace } from "../load";
import { createLoop } from "../loop";
import { createScene, type Scene } from "../render/scene";
import { loadSave, raceSeconds, settle, writeSave, type Save } from "../save";
import { OUTRO } from "../render/outro";
import { createRace, position, step } from "../sim/race";
import { createForecast } from "../sim/standings";
import type { RaceState } from "../sim/types";
import { Hud } from "./Hud";
import { readHud, type HudData } from "./readHud";
import { paintMirror } from "../render/mirror";
import { Loading, PlaceLoading } from "./Loading";
import { Maps } from "./Maps";
import { Menu } from "./Menu";
import { Paused, Sheet } from "./Overlays";
import { nextFocus, wayOf } from "./nav";
import { Records } from "./Records";
import { Settings } from "./Settings";
import { handheld, Touch } from "./Touch";
import { Lang } from "./lang";
import { TEXT } from "../text";
import { endingArt, readResult, Results, type Result } from "./Results";
import { track } from "../../analytics";

/** The browser's own, not the game's. */
const screen_ = () => window.screen?.orientation as unknown;
type Screen = "loading" | "failed" | "menu" | "maps" | "records" | "settings" | "place" | "racing" | "paused" | "over";
const FAREWELL = OUTRO + 20; // ticks before the results, while the camera pulls back
const DIM = 34; // of those, how many the picture takes to fade out
const HANDS_OFF = 350; // ms before a key can press anything on the results, as fists are still flying
const PLACE_MS = 1300; // long enough to enjoy the painting

export default function Game({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [hud, setHud] = useState<HudData | null>(null);
  const race = useRef<RaceState | null>(null), scene = useRef<Scene | null>(null);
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
    loadAssets(setProgress, saveRef.current.language).then(() => setScreen("menu"), () => setScreen("failed"));
  }, []);
  useEffect(load, [load]);

  const showResult = useCallback(() => {
    const table = forecast.current?.finish();
    if (table) setResult((r) => r && { ...r, table });
    setScreen("over");
    setDim(false);
  }, []);

  // Engine lifetime: everything started here is stopped when the window closes.
  useEffect(() => {
    const el = root.current!;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sc = (scene.current = createScene(canvas.current!, { reducedMotion }));
    const kb = (keys.current = createKeyboard(el, () => now.current === "racing" || now.current === "place"));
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
        const s = race.current!;
        step(s, { player: kb.read(!!s.riders[0].weapon) });
        sc.notice(s);
        const home = s.riders[0].mode === "finished";
        if (s.tick % 6 === 0 && s.phase !== "over") setHud(readHud(s, saveRef.current.language));
        after = s.phase === "over" ? after + 1 : 0;
        au.update(s);
        if (after > 1 && home) forecast.current?.advance(24);
        if (after === FAREWELL - DIM) setDim(true);
        if (after === FAREWELL) showResult();
        // Bank the result at the line; only the results screen waits.
        if (after !== 1) return;
        const before = saveRef.current, next = settle(before, s), done = readResult(s, before, next);
        keep(next);
        setResult(done);
        new Image().src = endingArt(done.outcome, done.place, done.edge, done.turn); // on its way before the fade ends
        forecast.current = home ? createForecast(s) : null;
        setHud(null); // nothing left to steer: clear the view
        if (done.outcome === "busted") track("game_busted", { map: s.map.id });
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
    return () => { lp.stop(); kb.dispose(); ro.disconnect(); sc.dispose(); au.dispose(); race.current = null; alive.current = false; };
  }, [keep, showResult]);

  const pause = useCallback(() => {
    keys.current?.clear();
    if (now.current !== "racing") return;
    if (race.current?.phase === "over") showResult(); else setScreen("paused");
  }, [showResult]);

  /** Put the keyboard where it is useful: the bike while riding, otherwise the main button. */
  const takeFocus = useCallback(() => {
    const el = root.current;
    if (!el || !focused.current || document.querySelector(".search-overlay")) return;
    const riding = now.current === "racing" || now.current === "place" || now.current === "loading";
    (riding ? el : el.querySelector<HTMLElement>("[data-first]") ?? el.querySelector<HTMLElement>(".sr-btn.hot") ?? el).focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (screen === "racing") { loop.current?.start(); audio.current?.resume(); }
    takeFocus();
    return () => { loop.current?.stop(); audio.current?.pause(); };
  }, [screen, takeFocus]);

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
      const riding = now.current === "racing" || now.current === "place", press = e.key === "Enter" || e.key === " ", way = wayOf(e);
      if (riding && way) setTouch(false);
      if (riding || e.ctrlKey || e.metaKey || e.altKey || (!press && !way)) return;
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") return void setTimeout(pause); // once search is open
      if (e.code === "KeyF" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) { e.preventDefault(); return fullscreen(); }
      if (e.key !== "Escape" || (now.current !== "racing" && now.current !== "paused" && now.current !== "over" && now.current !== "settings" && now.current !== "maps" && now.current !== "records")) return menuKey(e);
      e.preventDefault();
      e.stopPropagation();
      if (now.current === "racing") pause();
      else if (now.current === "settings") setScreen(back.current);
      else setScreen(now.current === "paused" ? "racing" : "menu");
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

  const play = async () => {
    audio.current?.resume(); // the click that lets the browser play sound
    if (handheld() && document.fullscreenEnabled && !document.fullscreenElement) // a phone turns on its side where it can
      root.current?.requestFullscreen({ navigationUI: "hide" }).then(() => (screen_() as { lock?: (o: string) => Promise<void> })?.lock?.("landscape")).catch(() => {});
    setScreen("place");
    setProgress(0.15);
    const hold = new Promise((r) => setTimeout(r, PLACE_MS));
    const map = mapById(saveRef.current.map);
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
    begin();
  };
  const begin = () => {
    race.current = createRace({ map: mapById(saveRef.current.map), seed: Date.now() | 0, playerBike: BIKES.commuter, level: saveRef.current.level });
    scene.current?.reset();
    setDim(false);
    setOpening(true);
    setHud(readHud(race.current, saveRef.current.language));
    track("game_race_started", { map: race.current.map.id, level: saveRef.current.level });
    setScreen(focused.current && document.hasFocus() ? "racing" : "paused");
  };
  const change = (part: Partial<Save>) => {
    const next = { ...save, ...part };
    audio.current?.setSound(next.sound);
    audio.current?.setLanguage(next.language);
    scene.current?.setLanguage(next.language);
    if (race.current) { scene.current?.draw(race.current, 1); setHud(readHud(race.current, next.language)); }
    keep(next);
  };
  const settings = (from: typeof back.current) => { back.current = from; setScreen("settings"); };

  const t = TEXT[save.language];
  return (
    <Lang.Provider value={save.language}>
    <div className="sadak" lang={save.language} ref={root} tabIndex={-1} data-state={screen} data-touch={touch || undefined} data-handheld={handheld() || undefined}>
      <canvas ref={canvas} aria-label={t.raceView} />
      {hud && (screen === "racing" || screen === "paused") && <Hud d={hud} />}
      {touch && screen === "racing" && !dim && hud && <Touch keys={() => keys.current} onPause={pause} />}
      {opening && <div className="sr-curtain open" onAnimationEnd={() => setOpening(false)} />}
      {dim && screen === "racing" && <div className="sr-curtain" />}
      {screen === "loading" && <Loading progress={progress} />}
      {screen === "failed" && <Sheet title={t.failed}><button className="sr-btn hot" onClick={load}>{t.retry}</button></Sheet>}
      {screen === "menu" && <Menu save={save} persistent={persistent} onPlay={() => setScreen("maps")} onRecords={() => setScreen("records")} onSettings={() => settings("menu")} onLanguage={(language) => change({ language })} />}
      {screen === "maps" && <Maps save={save} onPick={(map) => change({ map })} onLevel={(level) => change({ level })} onRide={play} onBack={() => setScreen("menu")} />}
      {screen === "records" && <Records save={save} onLevel={(level) => change({ level })} onBack={() => setScreen("menu")} />}
      {screen === "settings" && <Settings save={save} persistent={persistent} midRace={back.current === "paused"} onChange={change} onBack={() => setScreen(back.current)} />}
      {screen === "place" && <PlaceLoading map={mapById(save.map)} progress={progress} />}
      {screen === "paused" && <Paused onResume={() => setScreen("racing")} onRestart={begin} onSettings={() => settings("paused")} onQuit={() => setScreen("menu")} />}
      {screen === "over" && result && <Results r={result} save={save} persistent={persistent} onAgain={begin} onMaps={() => setScreen("maps")} onMenu={() => setScreen("menu")} />}
      {document.fullscreenEnabled && <button className="sr-corner" onMouseDown={(e) => e.preventDefault()} onClick={fullscreen} aria-label={full ? t.exitFullScreen : t.fullScreen} title={full ? t.exitFullScreen : t.fullScreen}>{full ? "✕" : "⛶"}</button>}
    </div>
    </Lang.Provider>
  );
}
