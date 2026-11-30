import { currentMode } from "./session";

const mode = currentMode();
document.documentElement.dataset.view = mode ?? "login";

if (mode === "root") import("./devMain").then((v) => v.mount());
else if (mode === "guest") import("./simple/main").then((v) => v.mount());
else import("./login/main");
