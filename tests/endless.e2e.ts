import { devices, expect, test, type Page } from "@playwright/test";

const game = (page: Page) => page.locator(".sadak");
const button = (page: Page, name: string | RegExp) => game(page).getByRole("button", { name });
const state = (page: Page, s: string | RegExp, timeout = 12_000) => expect(game(page)).toHaveAttribute("data-state", s, { timeout });
type Held = { __trip: { leg: number; before: number; race: { tick: number; vehicles: object[]; prowlers: object[]; riders: { kind: string; z: number; x: number; speed: number; mode: string; frame: number }[]; map: { id: string; length: number; segments: { lake?: number }[] } } } };

/** Open the game with its trip within reach, and stop at the choice of how to ride. */
async function choose(page: Page, save: object = {}, desktop = false) {
  await page.addInitScript((s) => { if (!localStorage.getItem("sadak-raja:save")) localStorage.setItem("sadak-raja:save", JSON.stringify({ version: 1, money: 0, best: {}, language: "en", map: "pokhara", news: 99, ...s })); }, save);
  await page.route(/ui\/Game\.tsx/, async (r) => { const res = await r.fetch(), body = await res.text(), next = body.replace(/trip\.current = (t\d*);/, "window.__trip = trip.current = $1;"); if (next === body) throw new Error("no trip to hold"); await r.fulfill({ response: res, body: next }); });
  await page.goto(desktop ? "/" : "/sadak-raja/");
  if (desktop) await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  await state(page, "menu", 15_000);
  await button(page, /^Play/).click();
  await state(page, "choose");
}
const setOff = async (page: Page, save?: object) => { await choose(page, save); await button(page, /^Endless/).click(); await state(page, "racing"); await expect.poll(() => read(page).then((t) => t.tick), { timeout: 12_000 }).toBeGreaterThan(185); };
const read = (page: Page) => page.evaluate(() => { const t = (window as never as Held).__trip, p = t.race.riders[0]; return { leg: t.leg, before: t.before, tick: t.race.tick, id: t.race.map.id, z: p.z, speed: p.speed, mode: p.mode, length: t.race.map.length }; });
/** Put the rider so many metres before the gate, with the road to themselves. */
const near = (page: Page, metres: number) => page.evaluate((m) => { const r = (window as never as Held).__trip.race; r.vehicles.length = r.prowlers.length = 0; r.riders.splice(1); Object.assign(r.riders[0], { z: r.map.length - m, x: 0, speed: 30, mode: "riding" }); }, metres);

test("Play offers both ways to ride, and Back goes one step at a time", async ({ page }) => {
  await choose(page, { trips: [{ m: 12_340, places: 2 }] });
  await expect(button(page, /^Endless/)).toBeFocused();
  await expect(button(page, /^Endless/)).toContainText("12.3 km");
  await button(page, /^Levels/).click();
  await state(page, "maps");
  await page.keyboard.press("Escape"); await state(page, "choose");
  await page.keyboard.press("Escape"); await state(page, "menu");
  await button(page, /^Best times/).click();
  await expect(game(page).locator(".sr-trips")).toContainText("12.3 km");
});

test("the gate leads on to the next place at speed, with the throttle still held", async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await setOff(page);
  expect((await read(page)).id).toBe("mustang");
  await page.keyboard.down("ArrowUp");
  await near(page, 20);
  await expect.poll(() => read(page).then((t) => t.leg), { timeout: 10_000 }).toBe(2);
  await state(page, "racing");
  const a = await read(page);
  expect(a.id).toBe("pokhara"); expect(a.speed).toBeGreaterThan(24); expect(a.mode).toBe("riding"); expect(a.before).toBeGreaterThan(4900);
  await expect(game(page).locator(".sr-site")).toHaveText("Welcome to Pokhara");
  await expect(game(page).getByTestId("trip")).toContainText("km");
  await expect.poll(() => read(page).then((t) => t.z)).toBeGreaterThan(a.z + 20); // nobody pressed anything again
  expect(errors).toEqual([]);
});

test("if the next place will not download the trip waits, and goes on after Retry", async ({ page }) => {
  await setOff(page);
  await near(page, 20); await expect.poll(() => read(page).then((t) => t.leg), { timeout: 10_000 }).toBe(2);
  await state(page, "racing");
  await page.route(/sets\/prithvi\.webp/, (r) => r.abort());
  const { before } = await read(page);
  await near(page, 20);
  await state(page, "stuck");
  expect((await read(page)).before).toBe(before);
  await button(page, "Retry").click();
  await state(page, "gate", 3000).catch(() => {}); await state(page, "stuck");
  await page.unroute(/sets\/prithvi\.webp/);
  await button(page, "Retry").click();
  await state(page, "racing");
  const t = await read(page);
  expect(t).toMatchObject({ leg: 3, id: "prithvi" }); expect(t.before).toBeGreaterThan(before + 4900);
});

test("looking away while passing a gate ends on Paused, and Resume rides on", async ({ page }) => {
  await setOff(page);
  await near(page, 15);
  await state(page, "gate");
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await state(page, "paused");
  const a = await read(page); expect(a.leg).toBe(2);
  await page.waitForTimeout(500);
  expect((await read(page)).tick).toBe(a.tick); // nothing runs behind the pause
  await button(page, "Resume").click(); await state(page, "racing");
  await expect.poll(() => read(page).then((t) => t.tick)).toBeGreaterThan(a.tick);
});

test("the lake ends the trip; its length is saved once, and Ride again starts from Mustang", async ({ page }) => {
  await setOff(page);
  await near(page, 20); await expect.poll(() => read(page).then((t) => t.leg), { timeout: 10_000 }).toBe(2);
  await state(page, "racing");
  await page.evaluate(() => { const r = (window as never as Held).__trip.race, i = r.map.segments.findIndex((s, k) => k > 100 && s.lake! < 16); r.vehicles.length = 0; Object.assign(r.riders[0], { z: i * 5, x: -(r.map.segments[i].lake! + 1), speed: 5 }); });
  await state(page, "over");
  await expect(game(page).locator(".sr-card")).toContainText("Lost in Phewa Lake");
  await expect(game(page).locator(".sr-trip")).toContainText("km"); await expect(game(page).locator(".sr-trip")).toContainText("Places reached: 1"); await expect(game(page).locator(".sr-trip")).toContainText("New best!");
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem("sadak-raja:save")!));
  expect(save.trips).toHaveLength(1); expect(save.money).toBe(500);
  await page.waitForTimeout(400); // results ignore the first moment
  await button(page, "Ride again").click();
  await state(page, "racing");
  expect(await read(page)).toMatchObject({ leg: 1, id: "mustang", before: 0 });
});

test("quitting a trip still counts how far it went", async ({ page }) => {
  await setOff(page);
  await near(page, 1000);
  await page.keyboard.press("Escape"); await state(page, "paused");
  await button(page, /^Quit/).click(); await state(page, "menu");
  const { trips } = await page.evaluate(() => JSON.parse(localStorage.getItem("sadak-raja:save")!));
  expect(trips).toHaveLength(1); expect(trips[0].m).toBeGreaterThan(3900);
});

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("sadak-raja:save")!) as { money: number; trips?: { m: number; places: number }[] });

test("quitting because the next place will not load keeps the distance, and the place just reached", async ({ page }) => {
  await setOff(page);
  await page.route(/sets\/pokhara\.webp/, (r) => r.abort());
  await near(page, 20);
  await state(page, "stuck");
  await button(page, /^Quit/).click(); await state(page, "menu");
  const s = await saved(page);
  expect(s.trips).toHaveLength(1); expect(s.trips![0].m).toBeGreaterThan(4900); expect(s.trips![0].places).toBe(1); expect(s.money).toBe(500);
});

test("a download that hangs offers a way out, and Retry asks afresh", async ({ page }) => {
  let asked = 0;
  await setOff(page);
  await page.route(/sets\/pokhara\.webp/, (r) => { if (++asked > 1) return r.continue(); }); // the first is never answered
  await near(page, 20);
  await state(page, "stuck", 15_000);
  await button(page, "Retry").click();
  await state(page, "racing");
  expect(await read(page)).toMatchObject({ leg: 2, id: "pokhara" });
});

for (const [how, desktop] of [["leaving the page", false], ["closing the window", true]] as const) test(`${how} in the middle of a trip saves it once`, async ({ page }) => {
  await choose(page, {}, desktop); await button(page, /^Endless/).click(); await state(page, "racing");
  await expect.poll(() => read(page).then((t) => t.tick), { timeout: 12_000 }).toBeGreaterThan(185);
  await near(page, 1000); await page.keyboard.press("Escape"); await state(page, "paused");
  if (desktop) { await page.getByRole("button", { name: "Close Sadak Raja" }).click(); await expect(game(page)).toHaveCount(0); } else await page.goto("/404-elsewhere");
  const s = await saved(page);
  expect(s.trips).toHaveLength(1); expect(s.trips![0].m).toBeGreaterThan(3900);
});

test("a trip that never left the start is not a record", async ({ page }) => {
  await choose(page); await button(page, /^Endless/).click(); await state(page, "racing");
  await page.keyboard.press("Escape"); await button(page, /^Quit/).click(); await state(page, "menu");
  expect((await saved(page)).trips ?? []).toEqual([]);
});

test("a level played after a trip is an ordinary race again", async ({ page }) => {
  await setOff(page);
  await page.keyboard.press("Escape"); await button(page, /^Quit/).click();
  await button(page, /^Play/).click(); await button(page, /^Levels/).click(); await button(page, "Ride").click();
  await state(page, "racing");
  await expect(game(page).locator(".sr-place")).toContainText("/8");
  await expect(game(page).getByTestId("trip")).toHaveCount(0);
});

for (const [name, width, height] of [["upright", 390, 664], ["sideways", 844, 390]] as const) test(`by touch, ${name}: choose, ride and pass a gate`, async ({ browser }, info) => {
  const page = await (await browser.newContext({ ...devices["Pixel 7"], viewport: { width, height }, baseURL: info.project.use.baseURL })).newPage();
  await choose(page);
  const cards = await game(page).locator(".sr-pick").evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, r.width > 100]; }));
  expect(cards).toEqual([[true, true, true], [true, true, true], [true, true, true]]);
  await page.screenshot({ path: `test-results/choose-${name}.png` });
  // Everything written on a card starts at the same edge, and its picture reaches both sides.
  const lines = await game(page).locator(".sr-pick").evaluateAll((l) => l.map((e) => { const c = e.getBoundingClientRect(), pic = e.firstElementChild!.getBoundingClientRect(), left = [...e.querySelectorAll("b, .sr-what, small")].map((q) => Math.round(q.getBoundingClientRect().left + parseFloat(getComputedStyle(q).paddingLeft) - c.left)); return { edges: new Set(left).size, gap: Math.round(c.width - pic.width) }; }));
  for (const c of lines) { expect(c.edges).toBe(1); expect(c.gap).toBeLessThan(8); }
  await button(page, /^Endless/).tap(); await state(page, "racing");
  await expect.poll(() => read(page).then((t) => t.tick), { timeout: 12_000 }).toBeGreaterThan(185);
  // However far the trip, its length stays clear of the police lights.
  await page.evaluate(() => { (window as never as Held).__trip.before = 1_406_000; });
  await expect(game(page).getByTestId("trip")).toContainText("140");
  const [total, heat] = await Promise.all([".sr-place b", ".sr-heat"].map((q) => game(page).locator(q).boundingBox()));
  expect(total!.x + total!.width <= heat!.x || total!.y >= heat!.y + heat!.height || total!.y + total!.height <= heat!.y).toBe(true);
  await near(page, 20);
  await expect.poll(() => read(page).then((t) => t.leg), { timeout: 10_000 }).toBe(2);
  await state(page, "racing");
  const a = await read(page);
  await expect.poll(() => read(page).then((t) => t.z)).toBeGreaterThan(a.z + 20);
});

for (const [size, device] of [["wide", { viewport: { width: 1280, height: 800 } }], ["window", { viewport: { width: 860, height: 560 } }], ["upright", devices["iPhone SE"]], ["sideways", devices["iPhone SE landscape"]], ["tablet", devices["iPad Mini"]]] as [string, object][]) test(`the Endless card shows all six roads side by side: ${size}`, async ({ browser }) => {
  const { defaultBrowserType: _, ...d } = device as { defaultBrowserType?: string }, context = await browser.newContext({ baseURL: "http://localhost:5197", ...d }), page = await context.newPage();
  await page.goto("/sadak-raja/"); await page.locator(".sadak").getByRole("button", { name: /^\s*Play/ }).first().click();
  const strip = page.locator(".sr-strip"); await expect(strip).toBeVisible(); await expect.poll(() => strip.locator("img").evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth > 0))).toBe(true);
  const seen = await strip.evaluate((el) => {
    const s = el.getBoundingClientRect(), r = [...el.querySelectorAll("img")].map((i) => i.getBoundingClientRect()), beside = el.closest(".sr-picks")!.querySelector(".sr-pick:nth-child(2) > img")!.getBoundingClientRect();
    return { columns: new Set(r.map((q) => Math.round(q.left))).size, rows: new Set(r.map((q) => Math.round(q.top))).size, even: r.every((q) => Math.abs(q.width - s.width / 3) < 2 && Math.abs(q.height - s.height / 2) < 2), sameHeight: Math.abs(s.height - beside.height) < 2 };
  });
  await page.screenshot({ path: `test-results/choose-${size}.png` }); await context.close();
  expect(seen).toEqual({ columns: 3, rows: 2, even: true, sameHeight: true });
});
