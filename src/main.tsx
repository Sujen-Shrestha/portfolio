import { currentMode, isEmbedded } from "./session";
import { initAnalytics } from "./analytics";

const mode = currentMode();
document.documentElement.dataset.view = mode;
// Inside a desktop window, VS Code is part of the desktop visit: don't count it twice.
if (isEmbedded()) document.documentElement.classList.add("embedded");
else initAnalytics(mode);

if (mode === "root") import("./devMain").then((v) => v.mount());
else import("./desktop/main").then((v) => v.mount());
