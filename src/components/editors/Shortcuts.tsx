import { useState } from "react";
import { commands, commandLabel, keyLabel } from "../../state/commands";

export default function Shortcuts() {
  const [q, setQ] = useState("");
  const list = commands.filter((c) => !q || `${commandLabel(c)} ${c.id} ${c.keys?.join(" ")}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="shortcuts-editor">
      <div className="settings-header">
        <div className="input-box big">
          <input placeholder="Type to search in keybindings" value={q} onChange={(e) => setQ(e.target.value)} spellCheck={false} aria-label="Search keybindings" />
        </div>
      </div>
      <div className="scroll shortcuts-table-wrap">
        <table className="shortcuts-table">
          <thead>
            <tr>
              <th>Command</th>
              <th>Keybinding</th>
              <th>When</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id} onDoubleClick={c.run} title="Double-click to run">
                <td>
                  {commandLabel(c)}
                  <div className="dim small">{c.id}</div>
                </td>
                <td>
                  {(c.keys ?? []).map((k) => (
                    <span key={k} className="keybinding">
                      {keyLabel(k).split(" ").map((chord, i) => (
                        <span key={i} className="chord">
                          {chord.split("+").map((part, j) => <kbd key={j}>{part}</kbd>)}
                        </span>
                      ))}
                    </span>
                  ))}
                  {!c.keys && <span className="dim">-</span>}
                </td>
                <td className="dim">{c.when ? "context" : ""}</td>
                <td className="dim">{c.id.startsWith("portfolio") ? "Extension" : "Default"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
