import { getState, setState, type Achievement, type PanelTab, type Settings, type SideView, type Tab, type Toast } from "./store";
import { baseName, fileByPath, runOutput } from "../data/files";
import { extensions } from "../data/extensions";
import { profile } from "../data/profile";
import * as ed from "../editor/monaco";
import { terminal } from "../shell/terminal";
import { themeById } from "../themes";

let toastSeq = 0;

export function notify(t: Omit<Toast, "id" | "at">, timeout = 10000) {
  const toast: Toast = { ...t, id: ++toastSeq, at: Date.now() };
  setState((s) => ({ toasts: [...s.toasts.slice(-2), toast], notificationLog: [toast, ...s.notificationLog].slice(0, 30) }));
  if (!t.sticky) setTimeout(() => dismissToast(toast.id), timeout);
  return toast.id;
}

export const dismissToast = (id: number) => setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));

export function log(line: string) {
  const ts = new Date().toLocaleTimeString([], { hour12: false });
  setState((s) => ({ output: [...s.output, `${ts} [info] ${line}`].slice(-300) }));
}

const achievementLabels: Record<Achievement, string> = {
  openAbout: "Open about.py",
  runMain: "Run main.py",
  terminalHelp: "Type help in the terminal",
  changeTheme: "Change the color theme",
  easterEgg: "Find an easter egg",
  search: "Search across files",
};
export const achievementList = Object.entries(achievementLabels) as [Achievement, string][];

export function achieve(key: Achievement) {
  if (getState().achievements[key]) return;
  setState((s) => ({ achievements: { ...s.achievements, [key]: true } }));
  const done = Object.keys(getState().achievements).length;
  if (done === achievementList.length)
    notify({ severity: "info", message: "🏆 Walkthrough complete! You've explored everything. Sujen would love to hear from you.", actions: [{ label: "Email Sujen", primary: true, run: () => openExternal(`mailto:${profile.email}`) }] });
}

export const openExternal = (url: string) => window.open(url, url.startsWith("mailto:") ? "_self" : "_blank", "noopener");

// ---------- tabs ----------

function addTab(tab: Tab, preview = false) {
  setState((s) => {
    const existing = s.tabs.find((t) => t.id === tab.id);
    if (existing) {
      const tabs = !preview && !existing.pinned ? s.tabs.map((t) => (t.id === tab.id ? { ...t, pinned: true } : t)) : s.tabs;
      return { tabs, activeTab: tab.id, mobileSidebar: false };
    }
    let tabs = [...s.tabs];
    const previewIdx = preview ? tabs.findIndex((t) => !t.pinned && !(t.path && s.dirty[t.path])) : -1;
    if (previewIdx >= 0) tabs[previewIdx] = tab;
    else {
      const ai = tabs.findIndex((t) => t.id === s.activeTab);
      tabs.splice(ai + 1, 0, tab);
    }
    return { tabs, activeTab: tab.id, mobileSidebar: false };
  });
}

type OpenOpts = { preview?: boolean; line?: number; col?: number; endLine?: number; endCol?: number };

export function openFile(path: string, opts: OpenOpts = {}) {
  const isUntitled = path.startsWith("Untitled-");
  if (!isUntitled && !fileByPath(path)) return;
  addTab({ id: `file:${path}`, kind: "file", path, title: baseName(path), pinned: !opts.preview }, !!opts.preview);
  if (path === "src/about.py") achieve("openAbout");
  log(`Opened ${path}`);
  if (opts.line) setTimeout(() => { ed.showModel(path); ed.reveal(opts.line!, opts.col, opts.endLine, opts.endCol); }, 40);
}

export function newUntitled() {
  const n = getState().untitledCount + 1;
  const name = `Untitled-${n}`;
  ed.createUntitled(name);
  setState({ untitledCount: n });
  openFile(name);
  setTimeout(() => ed.getEditor()?.focus(), 60);
}

export const openWelcome = () => addTab({ id: "welcome", kind: "welcome", title: "Welcome", pinned: true });
export const openSettings = () => addTab({ id: "settings", kind: "settings", title: "Settings", pinned: true });
export const openShortcuts = () => addTab({ id: "shortcuts", kind: "shortcuts", title: "Keyboard Shortcuts", pinned: true });
export const openPreview = (path: string) => addTab({ id: `preview:${path}`, kind: "preview", path, title: `Preview ${baseName(path)}`, pinned: true });
export const openDiff = (path: string) => addTab({ id: `diff:${path}`, kind: "diff", path, title: `${baseName(path)} (Working Tree)`, pinned: true });
export function openExtension(id: string) {
  const e = extensions.find((x) => x.id === id);
  if (e) addTab({ id: `ext:${id}`, kind: "extension", extId: id, title: `Extension: ${e.name}`, pinned: true });
}

export function pinTab(id: string) {
  setState((s) => ({ tabs: s.tabs.map((t) => (t.id === id ? { ...t, pinned: true } : t)) }));
}

export const activateTab = (id: string) => setState({ activeTab: id });

export function closeTabs(ids: string[]) {
  setState((s) => {
    const idx = s.tabs.findIndex((t) => t.id === s.activeTab);
    const tabs = s.tabs.filter((t) => !ids.includes(t.id));
    let activeTab = s.activeTab;
    if (activeTab && ids.includes(activeTab)) activeTab = tabs[Math.min(idx, tabs.length - 1)]?.id ?? null;
    return { tabs, activeTab };
  });
  for (const id of ids) if (id.startsWith("file:Untitled-")) ed.disposeUntitled(id.slice(5));
}

export const closeTab = (id: string) => closeTabs([id]);
export const closeActive = () => getState().activeTab && closeTab(getState().activeTab!);
export const closeAll = () => closeTabs(getState().tabs.map((t) => t.id));
export const closeOthers = (id: string) => closeTabs(getState().tabs.filter((t) => t.id !== id).map((t) => t.id));
export function closeToRight(id: string) {
  const tabs = getState().tabs;
  closeTabs(tabs.slice(tabs.findIndex((t) => t.id === id) + 1).map((t) => t.id));
}

export function cycleTab(dir: 1 | -1) {
  const { tabs, activeTab } = getState();
  if (!tabs.length) return;
  const i = tabs.findIndex((t) => t.id === activeTab);
  activateTab(tabs[(i + dir + tabs.length) % tabs.length].id);
}

export const activeTab = () => getState().tabs.find((t) => t.id === getState().activeTab);
export const activePath = () => {
  const t = activeTab();
  return t?.kind === "file" ? t.path : undefined;
};

// ---------- layout ----------

export function showView(view: SideView, toggle = false) {
  const s = getState();
  const narrow = window.innerWidth < 900;
  if (toggle && s.sideView === view && (narrow ? s.mobileSidebar : s.sidebarVisible)) {
    setState(narrow ? { mobileSidebar: false } : { sidebarVisible: false });
    return;
  }
  setState(narrow ? { sideView: view, mobileSidebar: true } : { sideView: view, sidebarVisible: true });
  if (view === "search") setTimeout(() => (document.querySelector(".search-view input") as HTMLInputElement | null)?.focus(), 30);
}

export function toggleSidebar() {
  if (window.innerWidth < 900) setState((s) => ({ mobileSidebar: !s.mobileSidebar }));
  else setState((s) => ({ sidebarVisible: !s.sidebarVisible }));
}

export function showPanel(tab: PanelTab) {
  setState({ panelVisible: true, panelTab: tab });
  if (tab === "terminal") setTimeout(() => terminal.focus(), 30);
}

export function togglePanel() {
  setState((s) => ({ panelVisible: !s.panelVisible }));
  if (getState().panelVisible && getState().panelTab === "terminal") setTimeout(() => terminal.focus(), 30);
}

export function toggleTerminal() {
  const s = getState();
  if (s.panelVisible && s.panelTab === "terminal") setState({ panelVisible: false });
  else showPanel("terminal");
}

export const toggleChat = () => setState((s) => ({ chatVisible: !s.chatVisible }));

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ settings: { ...s.settings, ...patch } }));
}

export function setTheme(id: string, preview = false) {
  updateSettings({ theme: id });
  if (!preview) {
    achieve("changeTheme");
    log(`Color theme set to ${themeById(id).label}`);
  }
}

export function zoom(delta: number | null) {
  const size = delta === null ? 14 : Math.min(28, Math.max(9, getState().settings.fontSize + delta));
  updateSettings({ fontSize: size });
}

export function openQuick(mode: "files" | "commands" | "line" | "theme", value = "") {
  setState({ quick: { mode, value } });
}

// ---------- run & debug ----------

export async function runFile(path: string) {
  if (!path.endsWith(".py")) {
    notify({ severity: "warning", message: `There is no runner for '${baseName(path)}'. Only Python files can be run.` });
    return;
  }
  showPanel("terminal");
  await terminal.runCommand(`python ${path}`);
}

type Step = { find: string; vars: Record<string, string> };
const debugSteps: Step[] = [
  { find: "portfolio = Portfolio()", vars: {} },
  { find: 'self.name = "Sujen Shrestha"', vars: { self: "<Portfolio>" } },
  { find: 'self.role = "AI Engineer"', vars: { "self.name": "'Sujen Shrestha'" } },
  { find: 'self.location = "Kathmandu, Nepal"', vars: { "self.role": "'AI Engineer'" } },
  { find: "self.years_experience = 4", vars: { "self.location": "'Kathmandu, Nepal'" } },
  { find: "self.open_to_work = True", vars: { "self.years_experience": "4" } },
  { find: 'self.sections = ["intro"', vars: { "self.open_to_work": "True" } },
  { find: "portfolio.render()", vars: { "self.sections": "['intro', 'journey', 'projects', 'skills', 'contact']" } },
  { find: "for section in self.sections:", vars: { section: "'intro'" } },
  { find: "Journey().timeline()", vars: { section: "'journey'" } },
  { find: "Contact().say_hello()", vars: { section: "'contact'" } },
];

const varsAt = (step: number) => debugSteps.slice(0, step + 1).reduce((acc, s) => ({ ...acc, ...s.vars }), {} as Record<string, string>);

export function defaultBreakpoints() {
  if (Object.keys(getState().breakpoints).length) return;
  setState({ breakpoints: { "src/main.py": [ed.lineOf("src/main.py", "self.open_to_work = True")] } });
}

function pauseAt(step: number) {
  setState({ debug: { active: true, paused: true, step, line: ed.lineOf("src/main.py", debugSteps[step].find), vars: varsAt(step) } });
  openFile("src/main.py");
  setTimeout(ed.renderDebugLine, 60);
  consoleOut("out", `Paused on breakpoint at main.py:${getState().debug.line}`);
}

function consoleOut(kind: "in" | "out" | "err", text: string) {
  setState((s) => ({ debugConsole: [...s.debugConsole, { kind, text }].slice(-200) }));
}
export { consoleOut };

function nextBreakpointStep(from: number) {
  const bps = getState().breakpoints["src/main.py"] || [];
  return debugSteps.findIndex((s, i) => i >= from && bps.includes(ed.lineOf("src/main.py", s.find)));
}

export function startDebugging() {
  if (getState().debug.active) return;
  achieve("runMain");
  setState({ debug: { active: true, paused: false, step: 0, line: null, vars: {} }, sideView: "debug", sidebarVisible: window.innerWidth >= 900 });
  consoleOut("in", "python -m debugpy src/main.py");
  log("Debug session started: Python: Portfolio");
  const i = nextBreakpointStep(0);
  if (i < 0) finishDebugging();
  else setTimeout(() => pauseAt(i), 400);
}

export function debugContinue() {
  const d = getState().debug;
  if (!d.active) return startDebugging();
  const i = nextBreakpointStep(d.step + 1);
  if (i < 0) finishDebugging();
  else pauseAt(i);
}

export function debugStep() {
  const d = getState().debug;
  if (!d.active || !d.paused) return;
  if (d.step + 1 >= debugSteps.length) finishDebugging();
  else pauseAt(d.step + 1);
}

function finishDebugging() {
  runOutput("src/main.py").forEach((l) => consoleOut("out", l));
  consoleOut("out", "Process exited with code 0");
  stopDebugging();
  notify({ severity: "info", message: "main.py finished with exit code 0. Output is in the Debug Console." , actions: [{ label: "Open Debug Console", primary: true, run: () => showPanel("debug") }] }, 6000);
}

export function stopDebugging() {
  setState({ debug: { active: false, paused: false, step: 0, line: null, vars: {} } });
  ed.renderDebugLine();
  log("Debug session ended");
}

export function restartDebugging() {
  stopDebugging();
  setTimeout(startDebugging, 200);
}

// ---------- misc ----------

let rainbowTimer: number | undefined;
export function konami() {
  achieve("easterEgg");
  setState({ rainbow: true });
  clearTimeout(rainbowTimer);
  rainbowTimer = window.setTimeout(() => setState({ rainbow: false }), 6000);
  notify({ severity: "info", message: "🎮 KONAMI CODE ACTIVATED! Unlimited lives granted. (Not really, this is a portfolio.)" }, 6000);
}

export function like() {
  setState({ liked: true });
  notify({ severity: "info", message: "Thanks for the support! 💙" }, 4000);
}

export function setExtensionState(id: string, st: "enabled" | "disabled" | "uninstalled") {
  setState((s) => ({ extState: { ...s.extState, [id]: st } }));
  const e = extensions.find((x) => x.id === id);
  if (!e) return;
  if (id === "sujen.hire-sujen" && st === "enabled") {
    notify({ severity: "info", message: "Extension 'Hire Sujen' installed. Opening your mail client…" }, 5000);
    setTimeout(() => openExternal(`mailto:${profile.email}?subject=Let's%20work%20together`), 600);
    return;
  }
  const msg = st === "uninstalled" ? `Uninstalled '${e.name}'. Sujen still knows it, though.` : st === "disabled" ? `Disabled '${e.name}'. Reload not required.` : `'${e.name}' is enabled.`;
  notify({ severity: "info", message: msg }, 5000);
}

export function extStatus(id: string) {
  const e = extensions.find((x) => x.id === id);
  return getState().extState[id] ?? (e?.recommended ? "uninstalled" : "enabled");
}

export function downloadResume() {
  const a = document.createElement("a");
  a.href = "/resume.pdf";
  a.download = "Sujen-Shrestha-Resume.pdf";
  a.click();
  log("Downloaded resume.pdf");
}
