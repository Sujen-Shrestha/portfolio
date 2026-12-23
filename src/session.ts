export type Mode = "root" | "desktop";

const ROOT_ALIASES = new Set(["root", "dev", "developer", "code", "vscode"]);
const params = () => new URLSearchParams(location.search);

/** `?as=root` opens VS Code full screen; everything else lands on the desktop. */
export function currentMode(): Mode {
  return ROOT_ALIASES.has((params().get("as") || "").toLowerCase()) ? "root" : "desktop";
}

/** True when VS Code is running inside a desktop window (an iframe on the same origin). */
export const isEmbedded = () => params().has("embed") && window.parent !== window;

/** Message the desktop listens for to close the VS Code window. */
export const CLOSE_APP_MESSAGE = "sujen-portfolio:close-app";

/** Leave VS Code: close its window when embedded, otherwise go back to the desktop. */
export function switchUser() {
  if (isEmbedded()) {
    window.parent.postMessage({ type: CLOSE_APP_MESSAGE, app: "vscode" }, location.origin);
    return;
  }
  location.href = location.pathname;
}

/** From the full page back to VS Code in its desktop window. */
export const restoreWindow = () => { location.href = `${location.pathname}?open=vscode`; };

/** Jump between the desktop and the full-screen VS Code view. */
export function goTo(mode: Mode) {
  if (mode === "desktop") return switchUser();
  const url = `${location.pathname}?as=root`;
  if (isEmbedded()) window.top!.location.href = url;
  else location.href = url;
}
