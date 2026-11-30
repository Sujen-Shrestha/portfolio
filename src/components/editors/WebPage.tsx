import { useEffect, useRef, useState } from "react";
import { ActionButton } from "../common";
import { useStore } from "../../state/store";
import { themeById } from "../../themes";
import * as A from "../../state/actions";

export default function WebPage({ url }: { url: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const themeType = useStore((s) => themeById(s.settings.theme).type);
  const [copied, setCopied] = useState(false);
  const full = location.origin + url;

  const syncTheme = () => {
    try {
      frame.current?.contentDocument?.documentElement.setAttribute("data-theme", themeType);
    } catch {
      /* cross-origin page: leave its own theme */
    }
  };

  useEffect(syncTheme);

  const nav = (fn: (w: Window) => void) => {
    try {
      if (frame.current?.contentWindow) fn(frame.current.contentWindow);
    } catch {
      /* ignore navigation errors */
    }
  };

  const copy = () => {
    navigator.clipboard?.writeText(full).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }).catch(() => A.notify({ severity: "info", message: full }, 6000));
  };

  return (
    <div className="webpage">
      <div className="webpage-bar">
        <ActionButton icon="arrow-left" title="Back" onClick={() => nav((w) => w.history.back())} />
        <ActionButton icon="arrow-right" title="Forward" onClick={() => nav((w) => w.history.forward())} />
        <ActionButton icon="refresh" title="Reload" onClick={() => nav((w) => w.location.reload())} />
        <input className="webpage-url" value={full} readOnly aria-label="Page address" onFocus={(e) => e.target.select()} />
        <ActionButton icon={copied ? "check" : "copy"} title="Copy Link" onClick={copy} />
        <ActionButton icon="link-external" title="Open in Default Browser" onClick={() => A.openExternal(url)} />
      </div>
      <iframe ref={frame} className="webpage-frame" src={url} title="Guide" onLoad={syncTheme} />
    </div>
  );
}
