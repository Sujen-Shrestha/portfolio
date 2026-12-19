/**
 * Easter eggs: a tracker that remembers which ones a visitor has found,
 * a tiny toast bus, and the one-shot visual effects. Effects touch the DOM
 * directly because they are short-lived overlays, not app state.
 */

import { track } from "../analytics";

export const EGGS = {
  konami: { label: "Frog rain", hint: "Old-school gamers know a certain code: ↑ ↑ ↓ ↓ ← → ← → B A" },
  ribbit: { label: "Ribbit", hint: "The frog in the top-left corner likes attention. Click it. A lot." },
  barrel: { label: "Barrel roll", hint: "Ask the search to do a barrel roll." },
  timeflies: { label: "Time flies", hint: "Click the clock face a few times." },
  trash: { label: "Permanent bugs", hint: "Try emptying the Trash." },
  sudo: { label: "sudo", hint: "Search like a sysadmin: sudo …" },
} as const;

export type EggId = keyof typeof EGGS;
export const EGG_IDS = Object.keys(EGGS) as EggId[];

const KEY = "sujen-portfolio:eggs";

export function foundEggs(): Set<EggId> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
    return new Set((Array.isArray(raw) ? raw : []).filter((x): x is EggId => x in EGGS));
  } catch {
    return new Set();
  }
}

/** Mark an egg as found; announces it the first time. */
export function findEgg(id: EggId) {
  const found = foundEggs();
  if (found.has(id)) return;
  found.add(id);
  track("easter_egg_found", { egg: id, found: found.size, total: EGG_IDS.length });
  try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch { /* private mode */ }
  const all = found.size === EGG_IDS.length;
  toast(`🥚 Easter egg ${found.size}/${EGG_IDS.length}: ${EGGS[id].label}${all ? ". You found them all! Now you have to hire me." : ""}`);
  if (all) setTimeout(frogRain, 600);
}

/** A hint for the next egg the visitor hasn't found yet. */
export function nextHint() {
  const found = foundEggs();
  const next = EGG_IDS.find((id) => !found.has(id));
  return next
    ? `🥚 ${found.size}/${EGG_IDS.length} found. Hint: ${EGGS[next].hint}`
    : `🥚 All ${EGG_IDS.length} eggs found. Impressive. The VS Code app has a few more of its own.`;
}

// ---------- Toasts ----------
export const TOAST_EVENT = "sujen-portfolio:toast";
export function toast(message: string) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
}

// ---------- Effects ----------
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

export function frogRain() {
  if (reduceMotion() || document.querySelector(".frog-rain")) return;
  const layer = document.createElement("div");
  layer.className = "frog-rain";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 48; i++) {
    const img = document.createElement("img");
    img.src = "/avatar.png";
    img.alt = "";
    const size = 28 + Math.random() * 44;
    img.style.cssText =
      `left:${Math.random() * 100}vw;width:${size}px;height:${size}px;` +
      `animation-duration:${2.4 + Math.random() * 2.2}s;animation-delay:${Math.random() * 1.6}s;` +
      `--spin:${(Math.random() - 0.5) * 720}deg`;
    layer.appendChild(img);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 6500);
}

/** Add a class to an element for one run of its animation. */
export function playOnce(el: Element | null, cls: string, ms: number) {
  if (!el || reduceMotion()) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth; // restart the animation
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), ms);
}

export const barrelRoll = () => playOnce(document.querySelector(".desktop"), "barrel-roll", 1300);

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

/** Listen for the Konami code, or the word "ribbit" typed outside any text field. */
export function listenForSecretKeys() {
  let pos = 0;
  let typed = "";
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, [contenteditable]")) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    pos = k === KONAMI[pos] ? pos + 1 : k === KONAMI[0] ? 1 : 0;
    if (pos === KONAMI.length) {
      pos = 0;
      frogRain();
      findEgg("konami");
    }
    if (k.length === 1) {
      typed = (typed + k).slice(-6);
      if (typed === "ribbit") frogRain();
    }
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

export function consoleHello(email: string) {
  console.log(
    "%c  🐸  Hey, you opened the console.%c\n\n" +
      "Since you're the curious type: I build AI systems and like people who read source code.\n" +
      `Say hi → ${email}\n\nPsst: try the Konami code on the desktop.`,
    "font: 700 16px system-ui; color: #f25c05",
    "font: 13px system-ui; color: inherit",
  );
}
