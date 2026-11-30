import { useState } from "react";
import { marked } from "marked";
import { extensions } from "../../data/extensions";
import { projects } from "../../data/profile";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";
import { ExtIcon, Stars } from "../views/Extensions";
import { Icon } from "../common";

export default function ExtensionPage({ id }: { id: string }) {
  const ext = extensions.find((e) => e.id === id)!;
  const st = useStore((s) => s.extState[id]) ?? (ext.recommended ? "uninstalled" : "enabled");
  const [tab, setTab] = useState<"details" | "features" | "changelog">("details");
  const keyword = ext.name.split(/[\s/]/)[0].toLowerCase();
  const related = projects.filter((p) => [...p.tech, p.description, p.title].join(" ").toLowerCase().includes(keyword));

  return (
    <div className="ext-page scroll">
      <div className="ext-page-header">
        <ExtIcon ext={ext} size={110} />
        <div className="ext-page-meta">
          <h1>
            {ext.name} <span className="ext-page-id">{ext.id}</span>
          </h1>
          <div className="ext-page-sub">
            <span className="ext-publisher-link">
              <Icon name="verified-filled" className="verified" /> {ext.publisher}
            </span>
            <span className="sep">|</span>
            {ext.usedIn > 0 ? <span><Icon name="folder" /> {ext.usedIn} projects</span> : <span><Icon name="sparkle" /> New</span>}
            <span className="sep">|</span>
            <Stars n={ext.rating} />
            <span className="sep">|</span>
            <span>since {ext.since}</span>
          </div>
          <p className="ext-page-desc">{ext.description}</p>
          <div className="ext-page-actions">
            {st === "uninstalled" ? (
              <button className="btn primary" onClick={() => A.setExtensionState(id, "enabled")}>Install</button>
            ) : (
              <>
                <button className="btn secondary" onClick={() => A.setExtensionState(id, st === "disabled" ? "enabled" : "disabled")}>{st === "disabled" ? "Enable" : "Disable"}</button>
                <button className="btn secondary" onClick={() => A.setExtensionState(id, "uninstalled")}>Uninstall</button>
              </>
            )}
            {st === "enabled" && !ext.recommended && <span className="dim">This extension is enabled globally.</span>}
          </div>
        </div>
      </div>
      <div className="ext-page-tabs">
        {(["details", "features", "changelog"] as const).map((t) => (
          <button key={t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t.toUpperCase()}</button>
        ))}
      </div>
      <div className="ext-page-body">
        <div className="ext-page-content markdown">
          {tab === "details" && <div dangerouslySetInnerHTML={{ __html: marked.parse(`# ${ext.name}\n\n${ext.details}`) as string }} />}
          {tab === "features" && (
            <>
              <h2>Used in</h2>
              {related.length ? (
                <ul>
                  {related.map((p) => (
                    <li key={p.title}>
                      <a onClick={() => A.openExternal(p.url)}>{p.title}</a> <span className="dim">({p.year})</span>: {p.description}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dim">Used in client and employer projects (see experience.py).</p>
              )}
            </>
          )}
          {tab === "changelog" && (
            <>
              <h2>Changelog</h2>
              <h3>{new Date().getFullYear()}.x</h3>
              <ul><li>Still using it daily in production work.</li></ul>
              <h3>{ext.since}.0</h3>
              <ul><li>First used by Sujen.</li></ul>
            </>
          )}
        </div>
        <aside className="ext-page-side">
          <h3>Categories</h3>
          <div className="ext-cats">{ext.categories.map((c) => <span key={c} className="ext-cat">{c}</span>)}</div>
          <h3>More Info</h3>
          <dl>
            <dt>Identifier</dt><dd>{ext.id}</dd>
            <dt>First used</dt><dd>{ext.since}</dd>
            <dt>Proficiency</dt><dd>{ext.rating} / 5</dd>
          </dl>
        </aside>
      </div>
    </div>
  );
}
