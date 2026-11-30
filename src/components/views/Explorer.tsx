import { useMemo, useState } from "react";
import { ActionButton, FileIcon, Icon, Section, useContextMenu, type MenuItem } from "../common";
import { buildTree, files, type TreeNode } from "../../data/files";
import { useStore } from "../../state/store";
import * as A from "../../state/actions";
import * as ed from "../../editor/monaco";
import { terminal } from "../../shell/terminal";

const symbolIcon = { class: "symbol-class", method: "symbol-method", function: "symbol-method", header: "symbol-string" } as const;

export default function Explorer() {
  const tree = useMemo(() => buildTree(files.map((f) => f.path)), []);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({ ".vscode": true });
  const activeTab = useStore((s) => s.activeTab);
  const tabs = useStore((s) => s.tabs);
  const dirty = useStore((s) => s.dirty);
  useStore((s) => s.problems);
  const cursorLine = useStore((s) => s.cursor.line);
  const activePath = tabs.find((t) => t.id === activeTab)?.path;
  const ctx = useContextMenu();

  const problemsFor = (path: string) => {
    const m = ed.getModel(path);
    if (!m) return { w: 0, e: 0 };
    const marks = ed.allMarkers().filter((x) => x.resource.toString() === m.uri.toString());
    return { w: marks.filter((x) => x.severity === 4).length, e: marks.filter((x) => x.severity === 8).length };
  };

  const fileMenu = (path: string): MenuItem[] => [
    { label: "Open", run: () => A.openFile(path) },
    ...(path.endsWith(".md") ? [{ label: "Open Preview", key: "Ctrl+Shift+V", run: () => A.openPreview(path) }] : []),
    ...(path.endsWith(".py") ? [{ label: "Run Python File in Terminal", run: () => A.runFile(path) }] : []),
    ...(path.endsWith(".pdf") ? [{ label: "Download", run: A.downloadResume }] : []),
    "-",
    { label: "Open in Integrated Terminal", run: () => { A.showPanel("terminal"); terminal.runCommand(`cd ${path.includes("/") ? path.split("/").slice(0, -1).join("/") : "."}`); } },
    "-",
    { label: "Copy Path", key: "Shift+Alt+C", run: () => navigator.clipboard?.writeText(`/home/sujen/portfolio/${path}`) },
    { label: "Copy Relative Path", run: () => navigator.clipboard?.writeText(path) },
    "-",
    { label: "Rename...", key: "F2", run: () => A.notify({ severity: "warning", message: "This workspace is read-only. Try editing a file instead: changes show up in Source Control." }, 5000) },
    { label: "Delete", key: "Delete", run: () => A.notify({ severity: "warning", message: `Deleting ${path} would make this portfolio sad. Request denied. 🙂` }, 5000) },
  ];

  const render = (nodes: TreeNode[], depth: number): JSX.Element[] =>
    nodes.flatMap((n) => {
      const pad = { paddingLeft: 8 + depth * 8 };
      if (n.children) {
        const isOpen = !collapsed[n.path];
        return [
          <div key={n.path} className="tree-row folder" style={pad} onClick={() => setCollapsed({ ...collapsed, [n.path]: isOpen })} role="treeitem" aria-expanded={isOpen}>
            <Icon name={isOpen ? "chevron-down" : "chevron-right"} className="twistie" />
            <span className="tree-label">{n.name}</span>
            {n.children.some((c) => dirty[c.path]) && <span className="tree-dot" style={{ color: "var(--modified)" }}>●</span>}
          </div>,
          ...(isOpen ? render(n.children, depth + 1) : []),
        ];
      }
      const pr = problemsFor(n.path);
      const isDirty = dirty[n.path];
      const cls = isDirty ? "modified" : pr.e ? "has-error" : pr.w ? "has-warning" : "";
      return [
        <div
          key={n.path}
          className={`tree-row file ${activePath === n.path ? "selected" : ""} ${cls}`}
          style={{ paddingLeft: 8 + depth * 8 + 16 }}
          onClick={() => A.openFile(n.path, { preview: true })}
          onDoubleClick={() => A.openFile(n.path)}
          onContextMenu={(e) => ctx.open(e, fileMenu(n.path))}
          role="treeitem"
          title={`~/portfolio/${n.path}`}
        >
          <FileIcon path={n.path} />
          <span className="tree-label">{n.name}</span>
          <span className="tree-deco">{isDirty ? "M" : pr.e || pr.w || ""}</span>
        </div>,
      ];
    });

  const symbols = activePath ? ed.outline(activePath) : [];
  const currentSymbol = [...symbols].reverse().find((s) => s.line <= cursorLine);

  return (
    <div className="explorer">
      <Section title="Open Editors" defaultOpen={false} badge={tabs.some((t) => t.path && dirty[t.path]) ? <span className="section-badge">{tabs.filter((t) => t.path && dirty[t.path]).length} unsaved</span> : undefined}>
        {tabs.map((t) => (
          <div key={t.id} className={`tree-row ${t.id === activeTab ? "selected" : ""}`} style={{ paddingLeft: 18 }} onClick={() => A.activateTab(t.id)}>
            <button className="tree-close" title="Close" onClick={(e) => { e.stopPropagation(); A.closeTab(t.id); }}><Icon name="close" /></button>
            {t.path ? <FileIcon path={t.path} /> : <Icon name="preview" className="file-icon" />}
            <span className="tree-label">{t.title}</span>
            {t.path && <span className="tree-desc">{t.path.includes("/") ? t.path.split("/")[0] : ""}</span>}
          </div>
        ))}
        {!tabs.length && <div className="empty-hint">No open editors</div>}
      </Section>
      <Section
        title="Sujen-Portfolio"
        grow
        actions={
          <>
            <ActionButton icon="new-file" title="New File..." onClick={A.newUntitled} />
            <ActionButton icon="new-folder" title="New Folder..." onClick={() => A.notify({ severity: "info", message: "Folders are read-only here, but New File works!" }, 4000)} />
            <ActionButton icon="refresh" title="Refresh Explorer" onClick={() => setCollapsed({ ...collapsed })} />
            <ActionButton icon="collapse-all" title="Collapse Folders in Explorer" onClick={() => setCollapsed(Object.fromEntries(tree.filter((n) => n.children).map((n) => [n.path, true])))} />
          </>
        }
      >
        <div className="tree" role="tree">{render(tree, 0)}</div>
      </Section>
      <Section title="Outline" defaultOpen={false}>
        {symbols.length ? (
          symbols.map((s) => (
            <div key={s.line} className={`tree-row ${currentSymbol?.line === s.line ? "selected" : ""}`} style={{ paddingLeft: 12 + s.depth * 12 }} onClick={() => activePath && A.openFile(activePath, { line: s.line })}>
              <Icon name={symbolIcon[s.kind]} className={`symbol-icon ${s.kind}`} />
              <span className="tree-label">{s.name}</span>
            </div>
          ))
        ) : (
          <div className="empty-hint">The active editor cannot provide outline information.</div>
        )}
      </Section>
      <Section title="Timeline" defaultOpen={false}>
        {activePath ? (
          <>
            {dirty[activePath] && (
              <div className="tree-row" style={{ paddingLeft: 12 }} onClick={() => A.openDiff(activePath)}>
                <Icon name="circle-filled" className="symbol-icon" style={{ color: "var(--modified)", fontSize: 10 }} />
                <span className="tree-label">Uncommitted changes</span>
                <span className="tree-desc">now</span>
              </div>
            )}
            <div className="tree-row" style={{ paddingLeft: 12 }}>
              <Icon name="git-commit" className="symbol-icon" />
              <span className="tree-label">feat: join Techtrums as Mid-level Team Lead</span>
              <span className="tree-desc">Sujen Shrestha</span>
            </div>
          </>
        ) : (
          <div className="empty-hint">The active editor cannot provide timeline information.</div>
        )}
      </Section>
      {ctx.node}
    </div>
  );
}
