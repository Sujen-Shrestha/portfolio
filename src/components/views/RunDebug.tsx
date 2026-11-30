import { Icon, Section } from "../common";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";
import * as ed from "../../editor/monaco";

export default function RunDebug() {
  const debug = useStore((s) => s.debug);
  const breakpoints = useStore((s) => s.breakpoints);
  const bpList = Object.entries(breakpoints).flatMap(([path, lines]) => lines.map((line) => ({ path, line })));

  const bpSection = (
    <Section title="Breakpoints" badge={bpList.length ? <span className="count-badge">{bpList.length}</span> : undefined}>
      {bpList.length ? (
        bpList.map((b) => (
          <div key={`${b.path}:${b.line}`} className="tree-row" style={{ paddingLeft: 12 }} onClick={() => A.openFile(b.path, { line: b.line })}>
            <input type="checkbox" checked readOnly onClick={(e) => { e.stopPropagation(); ed.toggleBreakpoint(b.path, b.line); }} title="Remove breakpoint" />
            <span className="bp-dot" />
            <span className="tree-label">{b.path.split("/").pop()}</span>
            <span className="tree-desc">{b.line}</span>
          </div>
        ))
      ) : (
        <div className="empty-hint">Click in the gutter left of a line number in main.py to add a breakpoint.</div>
      )}
    </Section>
  );

  if (!debug.active) {
    return (
      <div className="debug-view">
        <div className="debug-config">
          <button className="action-btn debug-start" title="Start Debugging (F5)" onClick={A.startDebugging}>
            <Icon name="debug-start" />
          </button>
          <select aria-label="Debug configuration" defaultValue="portfolio">
            <option value="portfolio">Python: Portfolio (main.py)</option>
          </select>
          <button className="action-btn" title="Open launch.json" onClick={() => A.notify({ severity: "info", message: "launch.json: { \"program\": \"src/main.py\", \"coffee\": true }" }, 5000)}>
            <Icon name="gear" />
          </button>
        </div>
        <div className="debug-welcome">
          <button className="btn primary wide" onClick={A.startDebugging}>Run and Debug</button>
          <p>Steps through <a onClick={() => A.openFile("src/main.py")}>main.py</a> and pauses on your breakpoints. Watch the variables fill in as Sujen's portfolio initializes.</p>
          <button className="btn secondary wide" onClick={() => { A.achieve("runMain"); A.runFile("src/main.py"); }}>Run Without Debugging</button>
          <p className="dim">Shortcuts: F5 start/continue · F10 step over · F9 toggle breakpoint · Shift+F5 stop</p>
        </div>
        {bpSection}
      </div>
    );
  }

  return (
    <div className="debug-view">
      <Section title="Variables" grow>
        <div className="tree-row" style={{ paddingLeft: 8 }}>
          <Icon name="chevron-down" className="twistie" />
          <span className="tree-label">Locals</span>
        </div>
        {Object.entries(debug.vars).map(([k, v]) => (
          <div key={k} className="tree-row var-row" style={{ paddingLeft: 28 }}>
            <span className="var-name">{k}</span>: <span className={`var-value ${/^'/.test(v) ? "str" : /^\d|True|False/.test(v) ? "num" : ""}`}>{v}</span>
          </div>
        ))}
        {!Object.keys(debug.vars).length && <div className="empty-hint">{debug.paused ? "No locals yet" : "Running..."}</div>}
      </Section>
      <Section title="Watch">
        <div className="tree-row var-row" style={{ paddingLeft: 20 }}><span className="var-name">coffee_level</span>: <span className="var-value num">4 cups</span></div>
        <div className="tree-row var-row" style={{ paddingLeft: 20 }}><span className="var-name">open_to_work</span>: <span className="var-value num">True</span></div>
      </Section>
      <Section title="Call Stack">
        <div className="tree-row" style={{ paddingLeft: 8 }}>
          <Icon name="debug-stackframe" className="symbol-icon" />
          <span className="tree-label">MainThread</span>
          <span className="callstack-state">{debug.paused ? "PAUSED ON BREAKPOINT" : "RUNNING"}</span>
        </div>
        {debug.paused && (
          <div className="tree-row selected" style={{ paddingLeft: 28 }} onClick={() => A.openFile("src/main.py", { line: debug.line ?? 1 })}>
            <span className="tree-label">{debug.step <= 7 ? "Portfolio.__init__" : "Portfolio.render"}</span>
            <span className="tree-desc">main.py {debug.line}:1</span>
          </div>
        )}
        <div className="tree-row" style={{ paddingLeft: 28 }}>
          <span className="tree-label dim">&lt;module&gt;</span>
          <span className="tree-desc">main.py</span>
        </div>
      </Section>
      {bpSection}
    </div>
  );
}

export function DebugToolbar() {
  const debug = useStore((s) => s.debug);
  if (!debug.active) return null;
  return (
    <div className="debug-toolbar" role="toolbar" aria-label="Debug toolbar">
      <span className="debug-grip"><Icon name="gripper" /></span>
      <button className="action-btn" title="Continue (F5)" onClick={A.debugContinue} disabled={!debug.paused}><Icon name="debug-continue" style={{ color: "#75BEFF" }} /></button>
      <button className="action-btn" title="Step Over (F10)" onClick={A.debugStep} disabled={!debug.paused}><Icon name="debug-step-over" style={{ color: "#75BEFF" }} /></button>
      <button className="action-btn" title="Step Into (F11)" onClick={A.debugStep} disabled={!debug.paused}><Icon name="debug-step-into" style={{ color: "#75BEFF" }} /></button>
      <button className="action-btn" title="Step Out (Shift+F11)" onClick={A.debugContinue} disabled={!debug.paused}><Icon name="debug-step-out" style={{ color: "#75BEFF" }} /></button>
      <button className="action-btn" title="Restart (Ctrl+Shift+F5)" onClick={A.restartDebugging}><Icon name="debug-restart" style={{ color: "#89D185" }} /></button>
      <button className="action-btn" title="Stop (Shift+F5)" onClick={A.stopDebugging}><Icon name="debug-stop" style={{ color: "#F48771" }} /></button>
    </div>
  );
}
