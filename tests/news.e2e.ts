import { devices, expect, test, type Page } from "@playwright/test";

const game = (page: Page) => page.locator(".sadak");
const state = (page: Page, s: string) => expect(game(page)).toHaveAttribute("data-state", s, { timeout: 15_000 });
const old = (page: Page, language = "en") => page.addInitScript((l) => { if (!localStorage.getItem("sadak-raja:save")) localStorage.setItem("sadak-raja:save", JSON.stringify({ version: 1, money: 700, best: {}, language: l, map: "pokhara" })); }, language);

test("someone who played before is told once what has changed", async ({ page }) => {
  await old(page);
  await page.goto("/sadak-raja/");
  await state(page, "news");
  await expect(game(page).getByRole("heading", { name: "What's new" })).toBeVisible();
  await expect(game(page).getByRole("listitem")).toHaveCount(6);
  await expect(game(page).getByRole("listitem").first()).toContainText("Ride with friends");
  await page.keyboard.press("Enter");
  await state(page, "menu");
  await expect(game(page).locator(".sr-purse")).toContainText("700");
  await page.reload();
  await state(page, "menu");
});
test("Escape closes the news", async ({ page }) => {
  await old(page); await page.goto("/sadak-raja/"); await state(page, "news");
  await page.keyboard.press("Escape"); await state(page, "menu");
});
test("a newcomer goes straight to the menu", async ({ page }) => { await page.goto("/sadak-raja/"); await state(page, "menu"); });

for (const [name, width, height] of [["upright", 390, 664], ["sideways", 740, 330], ["small", 320, 480]] as const) for (const l of ["en", "ne"]) test(`the news can be read and closed on a phone, ${name}, ${l}`, async ({ browser }, info) => {
  const page = await (await browser.newContext({ ...devices["Pixel 7"], viewport: { width, height }, baseURL: info.project.use.baseURL })).newPage();
  await old(page, l); await page.goto("/sadak-raja/"); await state(page, "news");
  await page.waitForTimeout(500);
  await page.screenshot({ path: `test-results/news-${name}-${l}.png` });
  expect(await game(page).evaluate((el) => { const c = el.querySelector(".sr-card")!.getBoundingClientRect(), g = el.getBoundingClientRect(); return c.left >= g.left && c.right <= g.right; })).toBe(true);
  const ok = game(page).locator(".sr-card .sr-btn");
  await expect(ok).toBeInViewport({ ratio: 1 });
  await ok.tap();
  await state(page, "menu");
});
