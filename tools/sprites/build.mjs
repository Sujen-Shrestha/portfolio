// Renders the code-built models to src/game/assets/atlas.{webp,json}, and each map's own scenery to assets/sets/.
// Run: npm run sprites   (SET=mustang for one map, SET=none for the main atlas alone)
import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = process.env.ONLY ? process.env.OUT : `${root}/src/game/assets`;
const server = await createServer({ root, server: { port: 5199, strictPort: true }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: process.env.SOFTWARE ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const all = ["kathmandu", "prithvi", "mustang", "chitwan", "sindhuli"], { SET, ONLY } = process.env;
  const jobs = SET === "none" || (ONLY && !SET) ? [null] : SET ? [SET] : [null, ...all];
  mkdirSync(`${out}/sets`, { recursive: true });
  await Promise.all(jobs.map(async (set) => {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => m.type() === "error" && console.error(m.text()));
  await page.goto("http://localhost:5199/tools/sprites/index.html" + "?" + new URLSearchParams({ ...(ONLY && { only: ONLY }), ...(set && { set }) }));
  const t = Date.now();
  await page.waitForFunction(() => window.result, null, { timeout: 90_000 });
  const { image, json, size } = await page.evaluate(() => window.result);
  const to = set ? `${out}/sets/${set}` : `${out}/atlas`;
  writeFileSync(`${to}.webp`, Buffer.from(image.split(",")[1], "base64"));
  writeFileSync(`${to}.json`, JSON.stringify(json).replace(/\],/g, "],\n") + "\n");
  console.log(`${set ?? "atlas"}: ${Date.now() - t} ms, ${Object.keys(json).length} sprites, ${size.join(" x ")}, ${Math.round((image.length * 0.75) / 1024)} KB`);
  }));
} finally {
  await browser.close();
  await server.close();
}
