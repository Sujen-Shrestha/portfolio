import { useCallback, useEffect, useRef, useState } from "react";
import { profile } from "../data/profile";
import { CLOSE_APP_MESSAGE } from "../session";
import { AppIcon } from "./AppIcon";
import { APPS, LEFT_ICONS, RIGHT_ICONS, type AppId, type LinkDef } from "./apps";
import { CalendarWidget, ClockWidget, useNow } from "./Widgets";
import Search from "./Search";
import { track } from "../analytics";
import { TOAST_EVENT, consoleHello, findEgg, listenForSecretKeys } from "./eggs";
import Window, { BAR_H, MIN_H, MIN_W, type WinState } from "./Window";

type Theme = "light" | "dark";
const THEME_KEY = "sujen-portfolio:theme";
const MENU: AppId[] = ["about", "experience", "projects", "guides", "contact"];
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch { /* storage blocked */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function useClock() {
  const now = useNow(15_000);
  return now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }) + "  " +
    now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

const isPhone = () => window.matchMedia("(max-width: 720px)").matches;

/** Where a new window goes: centred in the free area, cascading so stacked windows stay visible. */
function placeWindow(id: AppId, count: number, z: number): WinState {
  const vw = window.innerWidth, vh = window.innerHeight - BAR_H;
  const [pw, ph] = APPS[id].size;
  const w = Math.max(MIN_W, Math.min(pw, vw - 48));
  const h = Math.max(MIN_H, Math.min(ph, vh - 32));
  const step = (count % 6) * 28;
  const x = Math.max(12, Math.min((vw - w) / 2 + step - 40, vw - w - 12));
  const y = Math.max(12, Math.min((vh - h) / 2 + step - 30, vh - h - 12));
  return { id, x, y, w, h, z, min: false, max: isPhone() };
}

export default function Desktop() {
  const [wins, setWins] = useState<WinState[]>([]);
  const [focused, setFocused] = useState<AppId | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [args, setArgs] = useState<Partial<Record<AppId, string>>>({});
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [ribbit, setRibbit] = useState(false);
  const logoClicks = useRef<number[]>([]);
  const z = useRef(10);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  const clock = useClock();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#1d1f24" : "#eeefe9");
    try { localStorage.setItem(THEME_KEY, theme); } catch { /* fine */ }
  }, [theme]);

  const focus = useCallback((id: AppId) => {
    setFocused(id);
    setWins((ws) => {
      const top = Math.max(...ws.map((w) => w.z));
      return ws.map((w) => (w.id === id && w.z !== top ? { ...w, z: ++z.current } : w));
    });
  }, []);

  /** Show a window without counting it (the welcome window). */
  const show = useCallback((id: AppId, arg?: string) => {
    setArgs((a) => (a[id] === arg ? a : { ...a, [id]: arg }));
    setWins((ws) => {
      if (ws.some((w) => w.id === id)) return ws.map((w) => (w.id === id ? { ...w, min: false, z: ++z.current } : w));
      return [...ws, placeWindow(id, ws.length, ++z.current)];
    });
    setFocused(id);
  }, []);

  const open = useCallback((id: AppId, arg?: string) => {
    track("app_opened", { app: id, ...(arg ? { arg } : {}) });
    show(id, arg);
  }, [show]);

  const close = useCallback((id: AppId) => {
    setWins((ws) => ws.filter((w) => w.id !== id));
    setFocused((f) => (f === id ? null : f));
  }, []);

  const patch = (id: AppId, p: Partial<WinState>) => {
    setWins((ws) => ws.map((w) => (w.id === id ? { ...w, ...p } : w)));
    if (p.min) setFocused(null);
  };

  // Toasts from anywhere (eggs, search actions).
  useEffect(() => {
    let n = 0;
    const onToast = (e: Event) => {
      const id = ++n;
      setToasts((ts) => [...ts.slice(-2), { id, text: (e as CustomEvent<string>).detail }]);
      setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 4200);
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  // Search: Ctrl/Cmd+K anywhere, or "/" when not typing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearchOpen((o) => !o);
        track("search_opened", { via: e.key === "/" ? "slash" : "shortcut" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(listenForSecretKeys, []);
  useEffect(() => consoleHello(profile.email), []);

  // Click the frog five times in quick succession.
  const onLogoClick = () => {
    const now = Date.now();
    logoClicks.current = [...logoClicks.current.filter((t) => now - t < 2000), now];
    if (logoClicks.current.length >= 5) {
      logoClicks.current = [];
      setRibbit(true);
      setTimeout(() => setRibbit(false), 2200);
      findEgg("ribbit");
    } else if (logoClicks.current.length === 1) open("about");
  };

  // Welcome window on first load.
  // Coming back from full-screen VS Code, its window is already open.
  useEffect(() => {
    show("about");
    if (new URLSearchParams(location.search).get("open") !== "vscode") return;
    show("vscode");
    history.replaceState(null, "", location.pathname);
  }, [show]);

  // VS Code (in its iframe) asks to be closed via "Back to Desktop" / logout.
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === location.origin && e.data?.type === CLOSE_APP_MESSAGE && e.data.app === "vscode") close("vscode");
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [close]);

  // Taskbar chip: focus a background window, minimise the focused one, restore a minimised one.
  const toggleFromTaskbar = (w: WinState) => {
    if (w.min) open(w.id);
    else if (focused === w.id) patch(w.id, { min: true });
    else focus(w.id);
  };

  const renderIcon = (item: AppId | LinkDef) => {
    const isLink = typeof item !== "string";
    const key = isLink ? item.label : item;
    const label = isLink ? item.label : APPS[item].title;
    const icon = isLink ? item.icon : APPS[item].icon;
    const props = {
      className: `desk-icon ${selected === key ? "selected" : ""}`,
      onFocus: () => setSelected(key),
      children: (
        <>
          <AppIcon name={icon} size={52} />
          <span>{label}</span>
        </>
      ),
    };
    return (
      <li key={key}>
        {isLink ? (
          <a {...props} href={item.href} target="_blank" rel="noopener" aria-label={`${label} (opens in a new tab)`} />
        ) : (
          <button {...props} onClick={() => open(item)} />
        )}
      </li>
    );
  };

  return (
    <div className={`desktop ${dragging ? "dragging" : ""}`}>
      <header className="menubar">
        <button className={`brand ${ribbit ? "ribbit" : ""}`} onClick={onLogoClick} aria-label="About Sujen">
          <img className="logo" src="/avatar.png" alt="" width="28" height="28" />
          <span className="brand-name">{profile.name}</span>
          {ribbit && <span className="speech" role="status">Ribbit! 🐸</span>}
        </button>
        <nav className="menu" aria-label="Sections">
          {MENU.map((id) => <button key={id} onClick={() => open(id)}>{APPS[id].title}</button>)}
          <button onClick={() => open("vscode")}>VS Code</button>
        </nav>
        <button className="search-btn" onClick={() => { setSearchOpen(true); track("search_opened", { via: "button" }); }} aria-label="Search" aria-keyshortcuts="Control+K">
          <svg viewBox="0 0 24 24" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <span>Search…</span>
          <kbd>{isMac ? "⌘" : "Ctrl"} K</kbd>
        </button>
        <div className="menubar-right">
          <button
            className="icon-btn" onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} title="Toggle theme"
          >
            {theme === "dark" ? (
              <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
            )}
          </button>
          <span className="clock" aria-hidden>{clock}</span>
          <button className="btn primary small" onClick={() => open("contact")}>Hire me</button>
        </div>
      </header>

      <main className="desk" onPointerDown={(e) => e.target === e.currentTarget && (setSelected(null), setFocused(null))}>
        <ul className="icons left" aria-label="Documents">{LEFT_ICONS.map(renderIcon)}</ul>
        <ul className="icons right" aria-label="Apps">
          {RIGHT_ICONS.map(renderIcon)}
          <li className="spacer" aria-hidden />
          {renderIcon("trash")}
        </ul>

        <aside className="widgets" aria-label="Widgets">
          <ClockWidget />
          <CalendarWidget />
        </aside>

        <div className="wallpaper" aria-hidden>
          <span>{profile.name.split(" ")[0].toLowerCase()}<b>.</b>dev</span>
          <small>{profile.role} · {profile.location}</small>
        </div>

        {wins.map((w) => (
          <Window
            key={w.id}
            app={APPS[w.id]}
            win={w}
            focused={focused === w.id}
            onFocus={() => focused !== w.id && focus(w.id)}
            onChange={(p) => patch(w.id, p)}
            onClose={() => close(w.id)}
            onDragging={setDragging}
          >
            {APPS[w.id].render({ open, arg: args[w.id], theme, active: focused === w.id && !w.min })}
          </Window>
        ))}
      </main>

      {searchOpen && <Search onClose={() => setSearchOpen(false)} open={open} toggleTheme={toggleTheme} />}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}
      </div>

      {wins.length > 0 && (
        <nav className="taskbar" aria-label="Open windows">
          {wins.map((w) => (
            <button
              key={w.id}
              className={`${focused === w.id && !w.min ? "active" : ""} ${w.min ? "min" : ""}`}
              onClick={() => toggleFromTaskbar(w)}
              aria-pressed={focused === w.id && !w.min}
            >
              <AppIcon name={APPS[w.id].icon} size={18} />
              {APPS[w.id].title}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
