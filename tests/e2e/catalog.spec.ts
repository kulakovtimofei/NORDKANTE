import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "2026-12-01", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

test("filters sync to the URL and narrow results", async ({ page, isMobile }) => {
  await page.goto("/en/catalog/rods");
  await expect(page.getByText("5 products")).toBeVisible();
  if (isMobile) await page.getByRole("button", { name: /Filter & sort/ }).click();
  const scope = isMobile ? page.getByRole("dialog") : page.getByRole("complementary", { name: "Filters" });
  await scope.locator("label").filter({ hasText: /^Fast\s*\d+$/ }).getByRole("checkbox").click();
  await expect(page).toHaveURL(/s\.action=fast/);
  await expect(page.getByText("2 products").first()).toBeVisible();
  await scope.getByText("On sale").click();
  await expect(page).toHaveURL(/sale=1/);
  await expect(page.getByText("1 product").first()).toBeVisible();
});

test("language switch keeps path and filters", async ({ page, isMobile }) => {
  test.skip(isMobile, "switcher lives in the drawer on mobile");
  await page.goto("/en/catalog?sale=1");
  await page.getByRole("navigation", { name: "Language" }).first().getByRole("link", { name: "Deutsch" }).click();
  await expect(page).toHaveURL(/\/de\/catalog\?sale=1$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Die Ausrüstungskammer");
});

test("quick view shows variants and live stock state", async ({ page }) => {
  await page.goto("/en/catalog?q=summit");
  await page.getByRole("button", { name: "Quick view: Summit 2 Tent" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Summit 2 Tent" })).toBeVisible();
  await expect(dialog.getByText("In stock")).toBeVisible();
  await dialog.getByRole("button", { name: "Sand" }).click();
  await expect(dialog.getByText("Only 3 left")).toBeVisible();
});

test("search palette finds products", async ({ page, isMobile }) => {
  await page.goto("/en/catalog");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("combobox", { name: "Search the store" }).fill("tidewalker");
  await expect(page.getByRole("option").first()).toContainText("Tidewalker");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/product\/silverfin-tidewalker/);
  expect(isMobile !== undefined).toBe(true);
});

test("unknown category is a 404", async ({ page }) => {
  const res = await page.goto("/en/catalog/does-not-exist");
  expect(res?.status()).toBe(404);
});
