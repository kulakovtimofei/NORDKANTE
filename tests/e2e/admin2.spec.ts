import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

async function buy(page: Page, slug: string) {
  await page.goto(`/en/product/${slug}`);
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: /Your cart/ })).toBeVisible();
  await page.goto("/en/checkout");
  await page.getByLabel("Email address").fill("ops@example.com");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Full name").fill("Ops Tester");
  await page.getByLabel("Street and number").fill("Hafenweg 3");
  await page.getByLabel("Postal code").fill("20457");
  await page.getByLabel("City").fill("Hamburg");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: /^Bank transfer/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Order with obligation to pay" }).click();
  await expect(page).toHaveURL(/\/success\?t=/);
  return page.url().match(/NK-\d{4}-\d{6}/)![0];
}

test("inventory: adjust with reason → logged in history; CSV import validates and applies", async ({ page }) => {
  await page.goto("/en/admin/inventory");
  await page.getByPlaceholder("Search", { exact: true }).fill("NK-RTT3-300M-01"); // Trail Telescopic (22)
  await page.getByRole("button", { name: "Adjust" }).click();
  await page.getByRole("radio", { name: "Set to" }).check();
  await page.getByLabel("Quantity").fill("30");
  await page.getByLabel("Note (required)").fill("stock count");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("row").filter({ hasText: "NK-RTT3-300M-01" })).toContainText("30");
  await page.getByRole("button", { name: "History NK-RTT3-300M-01" }).click();
  await expect(page.getByRole("dialog")).toContainText("+8");
  await expect(page.getByRole("dialog")).toContainText("stock count");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Import CSV" }).click();
  await page.getByRole("dialog").locator("textarea").fill("sku,delta\nNK-RTT3-300M-01,5\nNOPE-1,3");
  await page.getByRole("button", { name: "Validate" }).click();
  await expect(page.getByRole("dialog")).toContainText("Unknown SKU");
  await expect(page.getByRole("button", { name: /Apply \d+ changes/ })).toHaveCount(0);
  await page.getByRole("dialog").locator("textarea").fill("sku,delta\nNK-RTT3-300M-01,5");
  await page.getByRole("button", { name: "Validate" }).click();
  await page.getByRole("button", { name: "Apply 1 changes" }).click();
  await expect(page.getByText("1 stock changes applied")).toBeVisible();
});

test("orders: status flow, invalid cancel after shipping, cancel returns stock", async ({ page }) => {
  const n1 = await buy(page, "ridgeway-daypack-22");
  await page.goto("/en/admin/orders");
  await page.getByPlaceholder("Order number or email").fill(n1);
  await page.getByRole("link", { name: n1 }).click();
  await expect(page.getByRole("heading", { name: n1 })).toBeVisible();
  await page.getByRole("button", { name: "Mark payment received" }).click();
  await expect(page.getByText("Saved").first()).toBeVisible();
  await page.getByRole("combobox", { name: "Change status" }).selectOption("shipped");
  await page.getByRole("button", { name: "Save" }).first().click();
  await expect(page.locator("main")).toContainText("Processing → Shipped");
  await expect(page.getByRole("button", { name: "Cancel order" })).toHaveCount(0);

  // Cancelling another order puts the stock back
  const n2 = await buy(page, "northpine-basecamp-4"); // stock 4 → 3 (low-stock threshold 3)
  await page.goto("/en/product/northpine-basecamp-4");
  await expect(page.getByText("Only 3 left")).toBeVisible();
  await page.goto(`/en/admin/orders/${n2}`);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel order" }).click();
  await expect(page.locator("main")).toContainText("Processing → Cancelled");
  await page.goto("/en/product/northpine-basecamp-4");
  await expect(page.getByText("In stock")).toBeVisible();
  // Packing slip prints without prices
  await page.goto(`/en/admin/orders/${n1}/packing-slip`);
  await expect(page.getByText("Hafenweg 3")).toBeVisible();
});

test("categories: create sub-category → appears in the store mega menu data", async ({ page }) => {
  await page.goto("/en/admin/categories");
  await page.getByRole("button", { name: "New" }).click();
  await page.getByLabel("Slug").fill("kayaks");
  await page.getByLabel("Parent").selectOption("camping");
  await page.getByLabel("Name (EN)").fill("Kayaks");
  await page.getByLabel("Name (DE)").fill("Kajaks");
  await page.getByLabel("Name (RU)").fill("Каяки");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Kajaks · Каяки")).toBeVisible();
  await page.goto("/de/catalog/camping");
  await expect(page.getByRole("complementary", { name: "Filter" }).getByText("Kajaks")).toBeVisible();
});

test("promo codes: create and redeem in the cart", async ({ page }) => {
  await page.goto("/en/admin/promo-codes");
  await page.getByRole("button", { name: "New" }).click();
  await page.getByLabel("Code", { exact: true }).fill("lake25");
  await page.getByLabel("Value").fill("25");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("cell", { name: "LAKE25", exact: true })).toBeVisible();
  await page.goto("/en/product/silverfin-stillwater-spin-270");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: /Your cart/ })).toBeVisible();
  await page.goto("/en/cart");
  await page.getByLabel("Promo code").fill("LAKE25");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("Code LAKE25 applied").first()).toBeVisible();
});

test("reviews: approving the pending review shows it on the product", async ({ page }) => {
  await page.goto("/en/product/northpine-summit-2");
  await expect(page.getByText("visit my site")).toHaveCount(0);
  await page.goto("/en/admin/reviews");
  await page.getByRole("button", { name: "Approve" }).first().click();
  await expect(page.getByText("Saved").first()).toBeVisible();
  await page.goto("/en/product/northpine-summit-2");
  await expect(page.getByText("visit my site for cheap stuff")).toBeVisible();
});

test("settings: free-shipping threshold change is reflected on the store", async ({ page }) => {
  await page.goto("/en/admin/settings");
  await page.getByLabel("Free shipping from (€)").fill("150");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved").first()).toBeVisible();
  await page.goto("/en");
  await expect(page.getByText("Free shipping over €150")).toBeVisible();
});
