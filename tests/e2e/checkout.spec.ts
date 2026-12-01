import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ context, baseURL }) => {
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

async function addToCart(page: Page, slug: string, qty = 1) {
  await page.goto(`/en/product/${slug}`);
  for (let i = 1; i < qty; i++) await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByRole("button", { name: "Add to cart" }).first().click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: /Your cart/ })).toBeVisible();
  await page.keyboard.press("Escape");
}

async function checkout(page: Page, opts: { email: string; postal?: string; payment?: "Bank transfer (prepayment)" | "Cash on delivery" }) {
  await page.goto("/en/checkout");
  await page.getByLabel("Email address").fill(opts.email);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Full name").fill("Kim Angler");
  await page.getByLabel("Street and number").fill("Seestraße 12");
  await page.getByLabel("Postal code").fill(opts.postal ?? "10115");
  await page.getByLabel("City").fill("Berlin");
  await page.getByLabel("Country").selectOption("DE");
  await page.getByRole("button", { name: "Continue" }).click();
}

test("guest checkout with bank transfer → success page with bank details; stock decreases", async ({ page, isMobile }) => {
  test.skip(isMobile, "stock-sensitive flow runs once (shared in-memory stock)");
  await addToCart(page, "ember-and-ash-candle-lantern", 3); // stock 3
  await checkout(page, { email: "kim@example.com" });
  await page.getByRole("radio", { name: /^Bank transfer/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("Seestraße 12")).toBeVisible();
  await page.getByRole("button", { name: "Order with obligation to pay" }).click();
  await expect(page.getByText("Please confirm the terms and the right of withdrawal.")).toBeVisible();
  await page.getByRole("checkbox").click();
  await page.getByRole("button", { name: "Order with obligation to pay" }).click();

  await expect(page).toHaveURL(/\/en\/order\/NK-\d{4}-\d{6}\/success\?t=[a-f0-9]{48}$/);
  await expect(page.getByRole("heading", { name: "Thank you!" })).toBeVisible();
  await expect(page.getByText("Please transfer the total")).toBeVisible();
  await expect(page.getByText("€89.70").first()).toBeVisible(); // 3 × €29.90 incl. DE VAT, free shipping not reached → +€5.90 shipping
  const number = page.url().match(/NK-\d{4}-\d{6}/)![0];
  await expect(page.getByText(number).first()).toBeVisible();

  // Without the token the order is not visible
  await page.goto(`/en/order/${number}/success`);
  await expect(page.getByText("We couldn't find this order")).toBeVisible();

  // Stock went down to 0
  await page.goto("/en/product/ember-and-ash-candle-lantern");
  await expect(page.getByText("Out of stock").first()).toBeVisible();
  // Cart was cleared
  await expect(page.getByTestId("cart-button")).toHaveAccessibleName("Cart, empty");
});

test("two shoppers race for the last item — only one order succeeds", async ({ browser, isMobile, baseURL }) => {
  test.skip(isMobile, "runs once");
  const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
  const [a, b] = await Promise.all([browser.newContext({ baseURL }), browser.newContext({ baseURL })]);
  for (const c of [a, b]) await c.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
  const [pa, pb] = await Promise.all([a.newPage(), b.newPage()]);
  await addToCart(pa, "ridgeway-solo-ul-1"); // stock 1
  await addToCart(pb, "ridgeway-solo-ul-1");
  for (const [p, email] of [[pa, "a@example.com"], [pb, "b@example.com"]] as const) {
    await checkout(p, { email });
    await p.getByRole("radio", { name: /^Cash on delivery/ }).check();
    await p.getByRole("button", { name: "Continue" }).click();
    await p.getByRole("checkbox").click();
  }
  await pa.getByRole("button", { name: "Order with obligation to pay" }).click();
  await expect(pa).toHaveURL(/\/success\?t=/);
  await pb.getByRole("button", { name: "Order with obligation to pay" }).click();
  const alert = pb.getByRole("alert").filter({ hasText: "Some items are no longer available" });
  await expect(alert).toBeVisible();
  await expect(alert).toContainText("Solo UL 1 Tent: only 0 left (you wanted 1)");
  await a.close();
  await b.close();
});

test("validation: German postal code format and required fields are enforced", async ({ page }) => {
  await addToCart(page, "northpine-summer-plus-10");
  await checkout(page, { email: "x@example.com", postal: "1234" });
  await expect(page.getByText("This postal code doesn't look right for the selected country.")).toBeVisible();
  await expect(page.getByLabel("Postal code")).toBeFocused();
  // Austria accepts 4 digits
  await page.getByLabel("Country").selectOption("AT");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Payment" })).toBeVisible();
});

test("checkout summary shows destination-country VAT computed on the server", async ({ page }) => {
  await addToCart(page, "northpine-summer-plus-10"); // €79.00 at DE 19%
  await checkout(page, { email: "vat@example.com" });
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByLabel("Country").selectOption("FR");
  await expect(page.getByText(/incl\. 20% VAT \(France\)/).first()).toBeAttached();
});

test("auth pages render; account redirects to login", async ({ page }) => {
  await page.goto("/de/account");
  await expect(page).toHaveURL(/\/de\/login\?next=%2Faccount|\/de\/login\?next=\/account/);
  await expect(page.getByRole("heading", { name: "Willkommen zurück" })).toBeVisible();
  await page.goto("/ru/register");
  await expect(page.getByRole("heading", { name: "Создать аккаунт" })).toBeVisible();
});

test("cron endpoint requires the secret", async ({ request }) => {
  expect((await request.get("/api/cron/expire-orders")).status()).toBe(401);
});
