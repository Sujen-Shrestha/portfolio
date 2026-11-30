import { useState } from "react";
import { ActionButton, FileIcon, Icon, Section } from "../common";
import { baseName } from "../../data/files";
import { timeAgo } from "../../data/commits";
import { profile } from "../../data/profile";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";
import * as ed from "../../editor/monaco";
import { commitChanges } from "../../shell/commands";

export default function SourceControl() {
  const dirty = useStore((s) => s.dirty);
  const commits = useStore((s) => s.commits);
  const [message, setMessage] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const changed = Object.keys(dirty).filter((p) => dirty[p] && !p.startsWith("Untitled-"));

  const commit = () => {
    if (!changed.length) {
      A.notify({ severity: "info", message: "There are no changes to commit. Edit any file to try it out!" }, 5000);
      return;
    }
    if (!message.trim()) {
      A.notify({ severity: "warning", message: "Please provide a commit message." }, 4000);
      return;
    }
    commitChanges(message.trim(), changed);
    setMessage("");
    A.notify({ severity: "info", message: "Committed! (Locally. Pushing to Sujen's career requires an interview. 😄)" }, 5000);
  };

  return (
    <div className="scm-view">
      <Section
        title="Changes"
        grow
        badge={changed.length ? <span className="count-badge">{changed.length}</span> : undefined}
        actions={
          <>
            <ActionButton icon="check" title="Commit (Ctrl+Enter)" onClick={commit} />
            <ActionButton icon="refresh" title="Refresh" onClick={() => A.log("Git: refreshed")} />
            <ActionButton icon="discard" title="Discard All Changes" onClick={() => changed.forEach(ed.revertPath)} />
          </>
        }
      >
        <div className="scm-input">
          <textarea
            placeholder="Message (Ctrl+Enter to commit)"
            value={message}
            rows={Math.min(5, message.split("\n").length)}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                commit();
              }
            }}
          />
          <button className="btn primary commit-btn" onClick={commit}>
            <Icon name="check" /> Commit
          </button>
        </div>
        {changed.length ? (
          changed.map((p) => (
            <div key={p} className="tree-row scm-change" onClick={() => A.openDiff(p)} title={`${p} • Modified`}>
              <FileIcon path={p} />
              <span className="tree-label">{baseName(p)}</span>
              <span className="tree-desc">{p.includes("/") ? p.split("/").slice(0, -1).join("/") : ""}</span>
              <span className="row-actions">
                <ActionButton icon="go-to-file" title="Open File" onClick={() => A.openFile(p)} />
                <ActionButton icon="discard" title="Discard Changes" onClick={() => ed.revertPath(p)} />
              </span>
              <span className="scm-status">M</span>
            </div>
          ))
        ) : (
          <div className="empty-hint">No changes yet. Edit any file and it will show up here, with a diff, discard, and commit.</div>
        )}
      </Section>
      <Section title="Graph" grow>
        <div className="scm-graph">
          {commits.map((c, i) => (
            <div key={c.hash} className={`graph-row ${expanded === c.hash ? "expanded" : ""}`} onClick={() => setExpanded(expanded === c.hash ? null : c.hash)} title={`${c.message}\n${profile.name}, ${new Date(c.date).toDateString()}`}>
              <div className="graph-lane">
                <span className={`graph-line ${i === 0 ? "first" : ""} ${i === commits.length - 1 ? "last" : ""}`} />
                <span className={`graph-dot ${c.tags?.some((t) => t.startsWith("HEAD")) ? "head" : ""}`} />
              </div>
              <div className="graph-body">
                <div className="graph-msg">
                  <span className="graph-text">{c.message}</span>
                  {c.tags?.map((t) => (
                    <span key={t} className={`graph-tag ${t.startsWith("HEAD") ? "head" : t.startsWith("origin") ? "remote" : ""}`}>
                      <Icon name={t.startsWith("v") ? "tag" : t.startsWith("origin") ? "cloud" : "git-branch"} /> {t.replace("HEAD -> ", "")}
                    </span>
                  ))}
                </div>
                {expanded === c.hash && (
                  <div className="graph-detail">
                    <div><span className="avatar">S</span> <b>{profile.name}</b> · {timeAgo(c.date)} ({new Date(c.date).toDateString()})</div>
                    {c.body && <div className="graph-detail-body">{c.body}</div>}
                    <div className="tree-desc">{c.hash}</div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
