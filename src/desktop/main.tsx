import "@fontsource-variable/ibm-plex-sans";
import "./desktop.css";
import { createRoot } from "react-dom/client";
import Desktop from "./Desktop";

export function mount() {
  document.title = "Sujen Shrestha - AI Engineer";
  createRoot(document.getElementById("root")!).render(<Desktop />);
}
