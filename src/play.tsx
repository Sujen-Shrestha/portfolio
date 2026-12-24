import "@fontsource-variable/ibm-plex-sans";
import "./play.css";
import { createRoot } from "react-dom/client";
import { initAnalytics } from "./analytics";
import Sadak from "./desktop/Sadak";

// The game by itself at /sadak-raja/, for sharing. It keeps the same save as the desktop's window.
document.documentElement.dataset.view = "game";
initAnalytics("game");
createRoot(document.getElementById("root")!).render(
  <>
    <Sadak active />
    <a className="home" href="/"><span lang="en">By Sujen Shrestha</span><span lang="ne">सुजन श्रेष्ठको साइट</span></a>
  </>,
);
