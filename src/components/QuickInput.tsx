import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FileIcon, Icon, fuzzy, highlightMatch } from "./common";
import { getState, setState, useStore } from "../state/store";
import { commands, commandLabel, keyLabel } from "../state/commands";
import { files } from "../data/files";
import { allThemes } from "../themes";
import * as A from "../state/actions";
import * as ed from "../editor/monaco";

type Item = { id: string; label: string; positions: number[]; icon?: ReactNode; desc?: string; detail?: ReactNode; group?: string; run: () => void; preview?: () => void };

const recent: string[] = [];

export default function QuickInput() {
  const quick = useStore((s) => s.quick);
  const [value, setValue] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const originalTheme = useRef<string>("");

  useLayoutEffect(() => {
    if (!quick) return;
    const v = quick.mode === "commands" ? ">" + quick.value.replace(/^>/, "") : quick.value;
    setValue(v);
    setSel(0);
    originalTheme.current = getState().settings.theme;
    inputRef.current?.focus();
  }, [quick]);

  const mode = !quick ? null : quick.mode === "theme" ? "theme" : value.startsWith(">") ? "commands" : value.startsWith(":") ? "line" : value.startsWith("@") ? "symbols" : value.startsWith("?") ? "help" : "files";
  const q = mode === "files" || mode === "theme" ? value : value.slice(1).trim();

  const items: Item[] = useMemo(() => {
    if (!mode) return [];
    if (mode === "theme")
      return allThemes
        .map((t) => ({ t, pos: fuzzy(q, t.label) }))
        .filter((x) => x.pos)
        .map(({ t, pos }) => ({
          id: t.id, label: t.label, positions: pos!, group: t.type === "dark" ? "dark themes" : "light themes",
          desc: t.id === originalTheme.current ? "current" : undefined,
          run: () => A.setTheme(t.id), preview: () => A.setTheme(t.id, true),
        }));
    if (mode === "commands") {
      const avail = commands.filter((c) => !c.when || c.when());
      const scored = avail.map((c) => ({ c, pos: fuzzy(q, commandLabel(c)) })).filter((x) => x.pos);
      scored.sort((a, b) => (recent.indexOf(b.c.id) + 1 || 0) - (recent.indexOf(a.c.id) + 1 || 0));
      return scored.map(({ c, pos }) => ({
        id: c.id, label: commandLabel(c), positions: pos!, group: recent.includes(c.id) ? "recently used" : undefined,
        detail: c.keys?.[0] ? <span className="qi-keys">{keyLabel(c.keys[0]).split(" ").map((ch, i) => <span key={i} className="chord">{ch.split("+").map((k, j) => <kbd key={j}>{k}</kbd>)}</span>)}</span> : undefined,
        run: () => {
          const at = recent.indexOf(c.id);
          if (at >= 0) recent.splice(at, 1);
          recent.unshift(c.id);
          c.run();
        },
      }));
    }
    if (mode === "line") {
      const path = A.activePath();
      const max = path ? ed.getModel(path)?.getLineCount() ?? 0 : 0;
      if (!path) return [{ id: "none", label: "Open a text editor first to go to a line.", positions: [], run: () => {} }];
      const [l, c] = q.split(/[:,]/).map((x) => parseInt(x, 10));
      if (!l) return [{ id: "hint", label: `Current Line: ${getState().cursor.line}, Character: ${getState().cursor.col}. Type a line number between 1 and ${max} to navigate to.`, positions: [], run: () => {} }];
      const line = Math.min(Math.max(1, l), max);
      return [{ id: "go", label: `Go to line ${line}${c ? `, character ${c}` : ""}.`, positions: [], run: () => A.openFile(path, { line, col: c || 1 }) }];
    }
    if (mode === "symbols") {
      const path = A.activePath();
      if (!path) return [{ id: "none", label: "To go to a symbol, first open a text editor with symbol information.", positions: [], run: () => {} }];
      return ed
        .outline(path)
        .map((s) => ({ s, pos: fuzzy(q, s.name) }))
        .filter((x) => x.pos)
        .map(({ s, pos }) => ({
          id: `${s.line}`, label: s.name, positions: pos!, desc: `${s.kind} · line ${s.line}`,
          icon: <Icon name={s.kind === "class" ? "symbol-class" : s.kind === "header" ? "symbol-string" : "symbol-method"} className={`symbol-icon ${s.kind}`} />,
          run: () => A.openFile(path, { line: s.line }),
        }));
    }
    if (mode === "help")
      return [
        { id: "f", label: "Go to File", prefix: "", run: () => setValue("") },
        { id: ">", label: "Show and Run Commands", prefix: ">", run: () => setValue(">") },
        { id: ":", label: "Go to Line/Column", prefix: ":", run: () => setValue(":") },
        { id: "@", label: "Go to Symbol in Editor", prefix: "@", run: () => setValue("@") },
      ].map((h) => ({ ...h, positions: [], desc: h.prefix || "…" }));
    const fileItems = files
      .map((f) => ({ f, pos: fuzzy(q, f.path.split("/").pop()!) ?? (q.includes("/") ? fuzzy(q, f.path) : null) }))
      .filter((x) => x.pos)
      .map(({ f, pos }) => ({
        id: f.path, label: f.path.split("/").pop()!, positions: pos!, desc: f.path.includes("/") ? f.path.split("/").slice(0, -1).join("/") : "",
        icon: <FileIcon path={f.path} />, group: !q ? "recently opened" : undefined,
        run: () => A.openFile(f.path),
      }));
    if (q) {
      const cmdHits = commands.filter((c) => (!c.when || c.when()) && fuzzy(q, commandLabel(c))?.length).slice(0, 3);
      return [...fileItems, ...cmdHits.map((c) => ({ id: c.id, label: commandLabel(c), positions: fuzzy(q, commandLabel(c))!, group: "commands", icon: <Icon name="symbol-event" />, run: c.run }))];
    }
    return fileItems;
  }, [mode, q]);

  useEffect(() => {
    if (sel >= items.length) setSel(Math.max(0, items.length - 1));
  }, [items, sel]);

  useEffect(() => {
    if (mode === "theme") items[sel]?.preview?.();
    listRef.current?.querySelector(".qi-item.selected")?.scrollIntoView({ block: "nearest" });
  }, [sel, mode, items]);

  if (!quick) return null;

  const close = (revert: boolean) => {
    if (revert && quick.mode === "theme") A.setTheme(originalTheme.current, true);
    setState({ quick: null });
  };
  const accept = (i: number) => {
    const it = items[i];
    if (!it) return;
    if (mode === "help") return it.run();
    close(false);
    it.run();
  };

  const placeholder =
    mode === "theme" ? "Select Color Theme (Up/Down Keys to Preview)" : mode === "files" ? "Search files by name (append : to go to line or @ to go to symbol)" : mode === "commands" ? "" : "";

  return (
    <div className="quick-overlay" onMouseDown={() => close(true)}>
      <div className="quick-input" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Quick input">
        <div className="qi-box">
          <input
            ref={inputRef}
            autoFocus
            value={value}
            placeholder={placeholder}
            spellCheck={false}
            onChange={(e) => {
              setValue(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => (s + 1) % Math.max(1, items.length)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => (s - 1 + items.length) % Math.max(1, items.length)); }
              else if (e.key === "Enter") { e.preventDefault(); accept(sel); }
              else if (e.key === "Escape") { e.preventDefault(); close(true); }
            }}
            aria-label="Type to narrow down results"
          />
        </div>
        <div className="qi-list" ref={listRef} role="listbox">
          {items.map((it, i) => (
            <div key={it.id + i} role="option" aria-selected={i === sel} className={`qi-item ${i === sel ? "selected" : ""} ${it.group && items[i - 1]?.group !== it.group && i > 0 ? "sep" : ""}`} onMouseMove={() => sel !== i && setSel(i)} onClick={() => accept(i)}>
              {it.icon}
              <span className="qi-label">{highlightMatch(it.label, it.positions)}</span>
              {it.desc && <span className="qi-desc">{it.desc}</span>}
              <span className="qi-right">
                {it.group && items[i - 1]?.group !== it.group && <span className="qi-group">{it.group}</span>}
                {it.detail}
              </span>
            </div>
          ))}
          {!items.length && <div className="qi-item empty">{mode === "commands" ? "No matching commands" : "No matching results"}</div>}
        </div>
      </div>
    </div>
  );
}
