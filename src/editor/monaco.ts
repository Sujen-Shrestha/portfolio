import "monaco-editor/esm/vs/editor/edcore.main.js";
import "monaco-editor/esm/vs/basic-languages/python/python.contribution.js";
import "monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution.js";
import "monaco-editor/esm/vs/language/json/monaco.contribution.js";
import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import JsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import { files, markerDefs } from "../data/files";
import { allThemes, themeById } from "../themes";
import { getState, setState, type Settings } from "../state/store";

(self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
  getWorker: (_id, label) => (label === "json" ? new JsonWorker() : new EditorWorker()),
};

export { monaco };

const models = new Map<string, monaco.editor.ITextModel>();
const baseline = new Map<string, string>();
const viewStates = new Map<string, monaco.editor.ICodeEditorViewState | null>();
let editor: monaco.editor.IStandaloneCodeEditor | null = null;
let currentPath: string | null = null;
let bpDecorations: monaco.editor.IEditorDecorationsCollection | null = null;
let debugDecorations: monaco.editor.IEditorDecorationsCollection | null = null;

const uriFor = (path: string) => monaco.Uri.parse(`file:///portfolio/${path}`);

function track(path: string, model: monaco.editor.ITextModel) {
  model.onDidChangeContent(() => {
    const dirty = model.getValue() !== baseline.get(path);
    if (!!getState().dirty[path] !== dirty) setState((s) => ({ dirty: { ...s.dirty, [path]: dirty } }));
  });
}

const severity = { error: monaco.MarkerSeverity.Error, warning: monaco.MarkerSeverity.Warning, info: monaco.MarkerSeverity.Info };

export function initMonaco() {
  for (const t of allThemes) monaco.editor.defineTheme(t.id, t.monaco);
  for (const f of files) {
    if (f.kind !== "text") continue;
    const model = monaco.editor.createModel(f.content, f.language, uriFor(f.path));
    models.set(f.path, model);
    baseline.set(f.path, f.content);
    track(f.path, model);
  }
  for (const m of markerDefs) {
    const model = models.get(m.path);
    const idx = model?.getValue().indexOf(m.find) ?? -1;
    if (!model || idx < 0) continue;
    const start = model.getPositionAt(idx);
    const end = model.getPositionAt(idx + m.find.length);
    const prev = monaco.editor.getModelMarkers({ resource: model.uri, owner: "portfolio" });
    monaco.editor.setModelMarkers(model, "portfolio", [
      ...prev,
      { severity: severity[m.severity], message: m.message, source: m.source, code: m.code, startLineNumber: start.lineNumber, startColumn: start.column, endLineNumber: end.lineNumber, endColumn: end.column },
    ]);
  }
  const countProblems = () => {
    const all = monaco.editor.getModelMarkers({});
    setState({
      problems: {
        errors: all.filter((m) => m.severity === monaco.MarkerSeverity.Error).length,
        warnings: all.filter((m) => m.severity === monaco.MarkerSeverity.Warning).length,
        infos: all.filter((m) => m.severity === monaco.MarkerSeverity.Info).length,
      },
    });
  };
  monaco.editor.onDidChangeMarkers(countProblems);
  countProblems();
}

export const getModel = (path: string) => models.get(path);
export const getBaseline = (path: string) => baseline.get(path) ?? "";
export const allMarkers = () => monaco.editor.getModelMarkers({});
export const pathOfUri = (uri: monaco.Uri) => [...models.entries()].find(([, m]) => m.uri.toString() === uri.toString())?.[0];

export function createUntitled(name: string) {
  const model = monaco.editor.createModel("", "plaintext", monaco.Uri.parse(`untitled:///${name}`));
  models.set(name, model);
  baseline.set(name, "");
  track(name, model);
}

export function disposeUntitled(name: string) {
  if (!name.startsWith("Untitled-")) return;
  models.get(name)?.dispose();
  models.delete(name);
  baseline.delete(name);
}

export function commitPaths(paths: string[]) {
  for (const p of paths) {
    const m = models.get(p);
    if (m) baseline.set(p, m.getValue());
  }
  setState((s) => {
    const dirty = { ...s.dirty };
    paths.forEach((p) => delete dirty[p]);
    return { dirty };
  });
}

export function revertPath(path: string) {
  models.get(path)?.setValue(baseline.get(path) ?? "");
}

function editorOptions(s: Settings): monaco.editor.IEditorOptions {
  return {
    fontSize: s.fontSize,
    minimap: { enabled: s.minimap && window.innerWidth > 900 },
    wordWrap: s.wordWrap ? "on" : "off",
    stickyScroll: { enabled: s.stickyScroll },
    cursorBlinking: s.cursorBlinking,
    fontLigatures: s.fontLigatures,
  };
}

export function createEditor(el: HTMLElement) {
  const s = getState().settings;
  editor = monaco.editor.create(el, {
    model: null,
    theme: s.theme,
    automaticLayout: true,
    fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, Monaco, 'Droid Sans Mono', 'Ubuntu Mono', 'Courier New', monospace",
    lineHeight: Math.round(s.fontSize * 1.5),
    glyphMargin: true,
    smoothScrolling: true,
    cursorSmoothCaretAnimation: "on",
    bracketPairColorization: { enabled: true },
    guides: { bracketPairs: "active", indentation: true },
    renderLineHighlight: "all",
    scrollbar: { verticalScrollbarSize: 14, horizontalScrollbarSize: 12 },
    padding: { top: 4 },
    fixedOverflowWidgets: true,
    ...editorOptions(s),
  });
  bpDecorations = editor.createDecorationsCollection();
  debugDecorations = editor.createDecorationsCollection();
  editor.onDidChangeCursorSelection((e) => {
    const sel = e.selection;
    const selected = editor?.getModel()?.getValueInRange(sel).length ?? 0;
    setState({ cursor: { line: sel.positionLineNumber, col: sel.positionColumn, selected } });
  });
  editor.onMouseDown((e) => {
    if (e.target.type !== monaco.editor.MouseTargetType.GUTTER_GLYPH_MARGIN || !currentPath || !e.target.position) return;
    toggleBreakpoint(currentPath, e.target.position.lineNumber);
  });
  return editor;
}

export const getEditor = () => editor;

export function showModel(path: string) {
  if (!editor) return;
  if (currentPath === path && editor.getModel()) return;
  if (currentPath) viewStates.set(currentPath, editor.saveViewState());
  const model = models.get(path);
  if (!model) return;
  editor.setModel(model);
  currentPath = path;
  const vs = viewStates.get(path);
  if (vs) editor.restoreViewState(vs);
  renderBreakpoints();
  renderDebugLine();
  const pos = editor.getPosition();
  if (pos) setState({ cursor: { line: pos.lineNumber, col: pos.column, selected: 0 } });
}

export function reveal(line: number, col = 1, endLine?: number, endCol?: number) {
  if (!editor) return;
  const range = new monaco.Range(line, col, endLine ?? line, endCol ?? col);
  editor.setSelection(range);
  editor.revealRangeInCenterIfOutsideViewport(range, monaco.editor.ScrollType.Smooth);
  editor.focus();
}

export function applySettings(s: Settings) {
  monaco.editor.setTheme(themeById(s.theme).id);
  editor?.updateOptions({ ...editorOptions(s), lineHeight: Math.round(s.fontSize * 1.5) });
}

export function runEditorAction(id: string) {
  editor?.focus();
  editor?.getAction(id)?.run();
}

export function toggleBreakpoint(path: string, line: number) {
  setState((s) => {
    const cur = s.breakpoints[path] || [];
    const next = cur.includes(line) ? cur.filter((l) => l !== line) : [...cur, line].sort((a, b) => a - b);
    return { breakpoints: { ...s.breakpoints, [path]: next } };
  });
  renderBreakpoints();
}

export function renderBreakpoints() {
  if (!bpDecorations || !currentPath) return;
  const lines = getState().breakpoints[currentPath] || [];
  bpDecorations.set(lines.map((l) => ({ range: new monaco.Range(l, 1, l, 1), options: { glyphMarginClassName: "bp-glyph", glyphMarginHoverMessage: { value: "Breakpoint" } } })));
}

export function renderDebugLine() {
  if (!debugDecorations) return;
  const { debug } = getState();
  if (!debug.active || !debug.paused || debug.line == null || currentPath !== "src/main.py") return debugDecorations.clear();
  debugDecorations.set([{ range: new monaco.Range(debug.line, 1, debug.line, 1), options: { isWholeLine: true, className: "debug-line", glyphMarginClassName: "debug-arrow" } }]);
  editor?.revealLineInCenterIfOutsideViewport(debug.line, monaco.editor.ScrollType.Smooth);
}

export function lineOf(path: string, text: string) {
  const m = models.get(path);
  if (!m) return 1;
  const idx = m.getValue().indexOf(text);
  return idx < 0 ? 1 : m.getPositionAt(idx).lineNumber;
}

export function outline(path: string) {
  const m = models.get(path);
  if (!m) return [];
  const out: { name: string; kind: "class" | "method" | "function" | "header"; line: number; depth: number }[] = [];
  m.getLinesContent().forEach((text, i) => {
    const py = text.match(/^(\s*)(class|def)\s+(\w+)/);
    if (py) out.push({ name: py[3], kind: py[2] === "class" ? "class" : py[1].length ? "method" : "function", line: i + 1, depth: py[1].length / 4 });
    const md = m.getLanguageId() === "markdown" && text.match(/^(#{1,6})\s+(.*)/);
    if (md) out.push({ name: md[2], kind: "header", line: i + 1, depth: md[1].length - 1 });
  });
  return out;
}
