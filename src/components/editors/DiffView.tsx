import { useEffect, useRef } from "react";
import { monaco, getBaseline, getModel } from "../../editor/monaco";
import { getState } from "../../state/store";

export default function DiffView({ path }: { path: string }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const modified = getModel(path);
    if (!el.current || !modified) return;
    const original = monaco.editor.createModel(getBaseline(path), modified.getLanguageId());
    const diff = monaco.editor.createDiffEditor(el.current, {
      automaticLayout: true,
      renderSideBySide: window.innerWidth > 900,
      fontSize: getState().settings.fontSize,
      lineHeight: Math.round(getState().settings.fontSize * 1.5),
      fontFamily: "'Cascadia Code', 'JetBrains Mono', Consolas, Menlo, Monaco, 'Droid Sans Mono', 'Ubuntu Mono', 'Courier New', monospace",
      originalEditable: false,
      minimap: { enabled: false },
    });
    diff.setModel({ original, modified });
    return () => {
      diff.dispose();
      original.dispose();
    };
  }, [path]);

  return <div ref={el} className="diff-host" />;
}
