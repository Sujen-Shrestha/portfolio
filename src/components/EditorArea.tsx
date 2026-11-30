import { useEffect, useRef } from "react";
import { ActionButton, FileIcon, Icon, useContextMenu, type MenuItem } from "./common";
import { useStore, type Tab } from "../state/store";
import * as A from "../state/actions";
import * as ed from "../editor/monaco";
import { fileByPath } from "../data/files";
import { commands, commandLabel, executeCommand, keyLabel } from "../state/commands";
import Welcome from "./editors/Welcome";
import SettingsEditor from "./editors/SettingsEditor";
import Shortcuts from "./editors/Shortcuts";
import ExtensionPage from "./editors/ExtensionPage";
import MarkdownPreview from "./editors/MarkdownPreview";
import PdfView from "./editors/PdfView";
import DiffView from "./editors/DiffView";
import WebPage from "./editors/WebPage";

function TabIcon({ tab }: { tab: Tab }) {
  if (tab.kind === "file" && tab.path) return <FileIcon path={tab.path} />;
  const icons: Record<string, string> = { welcome: "vscode", settings: "settings", shortcuts: "record-keys", extension: "extensions", preview: "open-preview", diff: "diff" };
  return <Icon name={icons[tab.kind] ?? "file"} className="file-icon tab-kind-icon" />;
}

function Tabs() {
  const tabs = useStore((s) => s.tabs);
  const active = useStore((s) => s.activeTab);
  const dirty = useStore((s) => s.dirty);
  const ctx = useContextMenu();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector(".tab.active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  const menu = (t: Tab): MenuItem[] => [
    { label: "Close", key: "Alt+W", run: () => A.closeTab(t.id) },
    { label: "Close Others", run: () => A.closeOthers(t.id) },
    { label: "Close to the Right", run: () => A.closeToRight(t.id) },
    { label: "Close All", key: "Ctrl+K W", run: A.closeAll },
    "-",
    ...(t.path ? [{ label: "Copy Path", run: () => navigator.clipboard?.writeText(`/home/sujen/portfolio/${t.path}`) }, { label: "Copy Relative Path", run: () => navigator.clipboard?.writeText(t.path!) }, "-" as const] : []),
    { label: "Keep Open", checked: t.pinned, run: () => A.pinTab(t.id) },
  ];

  return (
    <div className="tabs" ref={ref} role="tablist" onWheel={(e) => { if (ref.current) ref.current.scrollLeft += e.deltaY; }}>
      {tabs.map((t) => {
        const isDirty = !!(t.path && t.kind === "file" && dirty[t.path]);
        return (
          <div
            key={t.id}
            role="tab"
            aria-selected={t.id === active}
            className={`tab ${t.id === active ? "active" : ""} ${t.pinned ? "" : "preview"} ${isDirty ? "dirty" : ""}`}
            onClick={() => A.activateTab(t.id)}
            onDoubleClick={() => A.pinTab(t.id)}
            onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); A.closeTab(t.id); } }}
            onContextMenu={(e) => ctx.open(e, menu(t))}
            title={t.path ? `~/portfolio/${t.path}` : t.title}
          >
            <TabIcon tab={t} />
            <span className="tab-label">{t.title}</span>
            {t.kind === "file" && t.path?.includes("/") && tabs.filter((x) => x.title === t.title).length > 1 && <span className="tab-desc">{t.path.split("/")[0]}</span>}
            <button className="tab-close" title="Close (Alt+W)" onClick={(e) => { e.stopPropagation(); A.closeTab(t.id); }}>
              <Icon name={isDirty ? "circle-filled" : "close"} className="close-icon" />
              {isDirty && <Icon name="close" className="close-hover" />}
            </button>
          </div>
        );
      })}
      <div className="tabs-filler" onDoubleClick={A.newUntitled} />
      {ctx.node}
    </div>
  );
}

function EditorActions({ tab }: { tab?: Tab }) {
  const ctx = useContextMenu();
  const path = tab?.kind === "file" ? tab.path : undefined;
  return (
    <div className="editor-actions">
      {path?.endsWith(".py") && <ActionButton icon="play" title="Run Python File" onClick={() => A.runFile(path)} />}
      {path?.endsWith(".py") && path === "src/main.py" && <ActionButton icon="debug-alt-small" title="Debug Python File (F5)" onClick={A.startDebugging} />}
      {path?.endsWith(".md") && <ActionButton icon="open-preview" title="Open Preview to the Side (Ctrl+Shift+V)" onClick={() => A.openPreview(path)} />}
      {tab?.kind === "preview" && tab.path && <ActionButton icon="go-to-file" title="Open Source" onClick={() => A.openFile(tab.path!)} />}
      {tab?.kind === "diff" && tab.path && <ActionButton icon="discard" title="Discard Changes" onClick={() => { ed.revertPath(tab.path!); A.closeTab(tab.id); }} />}
      <ActionButton icon="split-horizontal" title="Split Editor Right" onClick={() => A.notify({ severity: "info", message: "Split editors need a wider portfolio. Try the Markdown preview or a diff instead." }, 4000)} />
      <ActionButton
        icon="ellipsis"
        title="More Actions..."
        onClick={() => {
          const r = document.querySelector(".editor-actions")!.getBoundingClientRect();
          ctx.open({ preventDefault() {}, stopPropagation() {}, clientX: r.right - 200, clientY: r.bottom } as React.MouseEvent, [
            { label: "Close All", run: A.closeAll },
            { label: "Toggle Word Wrap", key: "Alt+Z", run: () => executeCommand("editor.action.toggleWordWrap") },
            { label: "Toggle Minimap", run: () => executeCommand("editor.action.toggleMinimap") },
            { label: "Show Opened Editors", run: () => A.openQuick("files") },
          ]);
        }}
      />
      {ctx.node}
    </div>
  );
}

function Breadcrumbs({ tab }: { tab: Tab }) {
  const line = useStore((s) => s.cursor.line);
  if (!tab.path || tab.kind === "diff" || fileByPath(tab.path)?.kind === "page") return null;
  const parts = tab.path.split("/");
  const symbols = tab.kind === "file" ? ed.outline(tab.path) : [];
  const chain: typeof symbols = [];
  for (const s of symbols) {
    if (s.line > line) break;
    while (chain.length && chain[chain.length - 1].depth >= s.depth) chain.pop();
    chain.push(s);
  }
  return (
    <div className="breadcrumbs">
      <span className="crumb" onClick={() => A.showView("explorer")}>sujen-portfolio</span>
      {parts.map((p, i) => (
        <span key={i} className="crumb-wrap">
          <Icon name="chevron-right" className="crumb-sep" />
          <span className="crumb" onClick={() => (i === parts.length - 1 ? A.openQuick("files", "@") : A.showView("explorer"))}>
            {i === parts.length - 1 && <FileIcon path={tab.path!} />}
            {p}
          </span>
        </span>
      ))}
      {chain.map((s) => (
        <span key={s.line} className="crumb-wrap">
          <Icon name="chevron-right" className="crumb-sep" />
          <span className="crumb" onClick={() => A.openFile(tab.path!, { line: s.line })}>
            <Icon name={s.kind === "class" ? "symbol-class" : s.kind === "header" ? "symbol-string" : "symbol-method"} className={`symbol-icon ${s.kind}`} />
            {s.name}
          </span>
        </span>
      ))}
    </div>
  );
}

function EmptyEditor() {
  const show = ["workbench.action.showCommands", "workbench.action.quickOpen", "workbench.view.search", "workbench.action.debug.start", "workbench.action.terminal.toggleTerminal"];
  return (
    <div className="empty-editor">
      <div className="watermark">
        <Icon name="vscode" className="watermark-logo" />
        <dl>
          {show.map((id) => {
            const c = commands.find((x) => x.id === id)!;
            return (
              <div key={id} className="watermark-row" onClick={c.run}>
                <dt>{commandLabel(c).replace(/^\w+: /, "")}</dt>
                <dd>{keyLabel(c.keys?.[c.keys.length - 1]).split("+").map((k, i) => <kbd key={i}>{k}</kbd>)}</dd>
              </div>
            );
          })}
        </dl>
      </div>
    </div>
  );
}

function MonacoHost({ visible }: { visible: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (el.current && !ed.getEditor()) ed.createEditor(el.current);
  }, []);
  useEffect(() => {
    if (visible) requestAnimationFrame(() => ed.getEditor()?.layout());
  }, [visible]);
  return <div ref={el} className="monaco-host" style={{ display: visible ? "block" : "none" }} />;
}

export default function EditorArea() {
  const tabs = useStore((s) => s.tabs);
  const activeId = useStore((s) => s.activeTab);
  const tab = tabs.find((t) => t.id === activeId);
  const fileKind = tab?.kind === "file" && tab.path ? fileByPath(tab.path)?.kind : undefined;
  const isText = tab?.kind === "file" && !!tab.path && fileKind !== "pdf" && fileKind !== "page";

  useEffect(() => {
    if (isText && tab?.path) ed.showModel(tab.path);
  }, [isText, tab?.path]);

  return (
    <section className="editor-area" aria-label="Editor">
      {tabs.length > 0 && (
        <div className="tabs-row">
          <Tabs />
          <EditorActions tab={tab} />
        </div>
      )}
      {tab && <Breadcrumbs tab={tab} />}
      <div className="editor-content">
        <MonacoHost visible={isText} />
        {!tab && <EmptyEditor />}
        {tab?.kind === "file" && tab.path === "resume.pdf" && <PdfView />}
        {fileKind === "page" && tab?.path && <WebPage key={tab.path} url={fileByPath(tab.path)!.url!} />}
        {tab?.kind === "welcome" && <Welcome />}
        {tab?.kind === "settings" && <SettingsEditor />}
        {tab?.kind === "shortcuts" && <Shortcuts />}
        {tab?.kind === "extension" && tab.extId && <ExtensionPage id={tab.extId} />}
        {tab?.kind === "preview" && tab.path && <MarkdownPreview path={tab.path} />}
        {tab?.kind === "diff" && tab.path && <DiffView key={tab.path} path={tab.path} />}
      </div>
    </section>
  );
}
