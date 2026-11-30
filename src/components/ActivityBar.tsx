import { useEffect, useState } from "react";
import { Icon, Menu, useNarrow, type MenuItem } from "./common";
import { useStore, type SideView } from "../state/store";
import * as A from "../state/actions";
import { executeCommand } from "../state/commands";
import { profile } from "../data/profile";

const views: { id: SideView; icon: string; title: string; key: string }[] = [
  { id: "explorer", icon: "files", title: "Explorer", key: "Ctrl+Shift+E" },
  { id: "search", icon: "search", title: "Search", key: "Ctrl+Shift+F" },
  { id: "scm", icon: "source-control", title: "Source Control", key: "Ctrl+Shift+G" },
  { id: "debug", icon: "debug-alt", title: "Run and Debug", key: "Ctrl+Shift+D" },
  { id: "extensions", icon: "extensions", title: "Extensions", key: "Ctrl+Shift+X" },
];

export default function ActivityBar() {
  const sideView = useStore((s) => s.sideView);
  const narrow = useNarrow();
  const visible = useStore((s) => (narrow ? s.mobileSidebar : s.sidebarVisible));
  const dirtyCount = useStore((s) => Object.values(s.dirty).filter(Boolean).length);
  const debugActive = useStore((s) => s.debug.active);
  const [menu, setMenu] = useState<"account" | "manage" | null>(null);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [menu]);

  const account: MenuItem[] = [
    { label: `${profile.name} (GitHub)`, run: () => A.openExternal(profile.github) },
    { label: "LinkedIn", run: () => A.openExternal(profile.linkedin) },
    { label: profile.email, run: () => A.openExternal(`mailto:${profile.email}`) },
    "-",
    { label: "Download Resume", run: A.downloadResume },
    { label: "Sign Out", run: () => A.notify({ severity: "info", message: "You can't sign out of a good portfolio. 😉" }, 4000) },
  ];
  const manage: MenuItem[] = [
    { label: "Command Palette...", key: "Ctrl+Shift+P", run: () => executeCommand("workbench.action.showCommands") },
    "-",
    { label: "Settings", key: "Ctrl+,", run: A.openSettings },
    { label: "Extensions", key: "Ctrl+Shift+X", run: () => A.showView("extensions") },
    { label: "Keyboard Shortcuts", key: "Ctrl+K Ctrl+S", run: A.openShortcuts },
    { label: "Themes", submenu: [{ label: "Color Theme", key: "Ctrl+K Ctrl+T", run: () => A.openQuick("theme") }] },
    "-",
    { label: "Check for Updates...", run: () => A.notify({ severity: "info", message: "Sujen is always updating. Current version: 2026.10 (AI Engineer, team lead edition)." }, 6000) },
  ];

  return (
    <nav className="activitybar" aria-label="Activity Bar">
      <div className="activity-top">
        {views.map((v) => (
          <button
            key={v.id}
            className={`activity-item ${visible && sideView === v.id ? "active" : ""}`}
            title={`${v.title} (${v.key})`}
            aria-label={v.title}
            onClick={() => A.showView(v.id, true)}
          >
            <Icon name={v.icon} />
            {v.id === "scm" && dirtyCount > 0 && <span className="activity-badge">{dirtyCount}</span>}
            {v.id === "debug" && debugActive && <span className="activity-badge dot" />}
          </button>
        ))}
      </div>
      <div className="activity-bottom">
        <div className="activity-menu-wrap">
          <button className="activity-item" title="Accounts" aria-label="Accounts" onMouseDown={(e) => { e.stopPropagation(); setMenu(menu === "account" ? null : "account"); }}>
            <Icon name="account" />
          </button>
          {menu === "account" && <Menu className="activity-menu" items={account} onClose={() => setMenu(null)} />}
        </div>
        <div className="activity-menu-wrap">
          <button className="activity-item" title="Manage" aria-label="Manage" onMouseDown={(e) => { e.stopPropagation(); setMenu(menu === "manage" ? null : "manage"); }}>
            <Icon name="settings-gear" />
          </button>
          {menu === "manage" && <Menu className="activity-menu" items={manage} onClose={() => setMenu(null)} />}
        </div>
      </div>
    </nav>
  );
}
