import "@vscode/codicons/dist/codicon.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { initMonaco } from "./editor/monaco";
import { initShell } from "./shell/commands";
import { getState } from "./state/store";
import { applyUiTheme, themeById } from "./themes";
import App from "./App";

export function mount() {
  applyUiTheme(themeById(getState().settings.theme));
  initMonaco();
  initShell();
  createRoot(document.getElementById("root")!).render(<App />);
}
