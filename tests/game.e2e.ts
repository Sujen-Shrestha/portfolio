import { expect, test, type Page } from "@playwright/test";

const game = (page: Page) => page.locator(".sadak");
const win = (page: Page) => page.getByRole("dialog", { name: "Sadak Raja" });
const speed = async (page: Page) => Number(await game(page).getByTestId("speed").textContent());

async function open(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Sadak Raja" }).first().click();
  await expect(game(page)).toHaveAttribute("data-state", "menu", { timeout: 15_000 });
}
async function race(page: Page) {
  await open(page);
  await game(page).getByRole("button", { name: /^Play/ }).click();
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
  const canvas = (await game(page).locator("canvas").boundingBox())!;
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
