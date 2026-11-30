import { useState } from "react";
import { Icon } from "../common";
import { useStore, type Settings } from "../../state/store";
import * as A from "../../state/actions";
import { allThemes } from "../../themes";

type Row = { key: keyof Settings; group: string; title: string; id: string; desc: string; type: "bool" | "number" | "select"; options?: [string, string][] };

const rows: Row[] = [
  { key: "theme", group: "Workbench", id: "workbench.colorTheme", title: "Color Theme", desc: "Specifies the color theme used in the workbench.", type: "select", options: allThemes.map((t) => [t.id, t.label]) },
  { key: "showWelcome", group: "Workbench", id: "workbench.startupEditor", title: "Startup Editor", desc: "Show the Welcome page when the portfolio opens.", type: "bool" },
  { key: "fontSize", group: "Editor", id: "editor.fontSize", title: "Font Size", desc: "Controls the font size in pixels.", type: "number" },
  { key: "minimap", group: "Editor", id: "editor.minimap.enabled", title: "Minimap: Enabled", desc: "Controls whether the minimap is shown.", type: "bool" },
  { key: "wordWrap", group: "Editor", id: "editor.wordWrap", title: "Word Wrap", desc: "Controls how lines should wrap.", type: "bool" },
  { key: "stickyScroll", group: "Editor", id: "editor.stickyScroll.enabled", title: "Sticky Scroll: Enabled", desc: "Shows the nested current scopes during the scroll at the top of the editor.", type: "bool" },
  { key: "fontLigatures", group: "Editor", id: "editor.fontLigatures", title: "Font Ligatures", desc: "Enables font ligatures (if your font supports them).", type: "bool" },
  { key: "cursorBlinking", group: "Editor", id: "editor.cursorBlinking", title: "Cursor Blinking", desc: "Control the cursor animation style.", type: "select", options: ["blink", "smooth", "phase", "expand", "solid"].map((x) => [x, x]) },
];

export default function SettingsEditor() {
  const settings = useStore((s) => s.settings);
  const [q, setQ] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const visible = rows.filter((r) => (!group || r.group === group) && (!q || `${r.title} ${r.id} ${r.desc}`.toLowerCase().includes(q.toLowerCase())));
  const groups = [...new Set(rows.map((r) => r.group))];

  return (
    <div className="settings-editor">
      <div className="settings-header">
        <div className="input-box big">
          <input placeholder="Search settings" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} aria-label="Search settings" />
          <span className="settings-count">{visible.length} Settings Found</span>
        </div>
        <div className="settings-scope">
          <span className="active">User</span>
          <span>Workspace</span>
        </div>
      </div>
      <div className="settings-body">
        <nav className="settings-toc">
          <div className={`toc-item ${!group ? "active" : ""}`} onClick={() => setGroup(null)}>Commonly Used</div>
          {groups.map((g) => (
            <div key={g} className={`toc-item ${group === g ? "active" : ""}`} onClick={() => setGroup(g)}>
              <Icon name="chevron-right" /> {g}
            </div>
          ))}
        </nav>
        <div className="settings-list scroll">
          {visible.map((r) => (
            <div key={r.key} className="setting-row">
              <div className="setting-title">
                {r.group}: <b>{r.title}</b>
              </div>
              <div className="setting-id dim">{r.id}</div>
              {r.type === "bool" ? (
                <label className="setting-bool">
                  <input type="checkbox" checked={!!settings[r.key]} onChange={(e) => A.updateSettings({ [r.key]: e.target.checked } as Partial<Settings>)} />
                  {r.desc}
                </label>
              ) : (
                <>
                  <div className="setting-desc">{r.desc}</div>
                  {r.type === "number" ? (
                    <input className="setting-input" type="number" min={9} max={28} value={settings[r.key] as number} onChange={(e) => A.updateSettings({ [r.key]: Math.min(28, Math.max(9, Number(e.target.value) || 14)) } as Partial<Settings>)} />
                  ) : (
                    <select
                      className="setting-input"
                      value={settings[r.key] as string}
                      onChange={(e) => (r.key === "theme" ? A.setTheme(e.target.value) : A.updateSettings({ [r.key]: e.target.value } as Partial<Settings>))}
                    >
                      {r.options!.map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </select>
                  )}
                </>
              )}
            </div>
          ))}
          {!visible.length && <div className="empty-hint">No settings found.</div>}
        </div>
      </div>
    </div>
  );
}
