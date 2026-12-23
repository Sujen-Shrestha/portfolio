// Renders the logos to src/game/assets/logo{,-ne}.webp. Run: npm run art
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));
const server = await createServer({ root, server: { port: 5196 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.stack));
  await page.goto("http://localhost:5196/tools/sprites/art.html" + (process.env.ONLY ? `?only=${process.env.ONLY}` : ""));
  await page.waitForFunction(() => window.result, null, { timeout: 90_000 });
  for (const [name, url] of Object.entries(await page.evaluate(() => window.result))) {
    const data = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(`${root}/src/game/assets/${name}.webp`, data);
    console.log(`${name}.webp ${Math.round(data.length / 1024)} KB`);
  }
} finally {
  await browser.close();
  await server.close();
}
