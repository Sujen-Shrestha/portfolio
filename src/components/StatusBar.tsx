import { useState } from "react";
import { Icon } from "./common";
import { setState, useStore } from "../state/store";
import * as A from "../state/actions";
import { fileByPath } from "../data/files";
import { switchUser } from "../session";

const langNames: Record<string, string> = { python: "Python", markdown: "Markdown", json: "JSON with Comments", plaintext: "Plain Text", pdf: "PDF" };

export default function StatusBar() {
  const cursor = useStore((s) => s.cursor);
  const problems = useStore((s) => s.problems);
  const dirtyAny = useStore((s) => Object.values(s.dirty).some(Boolean));
  const debug = useStore((s) => s.debug.active);
  const rainbow = useStore((s) => s.rainbow);
  const unread = useStore((s) => s.notificationLog.length);
  const tab = useStore((s) => s.tabs.find((t) => t.id === s.activeTab));
  const [syncing, setSyncing] = useState(false);
  const file = tab?.kind === "file" && tab.path ? fileByPath(tab.path) : undefined;
  const isEditor = tab?.kind === "file" && file?.kind !== "pdf" && file?.kind !== "page";
  const lang = tab?.path?.startsWith("Untitled-") ? "plaintext" : file?.language;

  const sync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      A.notify({ severity: "info", message: "Already up to date with origin/main." }, 3000);
    }, 900);
  };

  return (
    <footer className={`statusbar ${debug ? "debugging" : ""} ${rainbow ? "rainbow" : ""}`}>
      <div className="status-left">
        <button
          className="status-item remote"
          title="Served from a laptop in Kathmandu via Cloudflare Tunnel"
          onClick={() =>
            A.notify({ severity: "info", message: "This portfolio is served by nginx on an old laptop in Kathmandu, exposed through a Cloudflare Tunnel. No VPS involved.", actions: [{ label: "Show Ports", primary: true, run: () => A.showPanel("ports") }] }, 8000)
          }
        >
          <Icon name="remote" />
          <span className="hide-sm">sujenshrestha.com.np</span>
        </button>
        <button className="status-item" title="main (Git) - Checkout Branch/Tag..." onClick={() => A.showView("scm")}>
          <Icon name="git-branch" /> main{dirtyAny ? "*" : ""}
        </button>
        <button className="status-item hide-sm" title="Synchronize Changes" onClick={sync}>
          <Icon name="sync" className={syncing ? "spin" : ""} />
        </button>
        <button className="status-item" title={`Errors: ${problems.errors}, Warnings: ${problems.warnings}, Infos: ${problems.infos}`} onClick={() => A.showPanel("problems")}>
          <Icon name="error" /> {problems.errors} <Icon name="warning" /> {problems.warnings}
          {problems.infos > 0 && <><Icon name="info" /> {problems.infos}</>}
        </button>
        <button className="status-item hide-sm" title="Start Debugging (F5)" onClick={() => (debug ? A.debugContinue() : A.startDebugging())}>
          <Icon name={debug ? "debug-alt" : "debug-alt-small"} /> Python: Portfolio
        </button>
      </div>
      <div className="status-right">
        {isEditor && (
          <>
            <button className="status-item" title="Go to Line/Column (Ctrl+G)" onClick={() => A.openQuick("line", ":")}>
              Ln {cursor.line}, Col {cursor.col}
              {cursor.selected > 0 && ` (${cursor.selected} selected)`}
            </button>
            <button className="status-item hide-sm" title="Select Indentation">Spaces: 4</button>
            <button className="status-item hide-sm" title="Select Encoding">UTF-8</button>
            <button className="status-item hide-sm" title="Select End of Line Sequence">LF</button>
            {lang && (
              <button className="status-item" title="Select Language Mode" onClick={() => A.notify({ severity: "info", message: `Language mode: ${langNames[lang] ?? lang}. Sujen speaks Python fluently, PHP and JavaScript conversationally.` }, 5000)}>
                {lang === "python" && <Icon name="bracket" />} {langNames[lang] ?? lang}
              </button>
            )}
            {lang === "python" && <span className="status-item hide-sm" title="Selected Python interpreter">3.12.3 ('portfolio': venv)</span>}
          </>
        )}
        <button className="status-item" title="Switch user: go back to the login screen (try the simple view)" onClick={switchUser}>
          <Icon name="account" /> root
        </button>
        <button className="status-item" title="Chat" onClick={A.toggleChat}>
          <Icon name="copilot" />
        </button>
        <button className="status-item" title="Notifications" onClick={() => setState((s) => ({ centerOpen: !s.centerOpen }))}>
          <Icon name={unread ? "bell-dot" : "bell"} />
        </button>
      </div>
    </footer>
  );
}
