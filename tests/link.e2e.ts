import { expect, test, devices } from "@playwright/test";

const { defaultBrowserType: _, ...pixel } = devices["Pixel 7"];

for (const [name, use] of [["a computer", { viewport: { width: 1280, height: 800 } }], ["a phone", pixel]] as const) {
  test.describe(name, () => {
    test.use(use);
    test(`the shared link opens straight into the game on ${name}, filling the page`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto("/sadak-raja/");
      const game = page.locator(".sadak");
      await expect(game).toHaveAttribute("data-state", "menu", { timeout: 15_000 });
      await expect(page.locator(".desktop, .win")).toHaveCount(0);
      const box = (await game.boundingBox())!, view = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
      expect([box.x, box.y, box.width, box.height].map(Math.round)).toEqual([0, 0, view.w, view.h]);
      // The way to the rest of the site is there, clear of the game's own buttons, and gone once riding.
      const home = page.locator("a.home"), h = (await home.boundingBox())!;
      await expect(home).toHaveAttribute("href", "/");
      for (const b of await game.locator("button").all()) {
        const r = await b.boundingBox();
        if (r) expect(r.x + r.width <= h.x || h.x + h.width <= r.x || r.y + r.height <= h.y || h.y + h.height <= r.y, await b.innerText()).toBe(true);
      }
      await page.keyboard.press("Enter");
      await expect(game).toHaveAttribute("data-state", "choose");
      await expect(home).toBeHidden();
      await page.keyboard.press("Enter");
      await expect(game).toHaveAttribute("data-state", "racing", { timeout: 10_000 });
      expect(errors).toEqual([]);
    });
  });
}

test("the link shows a title and picture of the game when it is shared", async ({ request }) => {
  const html = await (await request.get("/sadak-raja/")).text();
  const of = (p: string) => html.match(new RegExp(`<meta (?:property|name)="${p}" content="([^"]+)"`))?.[1];
  expect(of("og:title")).toContain("Sadak Raja");
  expect(of("og:description")).toBeTruthy();
  expect(of("og:url")).toBe("https://sujenshrestha.com.np/sadak-raja/");
  expect(of("twitter:card")).toBe("summary_large_image");
  const picture = new URL(of("og:image")!);
  expect(picture.origin).toBe("https://sujenshrestha.com.np");
  const got = await request.get(picture.pathname);
  expect(got.headers()["content-type"]).toBe("image/jpeg");
  expect((await got.body()).length).toBeLessThan(300_000); // some chat apps skip bigger ones
});

test("the old test link leads to the game", async ({ page }) => {
  await page.goto("/sadak-raja-test/index.html");
  await expect(page).toHaveURL(/\/sadak-raja\/$/);
});
