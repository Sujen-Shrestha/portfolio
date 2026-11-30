export type Mode = "root" | "guest";

const KEY = "sujen-portfolio:user";
const ALIASES: Record<string, Mode> = {
  root: "root", dev: "root", developer: "root", code: "root", vscode: "root",
  guest: "guest", simple: "guest", hr: "guest", recruiter: "guest", visitor: "guest",
};

/** Mode from a shareable link (?as=guest / ?as=root), else the choice made earlier in this tab. */
export function currentMode(): Mode | null {
  const fromUrl = ALIASES[(new URLSearchParams(location.search).get("as") || "").toLowerCase()];
  if (fromUrl) {
    remember(fromUrl);
    return fromUrl;
  }
  try {
    const saved = sessionStorage.getItem(KEY);
    return saved === "root" || saved === "guest" ? saved : null;
  } catch {
    return null;
  }
}

export function remember(mode: Mode) {
  try { sessionStorage.setItem(KEY, mode); } catch { /* private mode: fine, just not remembered */ }
}

/** Back to the login screen. Full reload so each view's global styles stay isolated. */
export function switchUser() {
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  location.href = location.pathname;
}

/** Jump straight into the other view without passing through the login screen. */
export function goTo(mode: Mode) {
  remember(mode);
  location.href = `${location.pathname}?as=${mode}`;
}
