import { useState } from "react";
import { ActionButton, Icon, Section, useContextMenu } from "../common";
import { extensions, type Extension } from "../../data/extensions";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";

export function ExtIcon({ ext, size = 42 }: { ext: Extension; size?: number }) {
  const { path, hex, letter } = ext.icon;
  if (path)
    return (
      <span className="ext-icon" style={{ width: size, height: size }}>
        <svg viewBox="0 0 24 24" width={size * 0.78} height={size * 0.78} aria-hidden>
          <path d={path} fill={`#${hex}`} />
        </svg>
      </span>
    );
  return (
    <span className="ext-icon letter" style={{ width: size, height: size, background: `#${hex}`, fontSize: size * (letter && letter.length > 2 ? 0.3 : 0.42) }}>
      {letter}
    </span>
  );
}

export const Stars = ({ n }: { n: number }) => (
  <span className="stars" title={`Proficiency ${n}/5`}>
    {Array.from({ length: 5 }, (_, i) => (
      <Icon key={i} name={i < n ? "star-full" : "star-empty"} />
    ))}
  </span>
);

export default function Extensions() {
  const [q, setQ] = useState("");
  const extState = useStore((s) => s.extState);
  const activeTab = useStore((s) => s.activeTab);
  const ctx = useContextMenu();
  const status = (e: Extension) => extState[e.id] ?? (e.recommended ? "uninstalled" : "enabled");
  const match = (e: Extension) => !q || [e.name, e.description, ...e.categories].join(" ").toLowerCase().includes(q.toLowerCase().replace(/^@\w+\s*/, ""));
  const installed = extensions.filter((e) => status(e) !== "uninstalled" && match(e));
  const recommended = extensions.filter((e) => status(e) === "uninstalled" && match(e));

  const row = (e: Extension) => {
    const st = status(e);
    return (
      <div
        key={e.id}
        className={`ext-row ${st === "disabled" ? "disabled" : ""} ${activeTab === `ext:${e.id}` ? "selected" : ""}`}
        onClick={() => A.openExtension(e.id)}
        onContextMenu={(ev) =>
          ctx.open(ev, [
            st === "uninstalled" ? { label: "Install", run: () => A.setExtensionState(e.id, "enabled") } : st === "disabled" ? { label: "Enable", run: () => A.setExtensionState(e.id, "enabled") } : { label: "Disable", run: () => A.setExtensionState(e.id, "disabled") },
            ...(st !== "uninstalled" ? [{ label: "Uninstall", run: () => A.setExtensionState(e.id, "uninstalled") }] : []),
            "-",
            { label: "Copy Extension ID", run: () => navigator.clipboard?.writeText(e.id) },
          ])
        }
      >
        <ExtIcon ext={e} />
        <div className="ext-info">
          <div className="ext-title">
            <span className="ext-name">{e.name}</span>
            {st === "disabled" && <span className="ext-flag">Disabled</span>}
            <span className="ext-stats">
              {e.usedIn > 0 && (
                <span title={`Used in ${e.usedIn} projects`}>
                  <Icon name="folder" /> {e.usedIn}
                </span>
              )}
              <span title={`Proficiency ${e.rating}/5`}>
                <Icon name="star-full" /> {e.rating}
              </span>
            </span>
          </div>
          <div className="ext-desc">{e.description}</div>
          <div className="ext-footer">
            <span className="ext-publisher">
              <Icon name="verified-filled" className="verified" /> {e.publisher}
            </span>
            {st === "uninstalled" ? (
              <button className="btn primary tiny" onClick={(ev) => { ev.stopPropagation(); A.setExtensionState(e.id, "enabled"); }}>Install</button>
            ) : (
              <ActionButton icon="gear" title="Manage" onClick={() => A.setExtensionState(e.id, st === "disabled" ? "enabled" : "disabled")} />
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="extensions-view">
      <div className="ext-search">
        <div className="input-box">
          <input placeholder="Search Extensions in Marketplace" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} aria-label="Search extensions" />
          {q && <button className="input-toggle" title="Clear" onClick={() => setQ("")}><Icon name="clear-all" /></button>}
          <button className="input-toggle" title="Filter Extensions..." onClick={() => setQ("@installed ")}><Icon name="filter" /></button>
        </div>
      </div>
      <Section title="Installed" grow badge={<span className="count-badge">{installed.length}</span>}>
        {installed.map(row)}
        {!installed.length && <div className="empty-hint">No extensions found.</div>}
      </Section>
      <Section title="Recommended" badge={recommended.length ? <span className="count-badge">{recommended.length}</span> : undefined}>
        {recommended.map(row)}
        {!recommended.length && <div className="empty-hint">All recommendations installed. 🎉</div>}
      </Section>
      {ctx.node}
    </div>
  );
}
