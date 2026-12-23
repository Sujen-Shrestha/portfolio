// Renders the code-built models to src/game/assets/atlas.{webp,json}. Run: npm run sprites
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = process.env.ONLY ? process.env.OUT : `${root}/src/game/assets`;
const server = await createServer({ root, server: { port: 5199 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: process.env.SOFTWARE ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.goto("http://localhost:5199/tools/sprites/index.html" + (process.env.ONLY ? `?only=${encodeURIComponent(process.env.ONLY)}` : ""));
  const t = Date.now();
  await page.waitForFunction(() => window.result, null, { timeout: 90_000 });
  console.log(`rendered in ${Date.now() - t} ms`);
  const { image, json, size } = await page.evaluate(() => window.result);
  writeFileSync(`${out}/atlas.webp`, Buffer.from(image.split(",")[1], "base64"));
  writeFileSync(`${out}/atlas.json`, JSON.stringify(json).replace(/\],/g, "],\n") + "\n");
  console.log(`${Object.keys(json).length} sprites, ${size.join(" x ")}, ${Math.round((image.length * 0.75) / 1024)} KB`);
} finally {
  await browser.close();
  await server.close();
}
