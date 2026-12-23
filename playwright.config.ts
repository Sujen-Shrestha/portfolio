import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  workers: 6,
  timeout: 30_000,
  use: {
    baseURL: "http://localhost:5197",
    viewport: { width: 1280, height: 800 },
    launchOptions: { args: ["--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"] },
  },
  webServer: { command: "npx vite --port 5197 --strictPort", url: "http://localhost:5197", reuseExistingServer: true },
});
