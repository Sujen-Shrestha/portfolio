import "@fontsource/yatra-one/devanagari.css";
import "@fontsource/yatra-one/latin.css";
import "./game.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { BIKES } from "../data/bikes";
import { POKHARA } from "../data/pokhara";
import { createKeyboard } from "../input/keyboard";
import { loadAssets } from "../load";
import { createLoop } from "../loop";
import { createScene, type Scene } from "../render/scene";
import { createRace, step } from "../sim/race";
import type { RaceState } from "../sim/types";
import { Hud, readHud, type HudData } from "./Hud";
import { Controls, Paused, Sheet } from "./Overlays";

type Screen = "loading" | "failed" | "menu" | "racing" | "paused" | "over";
const LINGER = 110; // ticks of aftermath before the results

export default function Game({ active }: { active: boolean }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const [screen, setScreen] = useState<Screen>("loading");
  const [hud, setHud] = useState<HudData | null>(null);
  const race = useRef<RaceState | null>(null), scene = useRef<Scene | null>(null);
  const keys = useRef<ReturnType<typeof createKeyboard> | null>(null);
  const loop = useRef<ReturnType<typeof createLoop> | null>(null);
  const now = useRef(screen);
  now.current = screen;

  const load = useCallback(() => {
    setScreen("loading");
    loadAssets(() => {}).then(() => setScreen("menu"), () => setScreen("failed"));
  }, []);
  useEffect(load, [load]);

  // Engine lifetime: everything started here is stopped when the window closes.
  useEffect(() => {
    const el = root.current!;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sc = (scene.current = createScene(canvas.current!, { reducedMotion }));
    const kb = (keys.current = createKeyboard(el));
    let quality = 1, after = 0;

    const fit = () => {
      sc.resize(el.clientWidth, el.clientHeight, Math.min(window.devicePixelRatio || 1, 1.5) * quality);
      if (race.current) sc.draw(race.current, 1);
    };
    const lp = (loop.current = createLoop({
      step() {
        const s = race.current!;
        step(s, { player: kb.read() });
        sc.notice(s);
        if (s.tick % 6 === 0) setHud(readHud(s));
        after = s.phase === "over" ? after + 1 : 0;
        if (after > LINGER) setScreen("over");
      },
      draw(alpha) { if (race.current) sc.draw(race.current, alpha); },
      onSlow() { if (quality > 0.5) { quality = Math.max(0.5, quality * 0.75); fit(); } },
    }));
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => { lp.stop(); kb.dispose(); ro.disconnect(); sc.dispose(); race.current = null; };
  }, []);

  const pause = useCallback(() => { keys.current?.clear(); if (now.current === "racing") setScreen("paused"); }, []);

  useEffect(() => {
    if (screen === "racing") { loop.current?.start(); root.current?.focus({ preventScroll: true }); }
    return () => loop.current?.stop();
  }, [screen]);

  // Pause whenever the player's attention goes elsewhere.
  useEffect(() => { if (!active) pause(); else if (now.current === "racing" || now.current === "menu") root.current?.focus({ preventScroll: true }); }, [active, pause]);
  useEffect(() => {
    const el = root.current!;
    // No related target means a focused button was just removed, not that attention moved.
    const out = (e: FocusEvent) => { if (e.relatedTarget && !el.contains(e.relatedTarget as Node)) pause(); };
    const hide = () => { if (document.hidden) pause(); };
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") return pause();
      if (e.key !== "Escape" || (now.current !== "racing" && now.current !== "paused" && now.current !== "over")) return;
      e.preventDefault();
      e.stopPropagation();
      if (now.current === "racing") pause();
      else setScreen(now.current === "paused" ? "racing" : "menu");
    };
    el.addEventListener("focusout", out);
    el.addEventListener("keydown", key);
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", hide);
    return () => { el.removeEventListener("focusout", out); el.removeEventListener("keydown", key); window.removeEventListener("blur", pause); document.removeEventListener("visibilitychange", hide); };
  }, [pause]);

  const play = () => {
    race.current = createRace({ map: POKHARA, seed: Date.now() | 0, playerBike: BIKES.commuter });
    setHud(readHud(race.current));
    setScreen("racing");
  };
  const fullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else root.current?.requestFullscreen?.().catch(() => {}); };

  return (
    <div className="sadak" ref={root} tabIndex={-1} data-state={screen}>
      <canvas ref={canvas} aria-label="Race view" />
      {hud && (screen === "racing" || screen === "paused") && <Hud d={hud} />}
      {screen === "racing" && <button className="sr-corner" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={fullscreen} aria-label="Full screen" title="Full screen">⛶</button>}
      {screen === "loading" && <Sheet title="Loading" nepali="सडक राजा"><p>Warming up the engines…</p></Sheet>}
      {screen === "failed" && <Sheet title="Couldn't load the game art" nepali="ओहो!"><button className="sr-btn hot" onClick={load}>Retry</button></Sheet>}
      {screen === "menu" && <Sheet title="Sadak Raja" nepali="सडक राजा"><button className="sr-btn hot" onClick={play}>Play</button><Controls /></Sheet>}
      {screen === "paused" && <Paused onResume={() => setScreen("racing")} onRestart={play} onQuit={() => setScreen("menu")} />}
      {screen === "over" && <Sheet title="Race over" nepali="समाप्त"><button className="sr-btn hot" onClick={play} autoFocus>Race again</button></Sheet>}
    </div>
  );
}
