import { useEffect, useState } from "react";
import { Icon, Menu, type MenuItem } from "./common";
import { useStore, setState } from "../state/store";
import { commandById, executeCommand, keyLabel } from "../state/commands";
import * as A from "../state/actions";
import { goBack, goForward } from "../state/nav";
import { profile } from "../data/profile";
import { isEmbedded, restoreWindow } from "../session";
import { runEditorAction } from "../editor/monaco";

const cmd = (id: string, label?: string): MenuItem => {
  const c = commandById(id)!;
  return { label: label ?? c.title, key: keyLabel(c.keys?.[0]), run: () => executeCommand(id) };
};

function menus(): Record<string, MenuItem[]> {
  return {
    File: [
      cmd("workbench.action.files.newUntitledFile", "New Text File"),
      { label: "New Window", key: "Ctrl+Shift+N", run: () => window.open(location.href, "_blank") },
      "-",
      cmd("workbench.action.quickOpen", "Open File..."),
      { label: "Open Recent", submenu: ["src/main.py", "src/about.py", "README.md", "resume.pdf"].map((p) => ({ label: p, run: () => A.openFile(p) })) },
      "-",
      cmd("workbench.action.files.save"),
      { label: "Auto Save", checked: true, run: () => A.notify({ severity: "info", message: "Auto Save is always on. Your edits live until you close the tab." }, 4000) },
      "-",
      { label: "Preferences", submenu: [cmd("workbench.action.openSettings", "Settings"), cmd("workbench.action.openGlobalKeybindings", "Keyboard Shortcuts"), cmd("workbench.action.selectTheme", "Themes")] },
      "-",
      { label: "Download Resume", run: A.downloadResume },
      cmd("workbench.action.closeActiveEditor"),
      { label: "Close Window", run: () => setState({ modal: "close" }) },
    ],
    Edit: [
      { label: "Undo", key: "Ctrl+Z", run: () => runEditorAction("undo") },
      { label: "Redo", key: "Ctrl+Y", run: () => runEditorAction("redo") },
      "-",
      { label: "Find", key: "Ctrl+F", run: () => executeCommand("actions.find") },
      { label: "Replace", key: "Ctrl+H", run: () => executeCommand("editor.action.startFindReplaceAction") },
      "-",
      cmd("workbench.view.search", "Find in Files"),
      cmd("editor.action.commentLine"),
    ],
    Selection: [
      { label: "Select All", key: "Ctrl+A", run: () => runEditorAction("editor.action.selectAll") },
      { label: "Expand Selection", key: "Shift+Alt+→", run: () => runEditorAction("editor.action.smartSelect.expand") },
      "-",
      { label: "Add Cursor Above", key: "Ctrl+Alt+↑", run: () => runEditorAction("editor.action.insertCursorAbove") },
      { label: "Add Cursor Below", key: "Ctrl+Alt+↓", run: () => runEditorAction("editor.action.insertCursorBelow") },
      { label: "Select All Occurrences", key: "Ctrl+Shift+L", run: () => runEditorAction("editor.action.selectHighlights") },
    ],
    View: [
      cmd("workbench.action.showCommands", "Command Palette..."),
      "-",
      cmd("workbench.view.explorer", "Explorer"),
      cmd("workbench.view.search", "Search"),
      cmd("workbench.view.scm", "Source Control"),
      cmd("workbench.view.debug", "Run"),
      cmd("workbench.view.extensions", "Extensions"),
      "-",
      cmd("workbench.actions.view.problems", "Problems"),
      cmd("workbench.action.output.toggleOutput", "Output"),
      cmd("workbench.debug.action.toggleRepl", "Debug Console"),
      cmd("workbench.action.terminal.toggleTerminal", "Terminal"),
      cmd("workbench.action.chat.toggle", "Chat"),
      "-",
      { label: "Appearance", submenu: [cmd("workbench.action.toggleSidebarVisibility", "Primary Side Bar"), cmd("workbench.action.togglePanel", "Panel"), cmd("workbench.action.toggleFullScreen", "Full Screen"), "-", cmd("workbench.action.zoomIn", "Zoom In"), cmd("workbench.action.zoomOut", "Zoom Out"), cmd("workbench.action.zoomReset", "Reset Zoom")] },
      cmd("editor.action.toggleMinimap", "Minimap"),
      cmd("editor.action.toggleWordWrap", "Word Wrap"),
      cmd("editor.action.toggleStickyScroll", "Sticky Scroll"),
    ],
    Go: [
      { label: "Back", key: "Alt+←", run: goBack },
      { label: "Forward", key: "Alt+→", run: goForward },
      "-",
      cmd("workbench.action.nextEditor", "Next Editor"),
      cmd("workbench.action.previousEditor", "Previous Editor"),
      "-",
      cmd("workbench.action.quickOpen", "Go to File..."),
      { label: "Go to Symbol in Editor...", key: "Ctrl+Shift+O", run: () => A.openQuick("files", "@") },
      cmd("workbench.action.gotoLine", "Go to Line/Column..."),
    ],
    Run: [
      cmd("workbench.action.debug.start", "Start Debugging"),
      cmd("workbench.action.debug.run", "Run Without Debugging"),
      cmd("workbench.action.debug.stop", "Stop Debugging"),
      cmd("workbench.action.debug.restart", "Restart Debugging"),
      "-",
      cmd("workbench.action.debug.stepOver", "Step Over"),
      cmd("editor.debug.action.toggleBreakpoint", "Toggle Breakpoint"),
    ],
    Terminal: [
      cmd("workbench.action.terminal.new", "New Terminal"),
      { label: "Run Active File", run: () => { const p = A.activePath(); if (p) A.runFile(p); else A.notify({ severity: "info", message: "Open a Python file first." }, 3000); } },
      "-",
      cmd("workbench.action.terminal.clear", "Clear Terminal"),
    ],
    Help: [
      cmd("workbench.action.showWelcomePage", "Welcome"),
      cmd("workbench.action.showCommands", "Show All Commands"),
      cmd("workbench.action.openGlobalKeybindings", "Keyboard Shortcuts Reference"),
      "-",
      { label: "View on GitHub", run: () => A.openExternal(profile.github) },
      { label: "Connect on LinkedIn", run: () => A.openExternal(profile.linkedin) },
      { label: "Report Issue (Email Sujen)", run: () => A.openExternal(`mailto:${profile.email}?subject=Portfolio%20feedback`) },
      "-",
      cmd("workbench.action.showAboutDialog", "About"),
    ],
  };
}

export default function TitleBar() {
  const [open, setOpen] = useState<string | null>(null);
  const sidebarVisible = useStore((s) => s.sidebarVisible);
  const panelVisible = useStore((s) => s.panelVisible);
  const chatVisible = useStore((s) => s.chatVisible);
  const activeTitle = useStore((s) => s.tabs.find((t) => t.id === s.activeTab)?.title);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(null);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    document.title = activeTitle ? `${activeTitle} - Sujen Shrestha · AI Engineer` : "Sujen Shrestha · AI Engineer";
  }, [activeTitle]);

  const m = menus();
  const minimize = () => {
    setMinimized(true);
    document.body.classList.add("minimizing");
    setTimeout(() => {
      document.body.classList.remove("minimizing");
      setMinimized(false);
      A.notify({ severity: "info", message: "Nice try. This window is always on top. 😄" }, 4000);
    }, 900);
  };

  return (
    <header className="titlebar">
      <div className="titlebar-left">
        <span className="app-icon" title="Sujen Shrestha">
          <Icon name="vscode" />
        </span>
        <button className="action-btn hamburger" title="Application Menu" onMouseDown={(e) => { e.stopPropagation(); setOpen(open === "hamburger" ? null : "hamburger"); }}>
          <Icon name="menu" />
        </button>
        {open === "hamburger" && (
          <Menu className="titlebar-menu hamburger-menu" items={Object.entries(m).map(([label, items]) => ({ label, submenu: items }))} onClose={() => setOpen(null)} />
        )}
        <nav className="menubar" aria-label="Application menu">
          {Object.keys(m).map((label) => (
            <div key={label} className="menubar-item-wrap">
              <button
                className={`menubar-item ${open === label ? "open" : ""}`}
                onMouseDown={(e) => {
                  e.stopPropagation();
                  setOpen(open === label ? null : label);
                }}
                onMouseEnter={() => open && open !== "hamburger" && setOpen(label)}
              >
                {label}
              </button>
              {open === label && <Menu className="titlebar-menu" items={m[label]} onClose={() => setOpen(null)} />}
            </div>
          ))}
        </nav>
      </div>
      <div className="titlebar-center">
        <button className="action-btn nav-btn" title="Go Back (Alt+←)" onClick={goBack}>
          <Icon name="arrow-left" />
        </button>
        <button className="action-btn nav-btn" title="Go Forward (Alt+→)" onClick={goForward}>
          <Icon name="arrow-right" />
        </button>
        <button className="command-center" onClick={() => A.openQuick("files")} title="Search files (Ctrl+P)">
          <Icon name="search" />
          <span>sujen-portfolio</span>
        </button>
      </div>
      <div className="titlebar-right">
        <button className={`action-btn chat-toggle ${chatVisible ? "active" : ""}`} title="Toggle Chat (Ctrl+Alt+I)" onClick={A.toggleChat}>
          <Icon name="copilot" />
        </button>
        <span className="titlebar-sep" />
        {!isEmbedded() && <button className="btn tiny secondary back-to-desktop" title="Back to the desktop" onClick={restoreWindow}>← Desktop</button>}
        <button className="action-btn layout-btn" title="Toggle Primary Side Bar (Ctrl+B)" onClick={A.toggleSidebar}>
          <Icon name={sidebarVisible ? "layout-sidebar-left" : "layout-sidebar-left-off"} />
        </button>
        <button className="action-btn layout-btn" title="Toggle Panel (Ctrl+J)" onClick={A.togglePanel}>
          <Icon name={panelVisible ? "layout-panel" : "layout-panel-off"} />
        </button>
        <button className="action-btn layout-btn" title="Toggle Secondary Side Bar (Chat)" onClick={A.toggleChat}>
          <Icon name={chatVisible ? "layout-sidebar-right" : "layout-sidebar-right-off"} />
        </button>
        <div className="window-controls">
          <button title="Minimize" onClick={minimize} disabled={minimized}>
            <Icon name="chrome-minimize" />
          </button>
          <button title="Restore to desktop window" aria-label="Restore to desktop window" onClick={restoreWindow}>
            <Icon name="chrome-restore" />
          </button>
          <button className="close" title="Close" onClick={() => setState({ modal: "close" })}>
            <Icon name="chrome-close" />
          </button>
        </div>
      </div>
    </header>
  );
}
