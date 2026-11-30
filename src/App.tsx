import { useEffect } from "react";
import { getState, setState, useStore } from "./state/store";
import * as A from "./state/actions";
import * as ed from "./editor/monaco";
import { handleGlobalKey } from "./state/commands";
import { recordNav } from "./state/nav";
import { applyUiTheme, themeById } from "./themes";
import { terminal } from "./shell/terminal";
import { profile } from "./data/profile";
import { Sash, useNarrow } from "./components/common";
import TitleBar from "./components/TitleBar";
import ActivityBar from "./components/ActivityBar";
import SideBar from "./components/SideBar";
import EditorArea from "./components/EditorArea";
import Panel from "./components/Panel";
import StatusBar from "./components/StatusBar";
import Chat from "./components/Chat";
import QuickInput from "./components/QuickInput";
import { Modal, Notifications } from "./components/Overlays";
import { DebugToolbar } from "./components/views/RunDebug";

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

export default function App() {
  const settings = useStore((s) => s.settings);
  const sidebarVisible = useStore((s) => s.sidebarVisible);
  const mobileSidebar = useStore((s) => s.mobileSidebar);
  const sidebarWidth = useStore((s) => s.sidebarWidth);
  const panelVisible = useStore((s) => s.panelVisible);
  const panelHeight = useStore((s) => s.panelHeight);
  const panelMaximized = useStore((s) => s.panelMaximized);
  const chatVisible = useStore((s) => s.chatVisible);
  const chatWidth = useStore((s) => s.chatWidth);
  const activeTab = useStore((s) => s.activeTab);
  const debug = useStore((s) => s.debug);
  const breakpoints = useStore((s) => s.breakpoints);
  const narrow = useNarrow();

  useEffect(() => {
    const theme = themeById(settings.theme);
    applyUiTheme(theme);
    ed.applySettings(settings);
    terminal.setTheme(theme.terminal);
    terminal.term.options.fontSize = Math.max(11, settings.fontSize - 1);
    terminal.fit();
  }, [settings]);

  useEffect(() => recordNav(activeTab), [activeTab]);
  useEffect(() => ed.renderDebugLine(), [debug]);
  useEffect(() => ed.renderBreakpoints(), [breakpoints]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => handleGlobalKey(e);
    let k = 0;
    const konami = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      k = key === KONAMI[k] ? k + 1 : key === KONAMI[0] ? 1 : 0;
      if (k === KONAMI.length) {
        k = 0;
        A.konami();
        if (getState().panelVisible && getState().panelTab === "terminal") terminal.print("\r\n🎮 KONAMI CODE ACTIVATED! Unlimited lives granted! (not really, this is just a portfolio)");
      }
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keydown", konami);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keydown", konami);
    };
  }, []);

  useEffect(() => {
    A.defaultBreakpoints();
    if (getState().settings.showWelcome) A.openWelcome();
    A.openFile("src/main.py");
    if (getState().settings.showWelcome) A.activateTab("welcome");
    if (window.innerWidth < 600) setState({ panelVisible: false });
    const t = setTimeout(() => {
      A.notify(
        {
          severity: "info",
          message: "👋 Welcome! This portfolio is a working VS Code. Explore the files, press F1 for commands, try the terminal, or ask the chat.",
          actions: [
            ...(getState().liked ? [] : [{ label: "Like!", run: A.like }]),
            { label: "Get in Touch", primary: true, run: () => A.openExternal(`mailto:${profile.email}`) },
          ],
        },
        14000,
      );
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  const showSidebar = narrow ? mobileSidebar : sidebarVisible;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  return (
    <div className={`workbench ${narrow ? "narrow" : ""}`}>
      <TitleBar />
      <div className="workbench-main">
        <ActivityBar />
        {showSidebar && (
          <>
            {narrow && <div className="mobile-backdrop" onClick={() => setState({ mobileSidebar: false })} />}
            <SideBar width={narrow ? Math.min(320, window.innerWidth - 60) : sidebarWidth} />
            {!narrow && <Sash direction="vertical" onDrag={(d) => setState((s) => ({ sidebarWidth: clamp(s.sidebarWidth + d, 170, 600) }))} onDoubleClick={() => setState({ sidebarWidth: 260 })} />}
          </>
        )}
        <div className="center">
          <div className="editor-wrap" style={{ display: panelVisible && panelMaximized ? "none" : "flex" }}>
            <EditorArea />
          </div>
          {panelVisible && (
            <>
              {!panelMaximized && <Sash direction="horizontal" onDrag={(d) => setState((s) => ({ panelHeight: clamp(s.panelHeight - d, 100, window.innerHeight - 180) }))} onDoubleClick={() => setState({ panelHeight: 260 })} />}
              <Panel height={panelHeight} />
            </>
          )}
        </div>
        {chatVisible && (
          <>
            {!narrow && <Sash direction="vertical" onDrag={(d) => setState((s) => ({ chatWidth: clamp(s.chatWidth - d, 260, 700) }))} />}
            <Chat width={narrow ? window.innerWidth - 48 : chatWidth} />
          </>
        )}
      </div>
      <StatusBar />
      <QuickInput />
      <Notifications />
      <DebugToolbar />
      <Modal />
    </div>
  );
}
