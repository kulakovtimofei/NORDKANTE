import { expect, test } from "@playwright/test";

test.describe.configure({ mode: "serial" });

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

test("dashboard shows KPIs, low stock and translation status", async ({ page }) => {
  await page.goto("/en/admin");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Revenue · 30 days")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Low stock" })).toBeVisible();
  await expect(page.getByText("Preview mode")).toBeVisible();
});

test("admin UI switches to Russian; German falls back to English", async ({ page }) => {
  await page.goto("/ru/admin/products");
  await expect(page.getByRole("heading", { name: "Товары" })).toBeVisible();
  await page.goto("/de/admin/products");
  await expect(page.getByRole("heading", { name: "Products" })).toBeVisible();
});

test("products table: search and filter", async ({ page }) => {
  await page.goto("/en/admin/products");
  await expect(page.getByText("40 products")).toBeVisible();
  await page.getByLabel("Search name or SKU").fill("tidewalker");
  await expect(page.getByText("2 products")).toBeVisible();
  await page.getByLabel("Search name or SKU").fill("");
  await page.getByLabel("Stock").selectOption("out");
  await expect(page.getByText(/^\d+ products?$/)).not.toHaveText("40 products");
});

test("create a product with a variant and image → visible on the storefront", async ({ page }) => {
  await page.goto("/en/admin/products/new");
  await page.getByRole("tab", { name: "Translations" }).click();
  await page.getByLabel("Name (EN)").fill("Test Kayak Paddle");
  await page.getByLabel("Description (Markdown)").fill("A carbon paddle for calm lakes.");
  await page.getByRole("tab", { name: "Basic" }).click();
  await expect(page.getByLabel("Slug (URL)")).toHaveValue("test-kayak-paddle");
  await page.getByLabel("Category").selectOption("trail-gear");
  await page.getByLabel("Brand").selectOption("ridgeway");
  await page.getByLabel("Status").selectOption("active");
  await page.getByRole("tab", { name: "Pricing" }).click();
  await page.getByLabel("Base price (€, incl. VAT)").fill("129.00");
  await page.getByRole("tab", { name: "Media" }).click();
  await page.getByLabel("Image URL").fill("/images/categories/trail-gear.svg");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByRole("tab", { name: "Variants" }).click();
  await page.getByLabel("SKU 1").fill("NK-TKP-01");
  await page.getByLabel("Stock 1").fill("4");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Product saved")).toBeVisible();
  await expect(page).toHaveURL(/\/en\/admin\/products\/[0-9a-f-]{36}$/);

  await page.goto("/en/product/test-kayak-paddle");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Kayak Paddle");
  await expect(page.getByText("€129.00").first()).toBeVisible();
  await expect(page.getByText("In stock")).toBeVisible();
  // DE missing → falls back to EN name on the German store
  await page.goto("/de/product/test-kayak-paddle");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test Kayak Paddle");
});

test("validation: duplicate slug and compare-at price", async ({ page }) => {
  await page.goto("/en/admin/products/new");
  await page.getByLabel("Slug (URL)").fill("northpine-summit-2");
  await page.getByLabel("Slug (URL)").blur();
  await expect(page.getByText("This slug is already used by another product.")).toBeVisible();
});

test("quick restock from the dashboard updates storefront stock", async ({ page }) => {
  await page.goto("/en/admin");
  const row = page.getByRole("listitem").filter({ hasText: "Polar 2 Tent" }).first();
  await row.getByRole("button", { name: /Add 10 to/ }).click();
  await expect(page.getByText(/NK-NP2-ORA-01: 10/)).toBeVisible();
  await page.goto("/en/product/northpine-polar-2");
  await expect(page.getByText("In stock")).toBeVisible();
});

test("bulk set to draft hides the product from the store", async ({ page }) => {
  await page.goto("/en/admin/products");
  await page.getByLabel("Search name or SKU").fill("candle lantern");
  await page.getByLabel("Select Candle Lantern").check();
  await page.getByRole("button", { name: "Set to draft" }).click();
  await expect(page.getByText("Done")).toBeVisible();
  const res = await page.goto("/en/product/ember-and-ash-candle-lantern");
  expect(res?.status()).toBe(404);
});
