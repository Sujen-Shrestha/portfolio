import "./login.css";
import { createRoot } from "react-dom/client";
import Login from "./Login";
import { remember, type Mode } from "../session";

type View = { mount: () => void };
const loaders: Record<Mode, () => Promise<View>> = {
  root: () => import("../devMain"),
  guest: () => import("../simple/main"),
};

const root = createRoot(document.getElementById("root")!);

/** Loads the chosen view while the login screen shows "signing in", then hands over the page. */
async function enter(mode: Mode) {
  remember(mode);
  const view = await loaders[mode]();
  root.unmount();
  document.documentElement.dataset.view = mode;
  view.mount();
}

root.render(<Login onEnter={enter} />);
