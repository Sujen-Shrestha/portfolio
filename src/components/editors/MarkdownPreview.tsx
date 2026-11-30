import { useEffect, useMemo, useState } from "react";
import { marked } from "marked";
import { fileByPath } from "../../data/files";
import * as A from "../../state/actions";
import * as ed from "../../editor/monaco";

export default function MarkdownPreview({ path }: { path: string }) {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const sub = ed.getModel(path)?.onDidChangeContent(() => setVersion((v) => v + 1));
    return () => sub?.dispose();
  }, [path]);
  const html = useMemo(() => marked.parse(ed.getModel(path)?.getValue() ?? "") as string, [path, version]);

  const onClick = (e: React.MouseEvent) => {
    const a = (e.target as HTMLElement).closest("a");
    if (!a) return;
    e.preventDefault();
    const href = a.getAttribute("href") || "";
    if (fileByPath(href)) A.openFile(href);
    else A.openExternal(href);
  };

  return (
    <div className="markdown-preview scroll" onClick={onClick}>
      <article className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
