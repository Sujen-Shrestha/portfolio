import "./simple.css";
import { createRoot } from "react-dom/client";
import SimpleSite from "./SimpleSite";

export function mount() {
  document.title = "Sujen Shrestha - AI Engineer";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffffff");
  createRoot(document.getElementById("root")!).render(<SimpleSite />);
}
