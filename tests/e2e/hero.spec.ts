import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

test("hero slider: buttons, dots and keyboard change slides; counter updates", async ({ page }) => {
  await page.goto("/en");
  const hero = page.getByRole("region", { name: "Featured stories" });
  await expect(hero.getByText("01")).toBeVisible();
  await hero.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Camp\s+where\s+the\s+map\s+ends/);
  await hero.getByRole("button", { name: /Go to slide 4/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Winter\s+sale/);
  await hero.getByRole("button", { name: "Next slide" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Into\s+the\s+still\s+water/);
});

test("hero autoplay advances and can be paused", async ({ page }) => {
  test.slow();
  await page.goto("/de", { waitUntil: "networkidle" });
  await page.mouse.move(5, 600);
  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toHaveText(/Campen,\s+wo\s+die\s+Karte\s+endet/, { timeout: 10_000 });
  await page.getByRole("button", { name: "Slideshow pausieren" }).click();
  await page.mouse.move(5, 600);
  const before = await h1.textContent();
  await page.waitForTimeout(8_000);
  await expect(h1).toHaveText(before!);
});
