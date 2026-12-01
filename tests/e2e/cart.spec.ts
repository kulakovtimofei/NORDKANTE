import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

test("add to cart → drawer + badge → cart page totals, quantity, promo, remove", async ({ page, context }) => {
  await page.goto("/en/product/silverfin-stillwater-spin-270");
  await page.getByRole("button", { name: "Add to cart" }).first().click();

  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("heading", { name: /Your cart/ })).toBeVisible();
  await expect(drawer.getByText("Stillwater Spin 2.70")).toBeVisible();
  await expect(page.getByTestId("cart-button")).toContainText("1"); // a11y name is hidden while the modal drawer is open

  const cookie = (await context.cookies()).find((c) => c.name === "tl_cart");
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");

  await drawer.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/en\/cart$/);
  await expect(page.getByRole("dialog")).toBeHidden(); // drawer closes on navigation
  const summary = page.getByRole("complementary", { name: "Order summary" });
  await expect(summary.getByText("€189.00").first()).toBeVisible();
  await expect(summary.getByText("Free")).toBeVisible();

  await page.getByRole("button", { name: "Increase quantity" }).click();
  await expect(page.getByRole("group", { name: /Quantity of Stillwater/ }).locator("output")).toHaveText("2");
  await expect(summary.getByText("€378.00").first()).toBeVisible();

  await summary.getByLabel("Promo code").fill("nope");
  await summary.getByRole("button", { name: "Apply" }).click();
  await expect(summary.getByRole("alert")).toHaveText("This code doesn't exist.");
  await summary.getByLabel("Promo code").fill("trail10");
  await summary.getByRole("button", { name: "Apply" }).click();
  await expect(summary.getByText("Code TRAIL10 applied")).toBeVisible();
  await expect(summary.getByText("−€37.80")).toBeVisible();
  await expect(summary.getByText("€340.20")).toBeVisible();

  await page.getByRole("button", { name: "Remove Stillwater Spin 2.70" }).last().click();
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
});

test("cannot add more than stock; shows a clear message", async ({ page }) => {
  await page.goto("/en/product/silverfin-pike-hunter-240"); // stock 2
  const inc = page.getByRole("button", { name: "Increase quantity" });
  await inc.click();
  await expect(inc).toBeDisabled();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("dialog").getByText("Pike Hunter 2.40 Heavy")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByText("Only 2 left in stock.")).toBeVisible();
  await expect(page.getByTestId("cart-button")).toHaveAccessibleName("Cart, 2 items");
});

test("free-shipping progress shows the remaining amount", async ({ page }) => {
  await page.goto("/de/product/silverfin-glint-spinner-3");
  await page.getByRole("button", { name: "In den Warenkorb" }).first().click();
  await expect(page.getByRole("dialog").getByText(/Noch 93,10\s€ bis zum kostenlosen Versand/)).toBeVisible();
});
