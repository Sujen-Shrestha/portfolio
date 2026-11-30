import { getState, setState } from "./store";

let stack: string[] = [];
let idx = -1;
let navigating = false;

export function recordNav(tabId: string | null) {
  if (!tabId || navigating) return;
  if (stack[idx] === tabId) return;
  stack = [...stack.slice(0, idx + 1), tabId].slice(-50);
  idx = stack.length - 1;
}

function go(delta: number) {
  const open = new Set(getState().tabs.map((t) => t.id));
  let i = idx + delta;
  while (i >= 0 && i < stack.length && !open.has(stack[i])) i += delta;
  if (i < 0 || i >= stack.length) return;
  idx = i;
  navigating = true;
  setState({ activeTab: stack[i] });
  navigating = false;
}

export const goBack = () => go(-1);
export const goForward = () => go(1);
export const canGoBack = () => idx > 0;
export const canGoForward = () => idx < stack.length - 1;
