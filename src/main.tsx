import { currentMode, isEmbedded } from "./session";

const mode = currentMode();
document.documentElement.dataset.view = mode;
if (isEmbedded()) document.documentElement.classList.add("embedded");

if (mode === "root") import("./devMain").then((v) => v.mount());
else import("./desktop/main").then((v) => v.mount());
