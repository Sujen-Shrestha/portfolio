import { useEffect, useRef, useState } from "react";
import { ActionButton, FileIcon, Icon } from "./common";
import { setState, useStore, type PanelTab } from "../state/store";
import * as A from "../state/actions";
import * as ed from "../editor/monaco";
import { terminal } from "../shell/terminal";
import { calc } from "../shell/calc";
import { profile, skills } from "../data/profile";

const tabs: { id: PanelTab; label: string }[] = [
  { id: "problems", label: "Problems" },
  { id: "output", label: "Output" },
  { id: "debug", label: "Debug Console" },
  { id: "terminal", label: "Terminal" },
  { id: "ports", label: "Ports" },
];

function Problems() {
  useStore((s) => s.problems);
  const markers = ed.allMarkers();
  const byFile = new Map<string, typeof markers>();
  for (const m of markers) {
    const p = ed.pathOfUri(m.resource) ?? m.resource.path;
    byFile.set(p, [...(byFile.get(p) ?? []), m]);
  }
  if (!markers.length) return <div className="panel-empty">No problems have been detected in the workspace.</div>;
  const sevIcon = (s: number) => (s === 8 ? ["error", "var(--error-fg)"] : s === 4 ? ["warning", "var(--warning-fg)"] : ["info", "var(--info-fg)"]);
  return (
    <div className="problems scroll">
      {[...byFile.entries()].map(([path, ms]) => (
        <div key={path}>
          <div className="tree-row problem-file">
            <Icon name="chevron-down" className="twistie" />
            <FileIcon path={path} />
            <span className="tree-label">{path.split("/").pop()}</span>
            <span className="tree-desc">{path.includes("/") ? path.split("/").slice(0, -1).join("/") : ""}</span>
            <span className="count-badge">{ms.length}</span>
          </div>
          {ms.map((m, i) => {
            const [icon, color] = sevIcon(m.severity);
            return (
              <div key={i} className="tree-row problem-row" onClick={() => A.openFile(path, { line: m.startLineNumber, col: m.startColumn, endLine: m.endLineNumber, endCol: m.endColumn })}>
                <Icon name={icon} style={{ color }} />
                <span className="tree-label">{m.message}</span>
                <span className="tree-desc">
                  {m.source}
                  {m.code ? `(${typeof m.code === "string" ? m.code : m.code.value})` : ""} [Ln {m.startLineNumber}, Col {m.startColumn}]
                </span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Output() {
  const lines = useStore((s) => s.output);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.scrollTo({ top: ref.current.scrollHeight }), [lines]);
  return (
    <div className="output scroll mono" ref={ref}>
      {lines.length ? lines.map((l, i) => <div key={i}>{l}</div>) : <div className="dim">Portfolio output will appear here as you explore.</div>}
    </div>
  );
}

function DebugConsole() {
  const lines = useStore((s) => s.debugConsole);
  const [input, setInput] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.scrollTo({ top: ref.current.scrollHeight }), [lines]);
  const evaluate = (expr: string) => {
    A.consoleOut("in", expr);
    const vars: Record<string, unknown> = { name: profile.name, role: profile.role, location: profile.location, skills, open_to_work: true, years_experience: 4 };
    const key = expr.replace(/^self\./, "").trim();
    if (key in vars) return A.consoleOut("out", JSON.stringify(vars[key], null, 2).replace(/^"|"$/g, "'"));
    const v = calc(expr);
    A.consoleOut(v === null ? "err" : "out", v === null ? `NameError: name '${expr}' is not defined. Try: name, role, skills, open_to_work, 6 * 7` : String(v));
  };
  return (
    <div className="debug-console">
      <div className="scroll mono debug-lines" ref={ref}>
        {lines.map((l, i) => (
          <div key={i} className={`dc-${l.kind}`}>
            {l.kind === "in" && <Icon name="chevron-right" />} {l.text}
          </div>
        ))}
        {!lines.length && <div className="dim">Start debugging (F5) or evaluate an expression below: try <code>skills</code> or <code>6 * 7</code>.</div>}
      </div>
      <div className="dc-input">
        <Icon name="chevron-right" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && input.trim()) {
              evaluate(input.trim());
              setInput("");
            }
          }}
          placeholder="Evaluate expression"
          spellCheck={false}
          aria-label="Debug console input"
        />
      </div>
    </div>
  );
}

function Ports() {
  return (
    <div className="ports scroll">
      <table>
        <thead>
          <tr>
            <th>Port</th>
            <th>Forwarded Address</th>
            <th>Running Process</th>
            <th>Origin</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><Icon name="radio-tower" style={{ color: "var(--added)" }} /> 8080</td>
            <td><a onClick={() => A.openExternal(profile.website)}>{profile.website.replace("https://", "")}</a></td>
            <td>nginx: serving this portfolio</td>
            <td>Cloudflare Tunnel</td>
          </tr>
          <tr>
            <td><Icon name="radio-tower" style={{ color: "var(--added)" }} /> 22</td>
            <td className="dim">private</td>
            <td>sshd</td>
            <td>LAN only</td>
          </tr>
        </tbody>
      </table>
      <p className="dim ports-note">This site runs on an old Ubuntu laptop in Kathmandu. Cloudflare Tunnel connects it to the internet, so no router ports are open.</p>
    </div>
  );
}

function TerminalView({ visible }: { visible: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!el.current) return;
    terminal.attach(el.current);
    const ro = new ResizeObserver(() => terminal.fit());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (visible) requestAnimationFrame(() => terminal.fit());
  }, [visible]);
  return <div ref={el} className="terminal-host" style={{ display: visible ? "block" : "none" }} onClick={() => terminal.focus()} />;
}

export default function Panel({ height }: { height: number }) {
  const tab = useStore((s) => s.panelTab);
  const maximized = useStore((s) => s.panelMaximized);
  const problems = useStore((s) => s.problems);
  const count = problems.errors + problems.warnings + problems.infos;

  return (
    <section className="panel" style={maximized ? { flex: 1 } : { height }} aria-label="Panel">
      <div className="panel-header">
        <div className="panel-tabs" role="tablist">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`panel-tab ${tab === t.id ? "active" : ""}`} onClick={() => A.showPanel(t.id)}>
              {t.label.toUpperCase()}
              {t.id === "problems" && count > 0 && <span className="count-badge">{count}</span>}
            </button>
          ))}
        </div>
        <div className="panel-actions">
          {tab === "terminal" && (
            <>
              <span className="terminal-label"><Icon name="terminal-bash" /> sujsh</span>
              <ActionButton icon="add" title="New Terminal (Ctrl+Shift+`)" onClick={() => terminal.reset()} />
              <ActionButton icon="trash" title="Kill Terminal" onClick={() => { terminal.reset(); setState({ panelVisible: false }); }} />
            </>
          )}
          {(tab === "output" || tab === "debug") && <ActionButton icon="clear-all" title="Clear" onClick={() => setState(tab === "output" ? { output: [] } : { debugConsole: [] })} />}
          <ActionButton icon={maximized ? "chevron-down" : "chevron-up"} title={maximized ? "Restore Panel Size" : "Maximize Panel Size"} onClick={() => setState({ panelMaximized: !maximized })} />
          <ActionButton icon="close" title="Hide Panel (Ctrl+J)" onClick={() => setState({ panelVisible: false, panelMaximized: false })} />
        </div>
      </div>
      <div className="panel-body">
        {tab === "problems" && <Problems />}
        {tab === "output" && <Output />}
        {tab === "debug" && <DebugConsole />}
        {tab === "ports" && <Ports />}
        <TerminalView visible={tab === "terminal"} />
      </div>
    </section>
  );
}
