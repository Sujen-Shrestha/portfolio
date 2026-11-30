import { useSyncExternalStore } from "react";
import { careerCommits, type Commit } from "../data/commits";

export type SideView = "explorer" | "search" | "scm" | "debug" | "extensions";
export type PanelTab = "problems" | "output" | "debug" | "terminal" | "ports";
export type TabKind = "file" | "welcome" | "preview" | "extension" | "diff" | "settings" | "shortcuts";
export type Tab = { id: string; kind: TabKind; title: string; path?: string; extId?: string; pinned: boolean };
export type ToastAction = { label: string; run: () => void; primary?: boolean };
export type Toast = { id: number; severity: "info" | "warning" | "error"; message: string; source?: string; actions?: ToastAction[]; sticky?: boolean; at: number };
export type QuickMode = "files" | "commands" | "line" | "theme";

export type Settings = {
  theme: string;
  fontSize: number;
  minimap: boolean;
  wordWrap: boolean;
  stickyScroll: boolean;
  cursorBlinking: "blink" | "smooth" | "phase" | "expand" | "solid";
  fontLigatures: boolean;
  showWelcome: boolean;
};

export type Achievement = "openAbout" | "runMain" | "terminalHelp" | "changeTheme" | "easterEgg" | "search";

export type State = {
  settings: Settings;
  sideView: SideView;
  sidebarVisible: boolean;
  sidebarWidth: number;
  panelVisible: boolean;
  panelTab: PanelTab;
  panelHeight: number;
  panelMaximized: boolean;
  chatVisible: boolean;
  chatWidth: number;
  tabs: Tab[];
  activeTab: string | null;
  dirty: Record<string, boolean>;
  untitledCount: number;
  cursor: { line: number; col: number; selected: number };
  problems: { errors: number; warnings: number; infos: number };
  toasts: Toast[];
  notificationLog: Toast[];
  centerOpen: boolean;
  quick: { mode: QuickMode; value: string } | null;
  extState: Record<string, "enabled" | "disabled" | "uninstalled">;
  debug: { active: boolean; paused: boolean; line: number | null; step: number; vars: Record<string, string> };
  breakpoints: Record<string, number[]>;
  commits: Commit[];
  achievements: Partial<Record<Achievement, boolean>>;
  output: string[];
  debugConsole: { kind: "in" | "out" | "err"; text: string }[];
  modal: null | "about" | "close";
  liked: boolean;
  rainbow: boolean;
  mobileSidebar: boolean;
};

const defaultSettings: Settings = {
  theme: "dark-modern",
  fontSize: 14,
  minimap: true,
  wordWrap: false,
  stickyScroll: true,
  cursorBlinking: "smooth",
  fontLigatures: true,
  showWelcome: true,
};

const STORAGE_KEY = "sujen-portfolio:v1";

function load(): Partial<State> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

const saved = load();
const narrow = typeof window !== "undefined" && window.innerWidth < 900;

let state: State = {
  settings: { ...defaultSettings, ...(saved.settings || {}) },
  sideView: "explorer",
  sidebarVisible: !narrow,
  sidebarWidth: 260,
  panelVisible: true,
  panelTab: "terminal",
  panelHeight: narrow ? 200 : 260,
  panelMaximized: false,
  chatVisible: false,
  chatWidth: 340,
  tabs: [],
  activeTab: null,
  dirty: {},
  untitledCount: 0,
  cursor: { line: 1, col: 1, selected: 0 },
  problems: { errors: 0, warnings: 0, infos: 0 },
  toasts: [],
  notificationLog: [],
  centerOpen: false,
  quick: null,
  extState: saved.extState || {},
  debug: { active: false, paused: false, line: null, step: 0, vars: {} },
  breakpoints: saved.breakpoints && !Array.isArray(saved.breakpoints) ? saved.breakpoints : {},
  commits: careerCommits,
  achievements: saved.achievements || {},
  output: [],
  debugConsole: [],
  modal: null,
  liked: !!saved.liked,
  rainbow: false,
  mobileSidebar: false,
};

const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  listeners.forEach((l) => l());
  persist();
}

let persistTimer: number | undefined;
function persist() {
  clearTimeout(persistTimer);
  persistTimer = window.setTimeout(() => {
    try {
      const { settings, extState, achievements, breakpoints, liked } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ settings, extState, achievements, breakpoints, liked }));
    } catch {
      /* storage unavailable: settings just won't persist */
    }
  }, 300);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}
