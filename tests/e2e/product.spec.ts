import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: true, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

test("variant selection updates SKU and live stock state; quantity is capped by stock", async ({ page }) => {
  await page.goto("/en/product/northpine-summit-2");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Summit 2 Tent");
  await expect(page.getByText("In stock")).toBeVisible();
  await page.getByRole("button", { name: "Sand" }).click();
  await expect(page.getByText("Only 3 left")).toBeVisible();
  await expect(page.getByText(/SKU: NK-NS2-SAN-02/)).toBeVisible();
  const inc = page.getByRole("button", { name: "Increase quantity" });
  for (let i = 0; i < 5; i++) if (await inc.isEnabled()) await inc.click();
  await expect(page.getByRole("group", { name: "Quantity" }).locator("output")).toHaveText("3");
  await expect(inc).toBeDisabled();
});

test("out-of-stock product shows the notify-me form", async ({ page }) => {
  await page.goto("/de/product/northpine-polar-2");
  await expect(page.getByText("Ausverkauft").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Benachrichtigen" })).toBeVisible();
});

test("media tabs: 3D viewer loads with controls", async ({ page, isMobile }) => {
  test.skip(isMobile, "WebGL in headless mobile emulation is slow; covered on desktop");
  await page.goto("/en/product/ember-and-ash-lumen-lantern");
  await page.getByRole("tab", { name: "3D view" }).click();
  await expect(page.locator("canvas")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Reset view" })).toBeVisible();
  await expect(page.getByText("Drag to rotate · scroll to zoom")).toBeVisible();
});

test("reviews: breakdown filter and JSON-LD with rating", async ({ page }) => {
  await page.goto("/en/product/northpine-summit-2");
  await page.getByRole("button", { name: "Show 4-star reviews" }).click();
  const list = page.locator("#reviews li").filter({ hasText: "Verified purchase" });
  await expect(list).toHaveCount(1);
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent())!);
  expect(ld["@type"]).toBe("Product");
  expect(ld.offers.availability).toBe("https://schema.org/InStock");
  expect(ld.aggregateRating.reviewCount).toBe(3);
});

test("recently viewed appears with preferences consent", async ({ page, context }) => {
  await page.goto("/en/product/northpine-summit-2");
  await expect.poll(async () => (await context.cookies()).some((c) => c.name === "tl_recent")).toBe(true);
  await page.goto("/en/product/ridgeway-ascent-45");
  await expect(page.getByRole("heading", { name: "Recently viewed" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Summit 2 Tent" }).last()).toBeVisible();
});
