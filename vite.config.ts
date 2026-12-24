import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      input: ["index.html", "sadak-raja/index.html"], // the game also has a page of its own, for sharing
      output: {
        // The loader sits apart: left alone it lands in monaco, and every page then downloads the whole editor.
        manualChunks: { preload: ["\0vite/preload-helper.js"], monaco: ["monaco-editor"], xterm: ["@xterm/xterm", "@xterm/addon-fit"] },
      },
    },
  },
});
