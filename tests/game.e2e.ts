import { expect, test, type Page } from "@playwright/test";

const game = (page: Page) => page.locator(".sadak");
const win = (page: Page) => page.getByRole("dialog", { name: "Sadak Raja" });
const speed = async (page: Page) => Number(await game(page).getByTestId("speed").textContent());

async function open(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  await expect(game(page)).toHaveAttribute("data-state", "menu", { timeout: 15_000 });
}
/** From the menu, through the choice of map, to the start line. */
async function go(page: Page, map?: string) {
  await game(page).getByRole("button", { name: /^Play/ }).click(); await game(page).getByRole("button", { name: /^Levels/ }).click();
  await expect(game(page)).toHaveAttribute("data-state", "maps");
  if (map) await game(page).getByRole("button", { name: new RegExp(map) }).click();
  await game(page).locator(".sr-btn.hot").click();
}
async function race(page: Page) {
  await open(page);
  await go(page);
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
}
/** Hold the throttle until the bike is really moving. */
async function ride(page: Page) {
  await race(page);
  await page.keyboard.down("ArrowUp");
  await expect.poll(() => speed(page), { timeout: 10_000 }).toBeGreaterThan(30);
}

test("opens from the desktop icon and takes keys without another click", async ({ page }) => {
  await ride(page);
});

test("opens from desktop search", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: "About me" })).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("bike game");
  await page.keyboard.press("Enter");
  await expect(game(page)).toHaveAttribute("data-state", "menu", { timeout: 15_000 });
});

test("Esc pauses and resumes instead of closing the window", async ({ page }) => {
  await race(page);
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await expect(win(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "racing");
});

test("race keys never trigger desktop shortcuts", async ({ page }) => {
  await race(page);
  await page.keyboard.press("/");
  for (const k of ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]) await page.keyboard.press(k);
  await expect(page.getByRole("dialog", { name: /search/i })).toHaveCount(0);
  await expect(page.locator(".frog-rain")).toHaveCount(0);
  await expect(game(page)).toHaveAttribute("data-state", "racing");
});

test("Ctrl+K opens search and pauses", async ({ page }) => {
  await race(page);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: /search/i })).toBeVisible();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
});

test("minimising pauses", async ({ page }) => {
  await race(page);
  await win(page).getByRole("button", { name: /Minimize/ }).click();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
});

test("a key held while focus leaves is released", async ({ page }) => {
  await ride(page);
  await page.locator(".taskbar button", { hasText: "About me" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await page.locator(".taskbar button", { hasText: "Sadak Raja" }).click();
  await game(page).getByRole("button", { name: "Resume" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "racing");
  const before = await speed(page);
  await page.waitForTimeout(700);
  expect(await speed(page)).toBeLessThan(before);
});

test("closing mid-race stops everything, and it reopens", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { frames: number; contexts: AudioContext[] };
    w.frames = 0; w.contexts = [];
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => { w.frames++; return raf(cb); };
    const AC = window.AudioContext;
    window.AudioContext = class extends AC { constructor() { super(); w.contexts.push(this); } };
  });
  await ride(page);
  await win(page).getByRole("button", { name: /Close/ }).click();
  await expect(game(page)).toHaveCount(0);
  await page.waitForTimeout(200);
  const n = await page.evaluate(() => (window as unknown as { frames: number }).frames);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { frames: number }).frames)).toBe(n);
  expect(await page.evaluate(() => (window as unknown as { contexts: AudioContext[] }).contexts.filter((c) => c.state !== "closed").length)).toBe(0);
  await page.keyboard.up("ArrowUp");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  await expect(game(page)).toHaveAttribute("data-state", "menu", { timeout: 15_000 });
});

test("the smallest window still shows the race and Resume", async ({ page }) => {
  await race(page);
  const box = (await win(page).boundingBox())!;
  await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y + 40, { steps: 4 });
  await page.mouse.up();
  const small = (await win(page).boundingBox())!;
  expect(small.width).toBeLessThan(330);
  const canvas = (await game(page).getByLabel("Race view").boundingBox())!;
  const area = (await game(page).boundingBox())!;
  expect(Math.abs(canvas.width - area.width)).toBeLessThan(2);
  expect(Math.abs(canvas.height - area.height)).toBeLessThan(2);
  if ((await game(page).getAttribute("data-state")) === "racing") await page.keyboard.press("Escape");
  const resume = (await game(page).getByRole("button", { name: "Resume" }).boundingBox())!;
  expect(resume.y).toBeGreaterThanOrEqual(area.y);
  expect(resume.y + resume.height).toBeLessThanOrEqual(area.y + area.height + 1);
});

test("a blocked download offers Retry and leaves the desktop working", async ({ page }) => {
  await page.route("**/game/ui/Game.tsx*", (r) => r.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  const retry = win(page).getByRole("button", { name: "Retry" });
  await expect(retry).toBeVisible();
  await page.getByRole("navigation", { name: "Sections" }).getByRole("button", { name: "Projects" }).click();
  await expect(page.getByRole("dialog", { name: "Projects" })).toBeVisible();
});

test("the loading screen reports real progress, then the menu", async ({ page }) => {
  let release = () => {};
  const gate = new Promise<void>((r) => { release = r; });
  await page.route(/atlas\.webp$/, async (r) => { await gate; await r.continue(); });
  await page.goto("/");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  const bar = game(page).getByRole("progressbar");
  await expect(bar).toBeVisible();
  await expect.poll(async () => Number(await bar.getAttribute("aria-valuenow"))).toBeGreaterThan(20);
  expect(Number(await bar.getAttribute("aria-valuenow"))).toBeLessThan(100);
  release();
  await expect(game(page)).toHaveAttribute("data-state", "menu");
});

test("missing art offers Retry, and Retry works", async ({ page }) => {
  await page.route(/atlas\.webp$/, (r) => r.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  await expect(game(page)).toHaveAttribute("data-state", "failed", { timeout: 10_000 });
  await page.unroute(/atlas\.webp$/);
  await game(page).getByRole("button", { name: "Retry" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "menu", { timeout: 10_000 });
});

test("Play shows Pokhara's own painting for at least 1.2 s before the race", async ({ page }) => {
  await open(page);
  const t = Date.now();
  await go(page);
  await expect(game(page)).toHaveAttribute("data-state", "place");
  await expect(game(page).getByText("Pokhara", { exact: true })).toBeVisible();
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
  expect(Date.now() - t).toBeGreaterThan(1200);
});

const settings = (page: Page) => game(page).getByRole("button", { name: "Settings" }).click();
const toggle = (page: Page, name: string) => game(page).getByRole("button", { name, exact: false });
test("the settings page switches sounds separately and remembers them, the difficulty and the language", async ({ page }) => {
  await open(page);
  await expect(toggle(page, "Music")).toHaveCount(0); // settings have a page of their own
  await settings(page);
  await expect(game(page)).toHaveAttribute("data-state", "settings");
  for (const name of ["Music", "Easy"]) await toggle(page, name).click();
  await open(page);
  await settings(page);
  for (const [name, on] of [["Voices", "true"], ["Effects", "true"], ["Music", "false"], ["Easy", "true"], ["Normal", "false"], ["English", "true"], ["नेपाली", "false"]]) await expect(toggle(page, name)).toHaveAttribute("aria-pressed", on);
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "menu");
});

test("only the chosen language's voices are fetched, and changing it fetches the other", async ({ page }) => {
  const got: string[] = [];
  page.on("request", (r) => { const m = r.url().match(/voices-(ne|en)[^/]*\.mp3$/); if (m) got.push(m[1]); });
  await race(page);
  await expect.poll(() => got).toEqual(["en"]);
  await page.keyboard.press("Escape");
  await settings(page);
  await toggle(page, "नेपाली").click();
  await expect.poll(() => got).toEqual(["en", "ne"]);
});

test("animals call out as you reach them, while traffic, sirens and other engines keep quiet", async ({ page }) => {
  await page.goto("/");
  const loud = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    let ear: AnalyserNode | null = null;
    const join = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...a: unknown[]) { if (a[0] instanceof AudioDestinationNode) { ear = new AnalyserNode(this.context, { fftSize: 32768 }); join.call(this, ear); } return join.apply(this, a); } as typeof AudioNode.prototype.connect;
    const [{ createAudio }, { ride, scripted }] = await Promise.all([at("/src/game/audio/audio.ts"), at("/src/game/sim/testkit.ts")]);
    const listen = async (event: object | null, beast?: string, rain = 0) => {
      const a = createAudio(), s = ride(3, scripted, 6), me = s.riders[0];
      s.prowlers = []; s.vehicles = s.vehicles.filter((v: { kind: string }) => v.kind !== "cow");
      a.setSound({ voice: false, effects: true, music: false }); a.resume();
      await new Promise((r) => setTimeout(r, 200));
      const falls = s.map.sites.find((q: { id: string }) => q.id === "falls") ?? s.map.sites[0], bell = s.map.sites.find((q: { id: string }) => q.id === "barahi") ?? s.map.sites[0];
      // Standing still with the engine off, in the thick of it.
      Object.assign(me, { mode: "finished", speed: 0, signal: 0, attack: null }); Object.assign(s, { heat: 3, pursuers: ["police-0"], phase: "racing", rain });
      for (let i = 0; i < 30; i++) {
        s.tick++; me.z = i < 15 ? falls.z : bell.z; Object.assign(s.riders[1], { mode: "riding", speed: 30, z: me.z + 2 });
        [beast ? "cow" : "car", "micro", "bus", "coach"].forEach((kind, k) => Object.assign(s.vehicles[k], { kind, look: k ? undefined : beast, z: me.z + 1 + k, x: me.x, speed: k > 1 ? -20 : 0 }));
        s.events = event && i === 10 ? [event] : []; a.update(s); await new Promise((r) => setTimeout(r, 20));
      }
      const d = new Float32Array(32768); ear!.getFloatTimeDomainData(d); a.dispose();
      return d.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    };
    return { around: await listen(null), hit: await listen({ type: "hit", rider: "player", other: "rival-0", kind: "punch" }), beasts: [await listen(null, "cow"), await listen(null, "yak"), await listen(null, "elephant"), await listen(null, "tiger"), await listen(null, "rhino"), await listen(null, "deer"), await listen(null, "goat1-graze"), await listen(null, "dog0/lie"), await listen(null, undefined, 1)] };
  });
  expect(loud.around).toBeLessThan(0.0005);
  for (const b of loud.beasts) expect(b).toBeGreaterThan(0.02);
  expect(loud.hit).toBeGreaterThan(0.05);
});

test("oncoming traffic sounds its horn at a rider in its way, and only then", async ({ page }) => {
  await page.goto("/");
  const horns = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const [{ createAudio }, { ride, scripted }, { flashing }] = await Promise.all([at("/src/game/audio/audio.ts"), at("/src/game/sim/testkit.ts"), at("/src/game/sim/traffic.ts")]);
    let notes = 0;
    const set = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (v: number, t: number) { if (v === 392) notes++; return set.call(this, v, t); };
    const meet = async (kind: string, aside: number) => {
      const a = createAudio(), s = ride(3, scripted, 6), me = s.riders[0];
      a.setSound({ voice: false, effects: true, music: false }); a.resume(); await new Promise((r) => setTimeout(r, 200));
      Object.assign(me, { mode: "riding", speed: 25 });
      s.vehicles = [{ ...s.vehicles[0], kind, w: 2, l: 5, z: me.z + 40, x: me.x + aside, speed: -14, aim: undefined }];
      s.events = []; notes = 0; a.update(s); const lit = flashing(s, s.vehicles[0]); a.dispose();
      return { lit, horn: notes > 0 };
    };
    return { car: await meet("car", 0), bus: await meet("bus", 0), clear: await meet("bus", 9) };
  });
  expect(horns).toEqual({ car: { lit: true, horn: true }, bus: { lit: true, horn: true }, clear: { lit: false, horn: false } });
});

test("each sound switch silences its own sounds", async ({ page }) => {
  await page.goto("/");
  const levels = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    // Listen in on whatever reaches the speakers.
    let ear: AnalyserNode | null = null;
    const join = AudioNode.prototype.connect as (this: AudioNode, ...a: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...a: unknown[]) {
      if (a[0] instanceof AudioDestinationNode) { ear = new AnalyserNode(this.context, { fftSize: 32768 }); join.call(this, ear); }
      return join.apply(this, a);
    } as typeof AudioNode.prototype.connect;
    const [{ createAudio }, { ride, scripted }, { step }] = await Promise.all([at("/src/game/audio/audio.ts"), at("/src/game/sim/testkit.ts"), at("/src/game/sim/race.ts")]);
    const listen = async (sound: object) => {
      const a = createAudio(), s = ride(3, scripted, 6);
      a.setSound(sound); a.resume();
      await new Promise((r) => setTimeout(r, 700)); // let the voices load
      let peak = 0;
      for (let i = 0; i < 60; i++) { step(s, { player: scripted(s) }); s.events = i === 20 ? [{ type: "alarm", rider: "police-0" }] : []; a.update(s); await new Promise((r) => setTimeout(r, 25)); if (i % 20 === 19) { const d = new Float32Array(32768); ear!.getFloatTimeDomainData(d); for (const v of d) peak = Math.max(peak, Math.abs(v)); } }
      a.dispose();
      return peak;
    };
    const off = { voice: false, effects: false, music: false };
    return { none: await listen(off), voice: await listen({ ...off, voice: true }), effects: await listen({ ...off, effects: true }), music: await listen({ ...off, music: true }) };
  });
  expect(levels.none).toBeLessThan(0.0001);
  for (const k of ["voice", "effects", "music"] as const) expect(levels[k], k).toBeGreaterThan(0.01);
});

test("full screen can be entered from the menu, left again, and leaving it pauses a race", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: "Full screen", exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className)).toBe("sadak");
  await go(page);
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
  await game(page).getByRole("button", { name: "Exit full screen" }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement)).toBeNull();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await page.keyboard.press("f");
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.keyboard.press("f");
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
});

test("full-screen VS Code goes back to its desktop window", async ({ page }) => {
  for (const name of ["Restore to desktop window", "Desktop"]) {
    await page.goto("/?as=root");
    await page.locator(".titlebar").getByRole("button", { name }).last().click();
    await expect(page.getByRole("dialog", { name: "VS Code" })).toBeVisible();
    expect(new URL(page.url()).search).toBe("");
  }
  // Inside the window there is no second way out.
  await expect(page.frameLocator('iframe[title="VS Code"]').locator(".titlebar")).toBeVisible();
  await expect(page.frameLocator('iframe[title="VS Code"]').getByRole("button", { name: /Desktop/ }).filter({ hasText: "← Desktop" })).toHaveCount(0);
});

test("the game plays, and says so, when the browser blocks saving", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new Error("denied"); } }));
  await open(page);
  await expect(game(page).getByText("Progress won't be saved in this browser")).toBeVisible();
});

/** Serve a source file with one edit, to reach an ending without riding 5 km. */
async function edit(page: Page, file: RegExp, from: string, to: string) {
  await page.route(file, async (r) => {
    const res = await r.fetch(), body = await res.text();
    expect(body).toContain(from);
    await r.fulfill({ response: res, body: body.replace(from, to) });
  });
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("sadak-raja:save") ?? "null"));

test("finishing shows the result, pays the prize and can go again", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 4");
  await race(page);
  await page.keyboard.down("ArrowUp");
  await expect(game(page)).toHaveAttribute("data-state", "over", { timeout: 25_000 });
  await expect(game(page).getByText("You won")).toBeVisible();
  const s = await saved(page);
  expect(s.money).toBe(5000);
  expect(s.best["pokhara-tour"]).toBeGreaterThan(3);
  await page.screenshot({ path: "test-results/won.png" });
  await page.waitForTimeout(400); // keys are ignored for a moment, so a late kick skips nothing
  await page.keyboard.press("Enter");
  await expect(game(page)).toHaveAttribute("data-state", "racing");
});

test("being caught by the police ends the race with a fine", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("sadak-raja:save", '{"version":1,"money":2500,"best":{},"news":1,"sound":{"voice":false,"effects":false,"music":false}}'));
  await edit(page, /sim\/police\.ts/, "[600, 1900", "[10, 1900");
  await page.route(/sim\/race\.ts/, async (r) => {
    const res = await r.fetch();
    await r.fulfill({ response: res, body: (await res.text()).replace("-(roadAt(opts.map, z, -1).half + 0.6)", "-3").replace("heat: 0", "heat: 50") });
  });
  await race(page);
  await expect(game(page)).toHaveAttribute("data-state", "over", { timeout: 15_000 });
  await expect(game(page).getByText("Busted")).toBeVisible();
  await expect.poll(async () => (await saved(page)).money).toBe(1500);
  await page.screenshot({ path: "test-results/busted.png" });
});

test("the picture keeps moving after a landed hit and a restart", async ({ page }) => {
  await edit(page, /sim\/combat\.ts/, "REACH_X = 2.2", "REACH_X = 20");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 5");
  await ride(page);
  for (let i = 0; i < 6; i++) { await page.keyboard.press("Space"); await page.waitForTimeout(300); }
  await page.keyboard.press("Escape");
  await game(page).getByRole("button", { name: "Restart" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "racing");
  await page.waitForTimeout(300);
  const shot = () => game(page).getByLabel("Race view").evaluate((c: HTMLCanvasElement) => new Promise<string>((done) => requestAnimationFrame(() => done(c.toDataURL()))));
  const before = await shot();
  await page.waitForTimeout(500);
  expect((await shot()) === before).toBe(false);
});

test("a win is banked at the line, even if you leave straight away", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 4");
  await race(page);
  await page.keyboard.down("ArrowUp");
  await expect.poll(async () => (await saved(page))?.money, { timeout: 20_000, intervals: [50] }).toBe(5000);
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 100 });
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "over");
  expect((await saved(page)).money).toBe(5000);
});

test("accelerating before the race starts carries into it", async ({ page }) => {
  await open(page);
  await go(page);
  await expect(game(page)).toHaveAttribute("data-state", "place");
  await page.keyboard.down("ArrowUp");
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
  // Any speed at all proves the held key carried over.
  await expect.poll(() => speed(page), { timeout: 8_000 }).toBeGreaterThan(5);
});

test("Enter in another window cannot restart a background race", async ({ page }) => {
  await race(page);
  await page.locator(".taskbar button", { hasText: "About me" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(200);
  await expect(game(page)).not.toHaveAttribute("data-state", "racing");
});

test("sounds can be switched off from the pause screen", async ({ page }) => {
  await race(page);
  await page.keyboard.press("Escape");
  await settings(page);
  await toggle(page, "Effects").click();
  await expect(toggle(page, "Effects")).toHaveAttribute("aria-pressed", "false");
  await game(page).getByRole("button", { name: "Back" }).click();
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "racing");
});

test("riding into the lake ends the race in the water", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "[[0, 150], ", "[");
  await race(page);
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("ArrowLeft");
  await expect(game(page).getByText("Lost in Phewa Lake")).toBeVisible({ timeout: 20_000 });
  await expect(game(page).locator(".sr-art")).toHaveAttribute("src", /fall-lake/);
  await game(page).locator(".sr-card").evaluate((e) => Promise.all(e.getAnimations().map((q) => q.finished)));
  const all = (await game(page).boundingBox())!, card = (await game(page).locator(".sr-card").boundingBox())!;
  expect((card.x - all.x) / all.width, "the card is clear of the rider").toBeGreaterThan(0.44);
  await page.screenshot({ path: "test-results/lake.png" });
});

test("the dashboard shows distance, and Enter kicks without pressing buttons", async ({ page }) => {
  await ride(page);
  await expect(game(page).getByRole("img", { name: "Route map" })).toBeVisible();
  await expect.poll(async () => parseFloat((await game(page).getByTestId("distance").textContent())!)).toBeGreaterThan(0);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(game(page)).toHaveAttribute("data-state", "racing");
});

test("the dashboard gauges are visible and full at the start", async ({ page }) => {
  await race(page);
  for (const name of ["Bike", "Stamina"]) {
    const lit = game(page).getByRole("meter", { name }).locator("rect.on");
    await expect(lit).toHaveCount(10);
    expect((await lit.first().boundingBox())!.height).toBeGreaterThan(3);
  }
});

test("crashing throws you off, and you run back and ride on", async ({ page }) => {
  await edit(page, /sim\/traffic\.ts/, "z = 190;", "z = 90;");
  await page.route(/data\/pokhara\.ts/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("if (i < 6) return;", "if (i === 30) for (let x = -20; x < 21; x++) s.props.push({ kind: \"wall\", x });\n  if (i < 40) return;") }); });
  await race(page);
  await page.keyboard.down("ArrowUp");
  await page.keyboard.down("ArrowRight");
  await expect(game(page).getByText(/Run to your bike/)).toBeVisible({ timeout: 25_000 });
  await expect(game(page).getByText("to dodge riders")).toBeVisible();
  await page.screenshot({ path: "test-results/onfoot.png" });
  await page.keyboard.up("ArrowRight");
  await expect(game(page).locator(".sr-foot-help")).toHaveCount(0, { timeout: 15_000 });
  await expect.poll(() => speed(page), { timeout: 8_000 }).toBeGreaterThan(5);
});

test("every sound effect plays without an error", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await open(page);
  const peak = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const [{ createAudio }, { ride, scripted }, { step }] = await Promise.all([at("/src/game/audio/audio.ts"), at("/src/game/sim/testkit.ts"), at("/src/game/sim/race.ts")]);
    const a = createAudio();
    a.resume();
    await new Promise((r) => setTimeout(r, 200));
    const s = ride(3, scripted, 6);
    let n = 0;
    for (const type of ["hit", "crash", "splash", "bump", "cheer", "steal", "start", "stall", "lead", "jump", "finish", "busted", "heat", "alarm", "nearmiss", "trample"]) { step(s, { player: scripted(s) }); s.events = [{ type, rider: "player", other: "rival-0", kind: "punch" }]; a.update(s); n++; }
    for (const starting of [0, 1]) { Object.assign(s.riders[0], { mode: "crashed", modeTicks: 84, starting, fallen: { z: 0, x: 0, y: 0, speed: 9, vx: 0, vy: 0 } }); s.events = []; a.update(s); n++; }
    // Bells, waterfall, cows, conductors and air horns along the route.
    Object.assign(s.riders[0], { mode: "riding", starting: 0, fallen: null, speed: 30, signal: 1 });
    for (const q of s.map.sites) { s.riders[0].z = q.z; ["cow", "micro", "bus", "coach"].forEach((kind, i) => Object.assign(s.vehicles[i], { kind, z: q.z + 12, x: s.riders[0].x, speed: i === 2 ? -13 : i ? 13 : 0 })); a.update(s); n++; }
    a.dispose();
    return n;
  });
  expect(peak).toBe(25);
  expect(errors).toEqual([]);
});

test("WASD rides the bike, and gaps to other riders are shown", async ({ page }) => {
  await race(page);
  await page.keyboard.down("w");
  await expect.poll(() => speed(page), { timeout: 10_000 }).toBeGreaterThan(20);
  await expect(game(page).getByLabel(/Rider (ahead|behind)/).first()).toContainText(/\d+ m|km/);
});

test("the indicator on the handlebar winks on the side you turn to", async ({ page }) => {
  await race(page);
  await page.keyboard.down("d");
  await expect(page.locator('.sr-blink.on[data-side="right"]')).toBeVisible({ timeout: 8000 });
  // Watch every frame: looking now and then can keep landing on the same half of the blink.
  const seen = await page.evaluate(() => new Promise<{ off: boolean; left: boolean }>((done) => {
    const out = { off: false, left: false }, end = performance.now() + 3000;
    const look = () => {
      if (document.querySelector('.sr-blink.on[data-side="left"]')) out.left = true;
      if (!document.querySelector('.sr-blink.on[data-side="right"]')) out.off = true;
      if (out.off || performance.now() > end) done(out); else requestAnimationFrame(look);
    };
    look();
  }));
  expect(seen).toEqual({ off: true, left: false });
  await page.keyboard.up("d");
});

for (const language of ["ne", "en"]) test(`the ${language} voices load, decode and cover every line`, async ({ page }) => {
  await page.goto("/");
  const [seconds, needed] = await page.evaluate(async (l) => {
    const marks = (await (await fetch(`/src/game/assets/voices-${l}.json`)).json()) as Record<string, [number, number][]>;
    const sound = await (await fetch(`/src/game/assets/voices-${l}.mp3`)).arrayBuffer();
    return [(await new OfflineAudioContext(1, 1, 44100).decodeAudioData(sound)).duration, Math.max(...Object.values(marks).flat().map(([at, len]) => at + len))];
  }, language);
  expect(needed).toBeGreaterThan(15);
  expect(seconds).toBeGreaterThanOrEqual(needed);
});

test("the brake light glows red on the bike while braking", async ({ page }) => {
  await page.goto("/");
  const red = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const [{ createScene }, { loadAssets }, { ride, scripted }] = await Promise.all([at("/src/game/render/scene.ts"), at("/src/game/load.ts"), at("/src/game/sim/testkit.ts")]);
    await loadAssets(() => {});
    const shot = (braking: number) => {
      const s = ride(3, scripted, 4), cv = document.createElement("canvas"), sc = createScene(cv, { reducedMotion: true });
      s.riders.length = 1;
      s.vehicles.length = 0;
      Object.assign(s.riders[0], { mode: "riding", braking, signal: 0, attack: null, lean: 0, safeTicks: 0, y: 0 });
      sc.resize(900, 600, 1);
      sc.draw(s, 1);
      const copy = Object.assign(document.createElement("canvas"), { width: 900, height: 600 }).getContext("2d")!;
      copy.drawImage(cv, 0, 0);
      const d = copy.getImageData(0, 0, 900, 600).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] > 235 && d[i + 1] < 90 && d[i + 2] < 80) n++;
      return n;
    };
    return { off: shot(0), on: shot(8) };
  });
  expect(red.on).toBeGreaterThan(red.off + 100);
});

test("in Nepali no English is left on any screen, and it is remembered", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 4");
  await open(page);
  await game(page).getByRole("button", { name: "नेपाली" }).click();
  // Everything readable, apart from the names of keys, licences and the way back to English.
  const latin = () => game(page).evaluate((el) => {
    const copy = el.cloneNode(true) as HTMLElement;
    copy.querySelectorAll("kbd, .sr-credit, [lang=en], defs").forEach((n) => n.remove());
    return [...(copy.textContent ?? "").matchAll(/[A-Za-z0-9]+/g)].map((m) => m[0]);
  });
  expect(await latin()).toEqual([]);
  await game(page).getByRole("button", { name: "सेटिङ" }).click();
  expect(await latin()).toEqual([]);
  await page.keyboard.press("Escape");
  await open(page);
  await game(page).getByRole("button", { name: /^सुरु/ }).click();
  expect(await latin()).toEqual([]);
  await game(page).getByRole("button", { name: /^तहहरू/ }).click();
  expect(await latin()).toEqual([]);
  await game(page).locator(".sr-btn.hot").click();
  expect(await latin()).toEqual([]);
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
  await page.keyboard.down("w");
  await page.waitForTimeout(4500);
  expect(await latin()).toEqual([]);
  await page.screenshot({ path: "test-results/nepali.png" });
  await page.keyboard.press("Escape");
  if ((await game(page).getAttribute("data-state")) === "paused") { expect(await latin()).toEqual([]); await page.keyboard.press("Escape"); }
  await page.keyboard.down("w");
  await expect(game(page)).toHaveAttribute("data-state", "over", { timeout: 25_000 });
  expect(await latin()).toEqual([]);
});

test("WASD keeps working when nothing on the page has the keyboard", async ({ page }) => {
  await race(page);
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  await expect(game(page)).toHaveAttribute("data-state", "racing");
  await page.keyboard.down("w");
  await expect.poll(() => speed(page), { timeout: 8_000 }).toBeGreaterThan(20);
});

test("a key held through a pause still drives after Resume", async ({ page }) => {
  await race(page);
  await page.keyboard.down("w");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "paused");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "racing");
  await page.keyboard.down("w"); // a second down without an up is how a held key repeats
  await expect.poll(() => speed(page), { timeout: 8_000 }).toBeGreaterThan(20);
});

test("menu buttons carry icons, and each language its flag", async ({ page }) => {
  await open(page);
  for (const [name, icon] of [[/^Play/, "play"], ["Settings", "settings"], ["नेपाली", "flag-ne"]] as const) await expect(game(page).getByRole("button", { name }).locator(`svg[data-icon="${icon}"]`)).toBeVisible();
  await game(page).getByRole("button", { name: "Settings" }).click();
  await expect(toggle(page, "नेपाली").locator('svg[data-icon="flag-ne"]')).toBeVisible();
  await expect(toggle(page, "English").locator('svg[data-icon="flag-en"]')).toBeVisible();
});

test("the winner's painting shows, with the card clear of the racer's face", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 4");
  await race(page);
  await page.keyboard.down("w");
  await expect(game(page)).toHaveAttribute("data-state", "over", { timeout: 25_000 });
  await expect(game(page).locator(".sr-art")).toHaveAttribute("src", /first/);
  await game(page).locator(".sr-card").evaluate((e) => Promise.all(e.getAnimations().map((q) => q.finished))); // it slides up into place
  const all = (await game(page).boundingBox())!, card = (await game(page).locator(".sr-card").boundingBox())!;
  expect((card.y - all.y) / all.height).toBeGreaterThan(0.5);
  expect(card.y + card.height).toBeLessThanOrEqual(all.y + all.height);
});

test("the map screen shows each place's route, distance and difficulty, and remembers the choice", async ({ page }) => {
  await open(page);
  await game(page).getByRole("button", { name: /^Play/ }).click(); await game(page).getByRole("button", { name: /^Levels/ }).click();
  const cards = game(page).locator(".sr-pick");
  await expect(cards).toHaveCount(6);
  for (const [name, km] of [["Pokhara", "7.0 km"], ["Chitwan", "8.2 km"], ["Prithvi Highway", "7.8 km"], ["Kathmandu", "6.2 km"], ["Mustang", "7.4 km"], ["Sindhuli", "6.6 km"]]) {
    const card = game(page).getByRole("button", { name: new RegExp(name) });
    await expect(card).toContainText(km);
    await expect(card.locator("svg.sr-route path").first()).toHaveAttribute("d", /^M/);
    await expect(card.getByRole("img", { name: /Difficulty \d of 5/ })).toBeVisible();
  }
  // Each painting is there, nearly whole, with nothing laid over it; and it all fits without scrolling.
  await expect.poll(() => cards.locator("img").evaluateAll((all) => all.filter((i) => (i as HTMLImageElement).naturalWidth > 0).length)).toBe(6);
  const seen = await cards.evaluateAll((all) => all.map((c) => {
    const i = c.querySelector("img")!, b = i.getBoundingClientRect(), r = c.querySelector(".sr-route")!.getBoundingClientRect(), k = Math.max(b.width / i.naturalWidth, b.height / i.naturalHeight);
    return { src: i.dataset.place, shown: (b.width * b.height) / (i.naturalWidth * k * i.naturalHeight * k), clear: r.top >= b.bottom - 1 && r.right <= b.right - 4 };
  }));
  expect(new Set(seen.map((q) => q.src)).size).toBe(6);
  for (const q of seen) { expect(q.shown, q.src).toBeGreaterThan(0.85); expect(q.clear, q.src).toBe(true); }
  expect(await game(page).locator(".sr-maps .sr-sheet").evaluate((e) => e.scrollHeight - e.clientHeight)).toBeLessThan(2);
  const behind = game(page).locator("[data-map]");
  await expect(behind).toHaveAttribute("data-map", "pokhara");
  await page.keyboard.press("ArrowRight");
  await expect(game(page).getByRole("button", { name: /Chitwan/ })).toHaveAttribute("aria-pressed", "true");
  await expect(behind).toHaveAttribute("data-map", "chitwan"); // the painting follows the choice
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "choose");
  await page.keyboard.press("Escape");
  await expect(game(page)).toHaveAttribute("data-state", "menu");
  await open(page);
  await game(page).getByRole("button", { name: /^Play/ }).click(); await game(page).getByRole("button", { name: /^Levels/ }).click();
  await expect(game(page).getByRole("button", { name: /Chitwan/ })).toHaveAttribute("aria-pressed", "true");
});

for (const map of ["Chitwan", "Prithvi", "Kathmandu", "Mustang", "Sindhuli"]) test(`${map} loads its own scenery and can be ridden`, async ({ page }) => {
  const errors: string[] = [], got: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => { const m = /\/sets\/(\w+)\.webp/.exec(r.url()); if (m && r.headers()["content-type"]?.startsWith("image")) got.push(m[1]); });
  await open(page);
  expect(got).toEqual([]);
  await go(page, map);
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 12_000 });
  expect(got).toEqual([map.toLowerCase()]);
  await page.keyboard.down("w");
  await expect.poll(() => speed(page), { timeout: 10_000 }).toBeGreaterThan(30);
  expect(errors).toEqual([]);
});

test("the wind is shown at the top, in the middle", async ({ page }) => {
  await open(page);
  await go(page, "Mustang");
  await page.keyboard.down("w");
  const wind = game(page).locator(".sr-wind");
  await expect(wind).toBeVisible({ timeout: 45_000 });
  const [w, g] = [(await wind.boundingBox())!, (await game(page).boundingBox())!];
  expect(Math.abs(w.x + w.width / 2 - g.x - g.width / 2)).toBeLessThan(6);
  expect(w.y - g.y).toBeLessThan(g.height * 0.3);
});

test("before the park a panel names both ways and the rider picks by lining up", async ({ page }) => {
  await edit(page, /sim\/race\.ts/, "opts.playerBike, 10, -1.5", "opts.playerBike, 4440, -1.5");
  await open(page);
  await go(page, "Chitwan");
  await expect(game(page)).toHaveAttribute("data-state", "racing", { timeout: 12_000 });
  const fork = game(page).locator(".sr-fork");
  await page.keyboard.down("w");
  await expect(fork).toBeVisible({ timeout: 10_000 });
  await expect(fork).toContainText("National Park");
  await expect(fork).toContainText("Highway");
  await expect(fork.locator(".on")).toContainText("National Park"); // starts left of the middle
  await page.keyboard.down("d");
  await expect(fork.locator(".on")).toContainText("Highway");
  await page.screenshot({ path: "test-results/fork.png" });
});

test("after the line the camera pulls back for a couple of seconds, then everyone's time is listed", async ({ page }) => {
  await edit(page, /data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160");
  await edit(page, /sim\/rivals\.ts/, "pace: 33.4", "pace: 6");
  await race(page);
  await page.keyboard.down("w");
  await expect.poll(async () => (await saved(page))?.money, { timeout: 20_000, intervals: [30] }).toBe(5000);
  const crossed = Date.now();
  await expect(game(page).locator(".sr-dash")).toHaveCount(0);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "test-results/pullback.png" });
  await expect(game(page)).toHaveAttribute("data-state", "over", { timeout: 6_000 });
  expect(Date.now() - crossed).toBeGreaterThan(1900);
  const rows = game(page).locator(".sr-top li");
  await expect(rows).toHaveCount(8);
  await expect(rows.first()).toContainText("You");
  for (const row of await rows.all()) await expect(row).toContainText(/\d:\d\d\.\d|Did not finish/);
});

test("the graphics card paints the same picture as the plain canvas, in every map", async ({ page }) => {
  await page.goto("/");
  const maps = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const [{ createScene }, { loadAssets, loadPlace }, { createRace }, { MAPS }, { BIKES }] = await Promise.all(["render/scene", "load", "sim/race", "data/maps", "data/bikes"].map((f) => at(`/src/game/${f}.ts`)));
    await loadAssets(() => {});
    const out: { id: string; painter: string; off: number; dull: number }[] = [];
    for (const map of MAPS) {
      await loadPlace(map.id);
      const s = createRace({ map, seed: 3, playerBike: BIKES.commuter });
      Object.assign(s.riders[0], { z: 1500, speed: 20 });
      const shot = (painter: "gl" | "2d") => {
        const cv = document.createElement("canvas"), sc = createScene(cv, { reducedMotion: true, painter });
        sc.resize(960, 540, 1);
        sc.draw(s, 1);
        // Small enough that only real differences count, not how each one softens an edge.
        const c = Object.assign(document.createElement("canvas"), { width: 96, height: 54 }).getContext("2d")!;
        c.imageSmoothingQuality = "high";
        c.drawImage(cv, 0, 0, 96, 54);
        return { data: c.getImageData(0, 0, 96, 54).data, painter: sc.painter };
      };
      const a = shot("gl"), b = shot("2d");
      let off = 0, lo = 255, hi = 0;
      for (let i = 0; i < a.data.length; i++) if (i % 4 < 3) { off += Math.abs(a.data[i] - b.data[i]); lo = Math.min(lo, a.data[i]); hi = Math.max(hi, a.data[i]); }
      out.push({ id: map.id, painter: a.painter, off: off / (a.data.length * 0.75), dull: 255 - (hi - lo) });
    }
    return out;
  });
  expect(maps).toHaveLength(6);
  for (const m of maps) {
    expect(m.painter).toBe("gl");
    expect(m.dull, m.id).toBeLessThan(150); // not a blank screen
    expect(m.off, m.id).toBeLessThan(6);
  }
});

test("the fast pen puts its strength and place back after each save", async ({ page }) => {
  await page.goto("/");
  const seen = await page.evaluate(async () => {
    const { createPen } = await import(/* @vite-ignore */ "/src/game/render/pen.ts" as string);
    const read = (painter: "gl" | "2d") => {
      const cv = Object.assign(document.createElement("canvas"), { width: 60, height: 20 }), { pen } = createPen(cv, painter);
      pen.fillStyle = "#000"; pen.fillRect(0, 0, 60, 20);
      pen.globalAlpha = 0.1; pen.save(); pen.translate(9, 9); pen.restore();
      pen.globalAlpha = 1; pen.save(); pen.translate(20, 0); pen.restore();
      pen.fillStyle = "#fff"; pen.fillRect(0, 0, 20, 20); // full strength, unmoved
      pen.fillStyle = "rgba(255,0,0,.5)"; pen.beginPath(); pen.arc(30, 10, 8, 0, 7); pen.fill();
      pen.globalCompositeOperation = "lighter"; pen.fillStyle = "#204060"; pen.fillRect(40, 0, 20, 20); pen.fillRect(40, 0, 20, 20);
      pen.show?.();
      const c = Object.assign(document.createElement("canvas"), { width: 60, height: 20 }).getContext("2d")!;
      c.drawImage(cv, 0, 0);
      return [10, 30, 50].map((x) => [...c.getImageData(x, 10, 1, 1).data.slice(0, 3)]);
    };
    return { gl: read("gl"), plain: read("2d") };
  });
  seen.plain.flat().forEach((v, i) => expect(Math.abs(seen.gl.flat()[i] - v), `value ${i}`).toBeLessThan(4));
});

test("the mirrors show the road behind, and whoever is on it", async ({ page }) => {
  await ride(page);
  const glass = page.locator(".sadak .sr-glass");
  await expect(glass).toHaveCount(2);
  const colours = () => glass.evaluateAll((l) => l.map((e) => { const cv = e as HTMLCanvasElement, d = cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 40) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size; }));
  await expect.poll(async () => Math.min(...(await colours())), { timeout: 10000 }).toBeGreaterThan(20);
  const changed = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ p);
    const [{ paintMirror }, { createRace }, { mapById }, { BIKES }] = await Promise.all(["render/mirror", "sim/race", "data/maps", "data/bikes"].map((f) => at(`/src/game/${f}.ts`)));
    const s = createRace({ map: mapById("pokhara"), seed: 1, playerBike: BIKES.commuter, rivals: 1 }), p = s.riders[0];
    Object.assign(p, { z: 2000, x: -1 }); s.riders = s.riders.slice(0, 2); s.vehicles = [];
    const paint = (side: number) => { const cv = Object.assign(document.createElement("canvas"), { width: 272, height: 160 }); paintMirror(cv, s, side); return cv.getContext("2d")!.getImageData(0, 0, 272, 160).data; };
    const diff = (side: number) => { Object.assign(s.riders[1], { z: 1000 }); const a = paint(side); Object.assign(s.riders[1], { z: 1993, x: -3.5 }); const b = paint(side); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 12) n++; return n; };
    return [diff(-1), diff(1)];
  });
  expect(changed[0]).toBeGreaterThan(1500); // close behind on the left
  expect(changed[1]).toBe(0);
});
