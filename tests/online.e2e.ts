import { devices, expect, test, type Browser, type Page } from "@playwright/test";
import { rulesVersion } from "../tools/rules-version.mjs";
import type { serve as Serve } from "../server/serve";

type Server = Awaited<ReturnType<typeof Serve>>;
let server: Server;
const SHORT = 420; // metres of road in these tests, the same in the browser and on the server
const open = async (port = 0) => {
  (globalThis as Record<string, unknown>).__RULES__ = rulesVersion();
  (await import("../src/game/data/maps")).mapById("pokhara").length = SHORT;
  return (await import("../server/serve")).serve({ port, origins: ["http://localhost:5197"], maxRooms: 50, perAddress: 500 });
};
test.beforeAll(async () => { server = await open(); });
test.afterAll(() => server.stop());
test.use({ actionTimeout: 15_000 });
test.afterEach(async ({ browser }) => { for (const c of browser.contexts()) await c.close(); });

const game = (page: Page) => page.locator(".sadak");
const button = (page: Page, name: string | RegExp) => game(page).getByRole("button", { name });
const state = (page: Page, s: string, timeout = 15_000) => expect(game(page)).toHaveAttribute("data-state", s, { timeout });
const saved = (page: Page) => page.evaluate(() => localStorage.getItem("sadak-raja:save"));
const code = async (page: Page) => (await game(page).getByTestId("code").textContent({ timeout: 15_000 }))!;
/** A browser of its own, whose line leads to this file's server. */
async function person(browser: Browser, name: string, over: { path?: string; port?: number; look?: string; lang?: string; device?: object } = {}) {
  const page = await (await browser.newContext({ baseURL: "http://localhost:5197", viewport: { width: 1280, height: 800 }, ...over.device })).newPage(), errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(({ port, name, look, lang }) => {
    if (!localStorage.getItem("sadak-raja:save")) localStorage.setItem("sadak-raja:save", JSON.stringify({ version: 1, money: 2500, best: {}, language: lang, map: "pokhara", news: 99, sound: { voice: false, effects: false, music: false } }));
    if (name && !localStorage.getItem("sadak-raja:me")) localStorage.setItem("sadak-raja:me", JSON.stringify({ name, look }));
    const Real = window.WebSocket;
    window.WebSocket = class extends Real { constructor(url: string | URL, p?: string | string[]) { super(String(url).endsWith("/play") ? `ws://localhost:${port}/play` : url, p); if (String(url).endsWith("/play")) (window as any).__line = this; } } as typeof WebSocket;
  }, { port: over.port ?? server.port, name, look: over.look ?? "player", lang: over.lang ?? "en" });
  await page.route(/data\/maps\.ts/, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: `${await res.text()}\nPOKHARA.length = ${SHORT};` }); });
  await page.goto(over.path ?? "/sadak-raja/");
  return Object.assign(page, { errors });
}
async function make(page: Page) { await state(page, "menu"); await button(page, /^Play/).click(); await button(page, /^With friends/).click(); await state(page, "online"); await button(page, "Make a room").click(); return code(page); }
async function pair(browser: Browser) { const a = await person(browser, "Sujen"), c = await make(a), b = await person(browser, "Asha", { path: `/sadak-raja/?room=${c}`, look: "momo" }); await expect(game(b).getByTestId("code")).toHaveText(c, { timeout: 15_000 }); return { a, b, c }; }

test("a link leads straight into the room, and each sees the other", async ({ browser }) => {
  const { a, b, c } = await pair(browser);
  expect(a.url()).toContain(`?room=${c}`);
  for (const p of [a, b]) for (const n of ["Sujen", "Asha"]) await expect(game(p).locator(".sr-rider.in", { hasText: n })).toBeVisible();
  await button(a, "Next road").click(); await expect(game(b).locator(".sr-road")).toContainText("Chitwan");
  await expect(button(b, "Start race")).toHaveCount(0);
  await button(b, /Hero Hiralal/).click(); await expect(game(a).locator(".sr-rider.in", { hasText: "Asha" })).toContainText("Hero Hiralal");
  await a.screenshot({ path: "test-results/online-room.png" });
  await a.waitForTimeout(3000); for (const p of [a, b]) await state(p, "online"); // nothing starts by itself
  await button(a, "Leave").click(); await state(a, "choose"); expect(a.url()).not.toContain("room");
  await expect(button(b, "Start race")).toBeVisible(); expect([...a.errors, ...b.errors]).toEqual([]);
});
test("on a first visit a link asks only for a name, typed without steering the menus", async ({ browser }) => {
  const a = await person(browser, "Sujen"), c = await make(a), b = await person(browser, "", { path: `/sadak-raja/?room=${c}` });
  const field = game(b).getByRole("textbox", { name: "Your name" }); await expect(field).toBeFocused({ timeout: 15_000 });
  await b.keyboard.type("wasd f b"); await expect(field).toHaveValue("wasd f b"); await b.keyboard.press("Enter");
  await expect(game(a).locator(".sr-rider.in", { hasText: "wasd f b" })).toBeVisible();
});
test("a code can be typed in", async ({ browser }) => {
  const a = await person(browser, "Sujen"), c = await make(a), b = await person(browser, "Asha", { look: "yeti" });
  await state(b, "menu"); await button(b, /^Play/).click(); await button(b, /^With friends/).click();
  await game(b).getByRole("textbox", { name: /Room code/ }).fill(c.toLowerCase()); await b.screenshot({ path: "test-results/online-door.png" }); await button(b, "Join").click(); await expect(game(b).getByTestId("code")).toHaveText(c);
});
test("a link to a room that has closed says so, and offers a new one", async ({ browser }) => {
  const a = await person(browser, "Sujen", { path: "/sadak-raja/?room=ABCDEF" }); await expect(game(a).getByText("Room closed")).toBeVisible({ timeout: 15_000 });
  await button(a, "Make a room").click(); await button(a, "Make a room").click(); expect(await code(a)).toHaveLength(6);
});
test("with the server down it says so; Retry works once it is back, and solo never needed it", async ({ browser }) => {
  const spare = await open(), port = spare.port; await spare.stop();
  const a = await person(browser, "Sujen", { port }); await state(a, "menu"); await button(a, /^Play/).click(); await button(a, /^With friends/).click(); await button(a, "Make a room").click();
  await expect(game(a).getByText("No connection")).toBeVisible({ timeout: 15_000 }); await a.screenshot({ path: "test-results/online-lost.png" });
  const back = await open(port); await button(a, "Retry").click(); expect(await code(a)).toHaveLength(6);
  await back.stop(); await expect(game(a).getByText("Connection lost")).toBeVisible();
  await button(a, "Leave").click(); await button(a, /^Levels/).click(); await button(a, "Ride").click(); await state(a, "racing");
});
test("solo asks nothing of the race server, and does not download the online part", async ({ browser }) => {
  const a = await person(browser, "Sujen"), lines: string[] = [], files: string[] = []; a.on("websocket", (w) => lines.push(w.url())); a.on("request", (r) => files.push(r.url()));
  await a.reload(); await state(a, "menu"); await button(a, /^Play/).click(); await button(a, /^Levels/).click(); await button(a, "Ride").click(); await state(a, "racing"); await a.waitForTimeout(1500);
  await a.keyboard.press("Escape"); await button(a, "Quit race").click(); await button(a, /^Play/).click(); await button(a, /^Endless/).click(); await state(a, "racing"); await a.waitForTimeout(1500);
  expect(lines.filter((u) => u.includes("/play"))).toEqual([]); expect(files.filter((u) => /\/play$|ui\/Room|\/online\/|assets\/online-/.test(u))).toEqual([]);
});

/** As on a busy computer: the page is a while behind the race. */
const sluggish = (p: Page) => p.addInitScript(() => { const Real = window.MessageChannel; window.MessageChannel = class extends Real { constructor() { super(); const port = this.port2, post = port.postMessage.bind(port); port.postMessage = ((m: unknown) => void setTimeout(() => post(m), 120)) as typeof port.postMessage; } }; });
const speed = async (p: Page) => Number(await game(p).getByTestId("speed").textContent());
test("two browsers ride one race to the same finishing order, and money and records stay as they were", async ({ browser }) => {
  test.setTimeout(150_000);
  const { a, b } = await pair(browser); for (const p of [a, b]) { await sluggish(p); await p.reload(); await state(p, "online"); await code(p); }
  const before = [await saved(a), await saved(b)];
  await game(a).getByRole("switch", { name: /Computer riders/ }).click(); await expect(game(b).getByText("Computer riders: Off")).toBeVisible(); await button(a, "Start race").click();
  for (const p of [a, b]) await state(p, "racing", 25_000);
  await a.bringToFront(); await a.keyboard.down("w"); await b.keyboard.down("w");
  await expect.poll(() => speed(a), { timeout: 15_000 }).toBeGreaterThan(20); await a.screenshot({ path: "test-results/online-race.png" });
  await expect(game(a).locator(".sr-place")).toContainText("Asha");
  await b.evaluate(() => { setInterval(() => window.dispatchEvent(new Event("blur")), 100); }); // attention elsewhere, at the finish too: the computer rides on
  for (const p of [a, b]) await expect(game(p).locator(".sr-together .sr-top li")).toHaveCount(2, { timeout: 100_000 });
  const table = (p: Page) => game(p).locator(".sr-together .sr-top li").allInnerTexts(); expect(await table(a)).toEqual(await table(b));
  await a.waitForTimeout(1200); await a.screenshot({ path: "test-results/online-end-a.png" }); await b.screenshot({ path: "test-results/online-end-b.png" });
  expect([await saved(a), await saved(b)]).toEqual(before);
  for (const p of [a, b]) await button(p, "Back to the room").click();
  await button(a, "Start race").click(); await state(a, "racing", 25_000); expect([...a.errors, ...b.errors]).toEqual([]);
});
test("a pause or a lost line stops nobody, and the bike is there on return", async ({ browser }) => {
  test.setTimeout(90_000);
  const { a, b, c } = await pair(browser); await button(a, "Next road").click(); await button(a, "Start race").click(); for (const p of [a, b]) await state(p, "racing", 25_000);
  await a.keyboard.down("w"); await b.keyboard.down("w"); await expect.poll(() => speed(b), { timeout: 15_000 }).toBeGreaterThan(20);
  await a.keyboard.press("Escape"); await state(a, "paused"); await expect(game(a).getByText("The race goes on.")).toBeVisible(); await expect(button(a, "Restart")).toHaveCount(0); await a.screenshot({ path: "test-results/online-paused.png" });
  await expect.poll(() => speed(a), { timeout: 15_000 }).toBeGreaterThan(20); expect(await speed(b)).toBeGreaterThan(5); // the computer rides
  await a.keyboard.press("Escape"); await state(a, "racing");
  await b.evaluate(() => (window as any).__line.close()); await expect(game(b).getByText("Connection lost")).toBeVisible(); await expect(game(b).getByText("Connection lost")).toHaveCount(0, { timeout: 10_000 }); await state(b, "racing");
  await b.reload(); await state(b, "racing", 25_000); await b.keyboard.down("w"); await expect.poll(() => speed(b), { timeout: 15_000 }).toBeGreaterThan(20); expect(b.url()).toContain(c);
  await a.keyboard.press("Escape"); await button(a, "Leave").click(); await state(a, "choose"); await expect.poll(() => speed(b), { timeout: 15_000 }).toBeGreaterThan(20); expect([...a.errors, ...b.errors]).toEqual([]);
});

const SIZES: [string, object][] = [["wide", { viewport: { width: 1280, height: 720 } }], ["window", { viewport: { width: 860, height: 560 } }], ["square", { viewport: { width: 1024, height: 768 } }], ["upright", devices["iPhone SE"]], ["sideways", devices["iPhone SE landscape"]], ["tablet", devices["iPad Mini"]]];
for (const [size, device] of SIZES) for (const lang of ["en", "ne"]) test(`the room fits: ${size}, ${lang}`, async ({ browser }) => {
  const { defaultBrowserType: _, ...d } = device as { defaultBrowserType?: string }, p = await person(browser, "", { lang, device: d, path: "/sadak-raja/?room=ABCDEF" });
  const field = game(p).getByRole("textbox").first(); await expect(field).toBeVisible({ timeout: 15_000 });
  /** Everything inside the card, nothing on top of anything else, the main button in view without scrolling. */
  const fits = async () => expect(await game(p).evaluate((el) => {
    const card = el.querySelector(".sr-card")!, c = card.getBoundingClientRect(), wrong: string[] = [], all = [...card.querySelectorAll<HTMLElement>("button, input, [data-testid=code], h2, .sr-road b, p")].filter((e) => e.offsetParent), name = (e: Element) => (e.textContent || e.tagName).slice(0, 20);
    if (c.left < -1 || c.right > innerWidth + 1) wrong.push("card off the screen");
    for (const e of all) { const r = e.getBoundingClientRect(); if (r.left < c.left || r.right > c.right || r.top < c.top || r.bottom > c.bottom) wrong.push(`${name(e)} leaves the card`); if (e.scrollWidth > e.clientWidth + 1 && e.matches("button:not(.sr-rider), [data-testid=code]") && e.clientWidth) wrong.push(`${name(e)} is cut`); }
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => { if (a.contains(b) || b.contains(a)) return; const q = a.getBoundingClientRect(), r = b.getBoundingClientRect(); if (Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1) wrong.push(`${name(a)} over ${name(b)}`); }));
    const hot = card.querySelector(".sr-btn.hot")!.getBoundingClientRect(), corner = el.querySelector(".sr-corner")?.getBoundingClientRect(); if (hot.top < 0 || hot.bottom > innerHeight) wrong.push("main button out of view");
    if (corner) for (const e of all) { const r = e.getBoundingClientRect(); if (r.right > corner.left && r.left < corner.right && r.bottom > corner.top && r.top < corner.bottom) wrong.push(`${name(e)} under the corner button`); }
    return wrong;
  })).toEqual([]);
  await field.fill("श्रेष्ठ दाइ"); await fits(); await p.waitForTimeout(400); await p.screenshot({ path: `test-results/fit-${size}-${lang}-door.png` });
  await game(p).locator('button[type="submit"]').first().click(); await expect(game(p).getByRole("heading")).toBeVisible();
  await game(p).locator(".sr-btn.hot").click(); await game(p).locator(".sr-btn.hot").click(); await code(p); await fits(); await game(p).locator(".sr-sheet").evaluate((e) => e.scrollTo(0, 0)); await p.waitForTimeout(400); await p.screenshot({ path: `test-results/fit-${size}-${lang}-room.png` });
  if (lang === "ne") expect((await game(p).locator(".sr-card").innerText()).replace(await code(p), "")).not.toMatch(/[A-Za-z0-9]/);
});
