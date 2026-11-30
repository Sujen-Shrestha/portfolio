import * as A from "./actions";
import { getState, setState } from "./store";
import * as ed from "../editor/monaco";
import { terminal } from "../shell/terminal";
import { profile } from "../data/profile";
import { goBack, goForward } from "./nav";
import { goTo, switchUser } from "../session";

export type Command = { id: string; title: string; category?: string; keys?: string[]; when?: () => boolean; run: () => void };

const isMd = () => !!A.activePath()?.endsWith(".md");
const isPy = () => !!A.activePath()?.endsWith(".py");
const editorFocused = () => !!ed.getEditor()?.hasTextFocus();

export const commands: Command[] = [
  { id: "workbench.action.switchUser", category: "Session", title: "Switch User / Log Out", run: switchUser },
  { id: "workbench.action.openSimpleView", category: "Session", title: "Open Simple (Recruiter) View", run: () => goTo("guest") },
  { id: "workbench.action.showCommands", category: "View", title: "Show All Commands", keys: ["f1", "ctrl+shift+p"], run: () => A.openQuick("commands") },
  { id: "workbench.action.quickOpen", category: "Go", title: "Go to File...", keys: ["ctrl+p", "ctrl+e"], run: () => A.openQuick("files") },
  { id: "workbench.action.gotoLine", category: "Go", title: "Go to Line/Column...", keys: ["ctrl+g"], run: () => A.openQuick("line", ":") },
  { id: "workbench.view.explorer", category: "View", title: "Show Explorer", keys: ["ctrl+shift+e"], run: () => A.showView("explorer") },
  { id: "workbench.view.search", category: "Search", title: "Find in Files", keys: ["ctrl+shift+f"], run: () => A.showView("search") },
  { id: "workbench.view.scm", category: "View", title: "Show Source Control", keys: ["ctrl+shift+g"], run: () => A.showView("scm") },
  { id: "workbench.view.debug", category: "View", title: "Show Run and Debug", keys: ["ctrl+shift+d"], run: () => A.showView("debug") },
  { id: "workbench.view.extensions", category: "View", title: "Show Extensions", keys: ["ctrl+shift+x"], run: () => A.showView("extensions") },
  { id: "workbench.action.toggleSidebarVisibility", category: "View", title: "Toggle Primary Side Bar Visibility", keys: ["ctrl+b"], run: A.toggleSidebar },
  { id: "workbench.action.togglePanel", category: "View", title: "Toggle Panel Visibility", keys: ["ctrl+j"], run: A.togglePanel },
  { id: "workbench.action.toggleMaximizedPanel", category: "View", title: "Toggle Maximized Panel", run: () => setState((s) => ({ panelMaximized: !s.panelMaximized, panelVisible: true })) },
  { id: "workbench.action.terminal.toggleTerminal", category: "View", title: "Toggle Terminal", keys: ["ctrl+`"], run: A.toggleTerminal },
  { id: "workbench.action.terminal.new", category: "Terminal", title: "Create New Terminal", keys: ["ctrl+shift+`"], run: () => { A.showPanel("terminal"); terminal.reset(); } },
  { id: "workbench.action.terminal.clear", category: "Terminal", title: "Clear", run: () => terminal.clear() },
  { id: "workbench.actions.view.problems", category: "View", title: "Focus on Problems View", keys: ["ctrl+shift+m"], run: () => A.showPanel("problems") },
  { id: "workbench.action.output.toggleOutput", category: "View", title: "Toggle Output", keys: ["ctrl+shift+u"], run: () => A.showPanel("output") },
  { id: "workbench.debug.action.toggleRepl", category: "View", title: "Debug Console", keys: ["ctrl+shift+y"], run: () => A.showPanel("debug") },
  { id: "workbench.view.ports", category: "View", title: "Focus on Ports View", run: () => A.showPanel("ports") },
  { id: "workbench.action.chat.toggle", category: "Chat", title: "Toggle Chat", keys: ["ctrl+alt+i"], run: A.toggleChat },
  { id: "workbench.action.selectTheme", category: "Preferences", title: "Color Theme", keys: ["ctrl+k ctrl+t"], run: () => A.openQuick("theme") },
  { id: "workbench.action.openSettings", category: "Preferences", title: "Open Settings (UI)", keys: ["ctrl+,"], run: A.openSettings },
  { id: "workbench.action.openGlobalKeybindings", category: "Preferences", title: "Open Keyboard Shortcuts", keys: ["ctrl+k ctrl+s"], run: A.openShortcuts },
  { id: "workbench.action.files.newUntitledFile", category: "File", title: "New Untitled Text File", keys: ["alt+n"], run: A.newUntitled },
  {
    id: "workbench.action.files.save", category: "File", title: "Save", keys: ["ctrl+s"],
    run: () => {
      const p = A.activePath();
      if (p && getState().dirty[p]) A.notify({ severity: "info", message: `Saved ${p} in this browser tab. Commit it from Source Control to make it part of history.`, actions: [{ label: "Open Source Control", primary: true, run: () => A.showView("scm") }] }, 6000);
    },
  },
  { id: "workbench.action.closeActiveEditor", category: "View", title: "Close Editor", keys: ["alt+w"], run: A.closeActive },
  { id: "workbench.action.closeAllEditors", category: "View", title: "Close All Editors", keys: ["ctrl+k w"], run: A.closeAll },
  { id: "workbench.action.nextEditor", category: "View", title: "Open Next Editor", keys: ["ctrl+pagedown"], run: () => A.cycleTab(1) },
  { id: "workbench.action.navigateBack", category: "Go", title: "Go Back", keys: ["alt+arrowleft"], run: goBack },
  { id: "workbench.action.navigateForward", category: "Go", title: "Go Forward", keys: ["alt+arrowright"], run: goForward },
  { id: "workbench.action.previousEditor", category: "View", title: "Open Previous Editor", keys: ["ctrl+pageup"], run: () => A.cycleTab(-1) },
  { id: "markdown.showPreview", category: "Markdown", title: "Open Preview", keys: ["ctrl+shift+v"], when: isMd, run: () => A.openPreview(A.activePath()!) },
  { id: "python.execInTerminal", category: "Python", title: "Run Python File", when: isPy, run: () => A.runFile(A.activePath()!) },
  { id: "workbench.action.debug.start", category: "Debug", title: "Start Debugging", keys: ["f5"], run: () => (getState().debug.active ? A.debugContinue() : A.startDebugging()) },
  { id: "workbench.action.debug.run", category: "Debug", title: "Run Without Debugging", keys: ["ctrl+f5"], run: () => { A.achieve("runMain"); A.runFile("src/main.py"); } },
  { id: "workbench.action.debug.stop", category: "Debug", title: "Stop", keys: ["shift+f5"], when: () => getState().debug.active, run: A.stopDebugging },
  { id: "workbench.action.debug.restart", category: "Debug", title: "Restart", keys: ["ctrl+shift+f5"], when: () => getState().debug.active, run: A.restartDebugging },
  { id: "workbench.action.debug.stepOver", category: "Debug", title: "Step Over", keys: ["f10"], when: () => getState().debug.paused, run: A.debugStep },
  { id: "editor.debug.action.toggleBreakpoint", category: "Debug", title: "Toggle Breakpoint", keys: ["f9"], when: () => !!A.activePath(), run: () => ed.toggleBreakpoint(A.activePath()!, getState().cursor.line) },
  { id: "editor.action.toggleMinimap", category: "View", title: "Toggle Minimap", run: () => A.updateSettings({ minimap: !getState().settings.minimap }) },
  { id: "editor.action.toggleWordWrap", category: "View", title: "Toggle Word Wrap", keys: ["alt+z"], run: () => A.updateSettings({ wordWrap: !getState().settings.wordWrap }) },
  { id: "editor.action.toggleStickyScroll", category: "View", title: "Toggle Editor Sticky Scroll", run: () => A.updateSettings({ stickyScroll: !getState().settings.stickyScroll }) },
  { id: "actions.find", category: "Editor", title: "Find", when: () => !!A.activePath(), run: () => ed.runEditorAction("actions.find") },
  { id: "editor.action.startFindReplaceAction", category: "Editor", title: "Replace", when: () => !!A.activePath(), run: () => ed.runEditorAction("editor.action.startFindReplaceAction") },
  { id: "editor.foldAll", category: "Editor", title: "Fold All", when: () => !!A.activePath(), run: () => ed.runEditorAction("editor.foldAll") },
  { id: "editor.unfoldAll", category: "Editor", title: "Unfold All", when: () => !!A.activePath(), run: () => ed.runEditorAction("editor.unfoldAll") },
  { id: "editor.action.commentLine", category: "Editor", title: "Toggle Line Comment", when: () => !!A.activePath(), run: () => ed.runEditorAction("editor.action.commentLine") },
  { id: "workbench.action.zoomIn", category: "View", title: "Editor Font Zoom In", keys: ["ctrl+=", "ctrl++"], run: () => A.zoom(1) },
  { id: "workbench.action.zoomOut", category: "View", title: "Editor Font Zoom Out", keys: ["ctrl+-"], run: () => A.zoom(-1) },
  { id: "workbench.action.zoomReset", category: "View", title: "Editor Font Zoom Reset", keys: ["ctrl+0"], run: () => A.zoom(null) },
  { id: "workbench.action.toggleFullScreen", category: "View", title: "Toggle Full Screen", run: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()) },
  { id: "workbench.action.showWelcomePage", category: "Help", title: "Welcome", run: A.openWelcome },
  { id: "workbench.action.showAboutDialog", category: "Help", title: "About", run: () => setState({ modal: "about" }) },
  { id: "notifications.clearAll", category: "Notifications", title: "Clear All Notifications", run: () => setState({ toasts: [], notificationLog: [] }) },
  { id: "notifications.toggleList", category: "Notifications", title: "Toggle Notifications", run: () => setState((s) => ({ centerOpen: !s.centerOpen })) },
  { id: "workbench.action.reloadWindow", category: "Developer", title: "Reload Window", run: () => location.reload() },
  { id: "portfolio.openResume", category: "Sujen", title: "Open Resume", run: () => A.openFile("resume.pdf") },
  { id: "portfolio.downloadResume", category: "Sujen", title: "Download Resume (PDF)", run: A.downloadResume },
  { id: "portfolio.email", category: "Sujen", title: "Send Email", run: () => A.openExternal(`mailto:${profile.email}`) },
  { id: "portfolio.github", category: "Sujen", title: "Open GitHub Profile", run: () => A.openExternal(profile.github) },
  { id: "portfolio.linkedin", category: "Sujen", title: "Open LinkedIn", run: () => A.openExternal(profile.linkedin) },
  { id: "portfolio.guide", category: "Sujen", title: "Open Guide: Your Laptop as a VPS", run: () => A.openFile("guides/laptop-as-a-vps.html") },
  { id: "portfolio.hire", category: "Sujen", title: "Hire Sujen 🚀", run: () => A.setExtensionState("sujen.hire-sujen", "enabled") },
];

export const commandById = (id: string) => commands.find((c) => c.id === id);

export function executeCommand(id: string) {
  const c = commandById(id);
  if (c && (!c.when || c.when())) c.run();
}

export const commandLabel = (c: Command) => (c.category ? `${c.category}: ${c.title}` : c.title);

const pretty: Record<string, string> = { ctrl: "Ctrl", shift: "Shift", alt: "Alt", "`": "`", arrowright: "→", arrowleft: "←", pagedown: "PageDown", pageup: "PageUp", ",": "," };
export const keyLabel = (k?: string) =>
  k
    ?.split(" ")
    .map((chord) => chord.split("+").map((p) => pretty[p] ?? (p.length === 1 ? p.toUpperCase() : p[0].toUpperCase() + p.slice(1))).join("+"))
    .join(" ") ?? "";

export function eventToKey(e: KeyboardEvent) {
  const mods = [];
  if (e.ctrlKey || e.metaKey) mods.push("ctrl");
  if (e.shiftKey) mods.push("shift");
  if (e.altKey) mods.push("alt");
  let key = e.key.toLowerCase();
  if (e.code === "Backquote") key = "`";
  else if (e.code.startsWith("Key")) key = e.code.slice(3).toLowerCase();
  else if (e.code.startsWith("Digit")) key = e.code.slice(5);
  if (["control", "shift", "alt", "meta"].includes(key)) return null;
  return [...mods, key].join("+");
}

let chordStart: string | null = null;
let chordTimer: number | undefined;

export function handleGlobalKey(e: KeyboardEvent) {
  const key = eventToKey(e);
  if (!key) return;
  const candidates = commands.filter((c) => !c.when || c.when());
  if (chordStart) {
    const full = `${chordStart} ${key}`;
    chordStart = null;
    const c = candidates.find((c) => c.keys?.includes(full));
    if (c) {
      e.preventDefault();
      e.stopPropagation();
      c.run();
    }
    return;
  }
  if (candidates.some((c) => c.keys?.some((k) => k.startsWith(key + " ")))) {
    chordStart = key;
    clearTimeout(chordTimer);
    chordTimer = window.setTimeout(() => (chordStart = null), 1500);
    if (!editorFocused()) e.preventDefault();
    return;
  }
  const c = candidates.find((c) => c.keys?.includes(key));
  if (!c) return;
  e.preventDefault();
  e.stopPropagation();
  c.run();
}
