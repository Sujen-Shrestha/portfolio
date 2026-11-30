import { useEffect, useMemo, useState } from "react";
import { FileIcon, Icon } from "../common";
import { files, baseName } from "../../data/files";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";
import * as ed from "../../editor/monaco";

type Match = { line: number; col: number; len: number; text: string };

export default function Search() {
  const [query, setQuery] = useState("");
  const [replace, setReplace] = useState("");
  const [showReplace, setShowReplace] = useState(false);
  const [matchCase, setMatchCase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [regex, setRegex] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const version = useStore((s) => s.dirty);

  const { results, error } = useMemo(() => {
    if (!query) return { results: [] as [string, Match[]][], error: "" };
    let re: RegExp;
    try {
      const src = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      re = new RegExp(wholeWord ? `\\b${src}\\b` : src, matchCase ? "g" : "gi");
    } catch (e) {
      return { results: [], error: (e as Error).message };
    }
    const out: [string, Match[]][] = [];
    for (const f of files) {
      const model = ed.getModel(f.path);
      if (!model) continue;
      const matches: Match[] = [];
      model.getLinesContent().forEach((text, i) => {
        re.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = re.exec(text)) && matches.length < 200) {
          if (!m[0].length) { re.lastIndex++; continue; }
          matches.push({ line: i + 1, col: m.index + 1, len: m[0].length, text });
        }
      });
      if (matches.length) out.push([f.path, matches]);
    }
    return { results: out, error: "" };
  }, [query, matchCase, wholeWord, regex, version]);

  useEffect(() => {
    if (results.length) A.achieve("search");
  }, [results]);

  const total = results.reduce((n, [, m]) => n + m.length, 0);

  const replaceAll = () => {
    if (!total) return;
    const src = regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(wholeWord ? `\\b${src}\\b` : src, matchCase ? "g" : "gi");
    for (const [path] of results) {
      const model = ed.getModel(path)!;
      model.pushEditOperations([], [{ range: model.getFullModelRange(), text: model.getValue().replace(re, replace) }], () => null);
    }
    A.notify({ severity: "info", message: `Replaced ${total} occurrence${total > 1 ? "s" : ""} across ${results.length} file${results.length > 1 ? "s" : ""}. Review them in Source Control.`, actions: [{ label: "Open Source Control", primary: true, run: () => A.showView("scm") }] }, 7000);
  };

  const preview = (m: Match) => {
    const start = Math.max(0, m.col - 1 - 24);
    const before = (start > 0 ? "…" : "") + m.text.slice(start, m.col - 1).trimStart();
    const hit = m.text.slice(m.col - 1, m.col - 1 + m.len);
    const after = m.text.slice(m.col - 1 + m.len, m.col - 1 + m.len + 80);
    return (
      <>
        {before}
        <span className={`search-hit ${showReplace && replace !== "" ? "strike" : ""}`}>{hit}</span>
        {showReplace && replace !== "" && <span className="search-replace">{replace}</span>}
        {after}
      </>
    );
  };

  return (
    <div className="search-view">
      <div className="search-inputs">
        <button className="action-btn search-toggle-replace" title="Toggle Replace" onClick={() => setShowReplace(!showReplace)}>
          <Icon name={showReplace ? "chevron-down" : "chevron-right"} />
        </button>
        <div className="search-fields">
          <div className="input-box">
            <input placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" spellCheck={false} />
            <button className={`input-toggle ${matchCase ? "on" : ""}`} title="Match Case" onClick={() => setMatchCase(!matchCase)}><Icon name="case-sensitive" /></button>
            <button className={`input-toggle ${wholeWord ? "on" : ""}`} title="Match Whole Word" onClick={() => setWholeWord(!wholeWord)}><Icon name="whole-word" /></button>
            <button className={`input-toggle ${regex ? "on" : ""}`} title="Use Regular Expression" onClick={() => setRegex(!regex)}><Icon name="regex" /></button>
          </div>
          {showReplace && (
            <div className="input-box">
              <input placeholder="Replace" value={replace} onChange={(e) => setReplace(e.target.value)} aria-label="Replace" spellCheck={false} />
              <button className="input-toggle" title="Replace All" onClick={replaceAll} disabled={!total}><Icon name="replace-all" /></button>
            </div>
          )}
        </div>
      </div>
      {error && <div className="search-message error">{error}</div>}
      {query && !error && (
        <div className="search-message">
          {total ? `${total} result${total > 1 ? "s" : ""} in ${results.length} file${results.length > 1 ? "s" : ""}` : "No results found. Review your settings for configured exclusions and check your gitignore files."}
        </div>
      )}
      {!query && <div className="search-message dim">Try searching for <a onClick={() => setQuery("LangGraph")}>LangGraph</a>, <a onClick={() => setQuery("Qdrant")}>Qdrant</a> or <a onClick={() => setQuery("TODO")}>TODO</a>.</div>}
      <div className="search-results">
        {results.map(([path, matches]) => (
          <div key={path}>
            <div className="tree-row search-file" onClick={() => setCollapsed({ ...collapsed, [path]: !collapsed[path] })}>
              <Icon name={collapsed[path] ? "chevron-right" : "chevron-down"} className="twistie" />
              <FileIcon path={path} />
              <span className="tree-label">{baseName(path)}</span>
              <span className="tree-desc">{path.includes("/") ? path.split("/").slice(0, -1).join("/") : ""}</span>
              <span className="count-badge">{matches.length}</span>
            </div>
            {!collapsed[path] &&
              matches.map((m, i) => (
                <div key={i} className="tree-row search-match" title={m.text.trim()} onClick={() => A.openFile(path, { preview: true, line: m.line, col: m.col, endLine: m.line, endCol: m.col + m.len })}>
                  <span className="search-line">{preview(m)}</span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </div>
  );
}
