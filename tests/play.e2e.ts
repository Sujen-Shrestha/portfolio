import { devices, expect, test, type Page } from "@playwright/test";

const game = (page: Page) => page.locator(".sadak");
const state = (page: Page, s: string, timeout = 15_000) => expect(game(page)).toHaveAttribute("data-state", s, { timeout });
const button = (page: Page, name: string | RegExp) => game(page).getByRole("button", { name });
async function open(page: Page) { await page.goto("/"); await page.getByRole("button", { name: "Sadak Raja" }).first().click(); await state(page, "menu"); }
/** A road short enough to finish in a test. */
async function short(page: Page) {
  for (const [file, from, to] of [[/data\/pokhara\.ts/, "const LENGTH = 7e3", "const LENGTH = 160"], [/sim\/rivals\.ts/, "pace: 33.4", "pace: 4"]] as const) await page.route(file, async (r) => { const res = await r.fetch(), body = await res.text(); if (!body.includes(from)) throw new Error(`${from} not found`); await r.fulfill({ response: res, body: body.replace(from, to) }); });
}

test("the whole game can be worked from the keyboard, even after a click on the picture", async ({ page }) => {
  await open(page);
  await game(page).click({ position: { x: 40, y: 200 } });
  await page.keyboard.press("ArrowRight"); // brings the keyboard back to the buttons
  await expect(button(page, /^Play/)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(button(page, "Best times")).toBeFocused();
  await page.keyboard.press("Enter");
  await state(page, "records");
  await page.keyboard.press("Escape");
  await state(page, "menu");
  await page.keyboard.press("ArrowLeft"); // round to the last
  await expect(button(page, "नेपाली")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await state(page, "settings");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(game(page).locator(".sr-switch:focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(button(page, /^Play/)).toBeFocused();
  await page.keyboard.press("Enter");
  await state(page, "choose"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter");
  await state(page, "maps");
  await page.keyboard.press("ArrowDown");
  await expect(button(page, /Kathmandu/)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowDown");
  await expect(game(page).locator(".sr-actions button:focus")).toHaveCount(1);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await state(page, "racing");
  await page.keyboard.press("Escape");
  await expect(button(page, "Resume")).toBeFocused();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await state(page, "menu");
});

test("the end fades out and the painting fades in, then the arrows and Enter choose what is next", async ({ page }) => {
  await short(page);
  await open(page);
  await page.keyboard.press("Enter");
  await state(page, "choose"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Enter");
  await state(page, "maps");
  await page.keyboard.press("Enter");
  await state(page, "racing");
  await expect(game(page).locator(".sr-curtain.open")).toHaveCount(0, { timeout: 5000 });
  await page.keyboard.down("ArrowUp");
  await expect(game(page).locator(".sr-curtain")).toHaveCount(1, { timeout: 25_000 });
  await state(page, "over", 3000);
  const seen = await game(page).locator(".sr-ending .sr-art").evaluate((e) => new Promise<number[]>((done) => { const v: number[] = []; const t = setInterval(() => { v.push(Number(getComputedStyle(e).opacity)); if (v.length > 24) { clearInterval(t); done(v); } }, 50); }));
  expect(seen[0]).toBeLessThan(0.7);
  expect(seen[seen.length - 1]).toBe(1);
  await page.keyboard.up("ArrowUp");
  await expect(button(page, "Race again")).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await state(page, "menu");
  await button(page, "Best times").click();
  const pokhara = game(page).getByRole("region", { name: "Pokhara" });
  await expect(pokhara.locator("li")).toHaveCount(1);
  await expect(pokhara).toContainText(/\d:\d\d\.\d/);
  await expect(pokhara).toContainText("You won");
  await expect(game(page).getByRole("region", { name: "Mustang" })).toContainText("Not ridden yet");
});

const PHONES: [string, object][] = [["a phone on its side", devices["Pixel 7 landscape"]], ["a phone held upright", devices["Pixel 7"]], ["a tablet", { ...devices["Pixel 7"], viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2 }]];
for (const [name, device] of PHONES) test(`${name} can play by touch, with the game filling the screen`, async ({ browser }, info) => {
  const page = await (await browser.newContext({ ...device, baseURL: info.project.use.baseURL })).newPage(), id = name.replace(/\W/g, "");
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Close About me" }).tap();
  await page.getByRole("button", { name: "Sadak Raja" }).first().tap();
  await state(page, "menu");
  const size = page.viewportSize()!, inside = async (what: string) => { for (const b of await game(page).locator(what).all()) { const q = (await b.boundingBox())!; expect(q.x, what).toBeGreaterThanOrEqual(-1); expect(q.x + q.width, what).toBeLessThanOrEqual(size.width + 1); } };
  await inside(".sr-actions button");
  await page.screenshot({ path: `test-results/${id}-menu.png` });
  await expect(page.getByRole("button", { name: "Close Sadak Raja" })).toBeVisible();
  await button(page, "Best times").tap(); await page.waitForTimeout(400); await inside(".sr-pick"); await page.screenshot({ path: `test-results/${id}-records.png` });
  await button(page, "Back").tap();
  await button(page, /^Play/).tap(); await button(page, /^Levels/).tap();
  await state(page, "maps");
  await page.waitForTimeout(400);
  await inside(".sr-pick, .sr-actions button");
  await page.screenshot({ path: `test-results/${id}-maps.png` });
  const go = (await button(page, "Ride").boundingBox())!;
  expect(go.y + go.height, "Ride is on screen without scrolling").toBeLessThanOrEqual(size.height);
  await button(page, "Ride").tap();
  await state(page, "racing");
  const all = (await game(page).boundingBox())!;
  expect(all.width).toBeGreaterThan(size.width - 2); expect(all.height).toBeGreaterThan(size.height - 2);
  await expect.poll(async () => Number(await game(page).getByTestId("speed").textContent()), { timeout: 12_000 }).toBeGreaterThan(30); // nobody is holding the throttle
  const steer = (await game(page).locator(".sr-steer").boundingBox())!, cdp = await page.context().newCDPSession(page);
  const touch = (type: string, points: object[]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points } as never);
  await touch("touchStart", [{ x: steer.x + steer.width * 0.85, y: steer.y + steer.height / 2 }]);
  await expect(game(page).locator(".sr-steer")).toHaveAttribute("data-way", "right");
  await page.waitForTimeout(250);
  await page.screenshot({ path: `test-results/${id}-race.png` });
  await touch("touchMove", [{ x: steer.x + steer.width * 0.1, y: steer.y + steer.height / 2 }]);
  await expect(game(page).locator(".sr-steer")).toHaveAttribute("data-way", "left");
  await touch("touchEnd", []);
  await expect(game(page).locator(".sr-steer")).toHaveAttribute("data-way", "");
  await expect.poll(async () => Number(await game(page).getByTestId("speed").textContent()), { timeout: 15_000 }).toBeGreaterThan(30); // on a slow machine that long turn may have ended in the bushes
  const before = Number(await game(page).getByTestId("speed").textContent()), stop = (await button(page, "Brake").boundingBox())!;
  await touch("touchStart", [{ x: stop.x + stop.width / 2, y: stop.y + stop.height / 2 }]);
  await expect.poll(async () => Number(await game(page).getByTestId("speed").textContent()), { timeout: 4000 }).toBeLessThan(before * 0.6);
  await touch("touchEnd", []);
  await button(page, "Pause").tap();
  await state(page, "paused");
  await page.screenshot({ path: `test-results/${id}-paused.png` });
  expect(errors).toEqual([]);
});

for (const [width, height] of [[360, 640], [390, 664], [430, 860]]) test(`upright at ${width}x${height}, nothing in the race covers anything else`, async ({ browser }, info) => {
  const page = await (await browser.newContext({ ...devices["Pixel 7"], viewport: { width, height }, baseURL: info.project.use.baseURL })).newPage();
  await page.addInitScript(() => localStorage.setItem("sadak-raja:save", JSON.stringify({ version: 1, money: 0, best: {}, language: "en", map: "mustang", news: 99 })));
  await page.route(/ui\/Game\.tsx/, async (r) => { const res = await r.fetch(), body = await res.text(), next = body.replace("race.current = createRace(", "race.current = window.__race = createRace("); if (next === body) throw new Error("no race to hold"); await r.fulfill({ response: res, body: next }); });
  await page.goto("/");
  await page.getByRole("button", { name: "Close About me" }).tap();
  await page.getByRole("button", { name: "Sadak Raja" }).first().tap();
  await button(page, /^Play/).tap(); await button(page, /^Levels/).tap(); await state(page, "maps"); await button(page, "Ride").tap(); await state(page, "racing");
  // Safari ignores the scale of HTML inside an SVG: mirrors came out huge and the map blank.
  await expect(game(page).locator("foreignObject")).toHaveCount(0);
  const apart = (want: string[]) => page.evaluate((want) => {
    const all = [".sr-place b", ".sr-place em", ".sr-place p", ".sr-heat", ".sr-foe", ".sr-wind", ".sr-fork", ".sr-site", ".sr-warn", ".sr-foot-help", ".sr-steer", ".sr-hits button", ".sr-corner", ".sr-mirror", ".sr-dash:not(.off) svg"];
    const list = all.flatMap((q) => [...document.querySelectorAll(`.sadak ${q}`)].filter((e) => e.getClientRects().length).map((e) => ({ q, r: e.getBoundingClientRect() })));
    const bad = want.filter((q) => !document.querySelector(`.sadak ${q}`)).map((q) => `${q} is missing`);
    for (const { q, r } of list) if (!/mirror|dash/.test(q) && (r.left < -1 || r.right > innerWidth + 1)) bad.push(`${q} runs off the side`);
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => { if ([/dash|mirror/, /place/].some((k) => k.test(a.q) && k.test(b.q))) return; const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (x > 2 && y > 2) bad.push(`${a.q} over ${b.q}`); }));
    return [...new Set(bad)];
  }, want);
  const put = (what: object) => page.evaluate((what) => { const s = (window as never as { __race: { riders: object[] } }).__race; Object.assign(s.riders[0], what); }, what);
  await expect.poll(() => apart([".sr-foe", ".sr-heat", ".sr-steer", ".sr-mirror"]), { timeout: 3000 }).toEqual([]);
  const wide = await game(page).locator(".sr-count").evaluate(async (e) => { await Promise.all(e.getAnimations().map((a) => a.finished)); e.textContent = "GO!"; const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width; });
  expect(wide).toBeLessThan(width * 0.8);
  await expect(game(page).locator(".sr-count")).toHaveCount(0, { timeout: 12_000 });
  await put({ z: 2500, x: -2, speed: 25 });
  await expect.poll(() => apart([".sr-fork", ".sr-wind", ".sr-place em"]), { timeout: 9000 }).toEqual([]);
  await page.screenshot({ path: `test-results/upright-${width}-fork.png` });
  await page.evaluate(() => { const s = (window as never as { __race: { riders: { z: number }[] } }).__race, q = s.riders[0]; Object.assign(q, { mode: "crashed", modeTicks: 90, speed: 0, starting: 0, fallen: { z: q.z + 60, x: 1, y: 0, speed: 0, vx: 0, vy: 0 } }); });
  await expect.poll(() => apart([".sr-foot-help", ".sr-steer"]), { timeout: 4000 }).toEqual([]);
  await page.screenshot({ path: `test-results/upright-${width}-foot.png` });
});

test("an older phone, whose card takes no picture over 4096 across, still draws with its card", async ({ browser }, info) => {
  const page = await (await browser.newContext({ ...devices["Pixel 7"], baseURL: info.project.use.baseURL })).newPage();
  await page.addInitScript(() => {
    const real = WebGL2RenderingContext.prototype.getParameter, w = window as never as { tallest: number };
    w.tallest = 0;
    WebGL2RenderingContext.prototype.getParameter = function (p: number) { return p === this.MAX_TEXTURE_SIZE ? 4096 : real.call(this, p); };
    const send = WebGL2RenderingContext.prototype.texImage2D as (...a: unknown[]) => void;
    WebGL2RenderingContext.prototype.texImage2D = function (this: WebGL2RenderingContext, ...a: unknown[]) { const pic = a[a.length - 1] as HTMLCanvasElement; w.tallest = Math.max(w.tallest, pic?.width ?? 0, pic?.height ?? 0); return send.apply(this, a); } as never;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Close About me" }).tap();
  await page.getByRole("button", { name: "Sadak Raja" }).first().tap();
  await button(page, /^Play/).tap(); await button(page, /^Levels/).tap(); await state(page, "maps"); await button(page, "Ride").tap(); await state(page, "racing");
  await expect(game(page).locator(".sr-map")).toBeVisible();
  const seen = () => page.evaluate(() => ({ card: !!document.querySelector<HTMLCanvasElement>(".sadak canvas:not(.sr-glass)")!.getContext("webgl2"), tallest: (window as never as { tallest: number }).tallest }));
  await expect.poll(async () => (await seen()).tallest).toBeGreaterThan(1024);
  const { card, tallest } = await seen();
  expect(card).toBe(true); expect(tallest).toBeLessThanOrEqual(4096);
});
