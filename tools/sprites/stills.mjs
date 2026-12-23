// Loading pictures for maps that have no painting yet: a still from the game itself.
// Run: node tools/sprites/stills.mjs mustang sindhuli   (it replaces place-<map>.webp, so name only maps without a painting)
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { createServer } from "vite";

/** Where each picture is taken from, and what is wandering about. */
const VIEW = { kathmandu: [3706, 0], prithvi: [5646, 0], mustang: [6812, 1], chitwan: [6135, 0], sindhuli: [4304, 0] };
const maps = process.argv.slice(2), root = fileURLToPath(new URL("../..", import.meta.url));
if (!maps.length || maps.some((m) => !VIEW[m])) { console.error(`Name one or more of: ${Object.keys(VIEW).join(", ")}`); process.exit(1); }
const server = await createServer({ root, server: { port: 5198 }, logLevel: "error" });
await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=gl-egl", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  await Promise.all(maps.map(async (id) => {
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    page.on("pageerror", (e) => console.error(id, e.message));
    await page.goto("http://localhost:5198/tools/sprites/index.html?only=none");
    const shoot = () => page.evaluate(async ([id, [z, beast]]) => {
      const [{ createScene }, load, { createRace }, { mapById }, { BIKES }] = await Promise.all(["render/scene.ts", "load.ts", "sim/race.ts", "data/maps.ts", "data/bikes.ts"].map((f) => import("/src/game/" + f)));
      await load.loadAssets(() => {}); await load.loadPlace(id);
      for (const t of ["ABC", "सडक"]) await document.fonts.load('40px "Yatra One"', t);
      const cv = document.createElement("canvas"); document.body.replaceChildren(cv);
      const scene = createScene(cv, { reducedMotion: false }); scene.resize(1600, 1000, 1); scene.setLanguage("ne");
      const s = createRace({ map: mapById(id), seed: 3, playerBike: BIKES.commuter });
      s.phase = "racing";
      Object.assign(s.riders[0], { z, x: 0.3, speed: 30, lean: 0.35 });
      [[4, -2.6, -0.4], [9, 2.2, 0.3], [15, -0.6, 0], [22, -2.4, 0.2]].forEach(([d, x, lean], k) => Object.assign(s.riders[k + 1], { z: z + d, x, lean, speed: 30 }));
      s.vehicles = s.vehicles.filter((v) => v.kind === "pedestrian" || v.z > z + 45 || v.z < z - 12);
      const c = s.vehicles.find((v) => v.kind === "cow"); if (c) Object.assign(c, { z: z + 26, x: mapById(id).half - 1, id: beast });
      scene.draw(s, 1); await new Promise((r) => setTimeout(r, 80)); scene.draw(s, 1);
      return cv.toDataURL("image/webp", 0.82);
    }, [id, VIEW[id]]);
    // The dev server reloads the page once while it prepares packages.
    const url = await shoot().catch(async () => { await page.waitForTimeout(1500); return shoot(); });
    const data = Buffer.from(url.split(",")[1], "base64");
    writeFileSync(`${root}/src/game/assets/place-${id}.webp`, data);
    console.log(`place-${id}.webp, ${Math.round(data.length / 1024)} KB`);
  }));
} finally { await browser.close(); await server.close(); }
