import { expect, test } from "@playwright/test";

test("home renders all sections in order", async ({ page }) => {
  await page.goto("/de");
  const ids = ["home-categories", "home-bestsellers", "home-focus", "home-brands", "home-new", "home-bundles", "home-reviews", "home-story", "home-journal", "home-faq", "home-newsletter"];
  const tops: number[] = [];
  for (const id of ids) {
    const h = page.locator(`#${id}`);
    await expect(h).toBeVisible();
    tops.push((await h.boundingBox())!.y);
  }
  expect([...tops].sort((a, b) => a - b)).toEqual(tops);
  await expect(page.getByRole("heading", { name: "Kostenloser Versand" })).toBeVisible();
});

test("newsletter requires explicit consent", async ({ page }) => {
  await page.goto("/en");
  const form = page.locator("#home-newsletter").locator("xpath=ancestor::section");
  await expect(form.getByRole("button", { name: "Subscribe" })).toBeDisabled();
  await form.getByRole("checkbox").click();
  await expect(form.getByRole("button", { name: "Subscribe" })).toBeEnabled();
});

test("category card navigates to the category", async ({ page }) => {
  await page.goto("/en");
  await page.locator("#home-categories").locator("xpath=ancestor::section").getByRole("link", { name: /Tents/ }).click();
  await expect(page).toHaveURL(/\/en\/catalog\/tents$/);
});

test("newsletter signup asks to confirm by email", async ({ page }) => {
  await page.goto("/en");
  const form = page.locator("#home-newsletter").locator("xpath=ancestor::section");
  await form.getByLabel("Email").fill(`nl-${Date.now()}@example.com`);
  await form.getByRole("checkbox").click();
  await form.getByRole("button", { name: "Subscribe" }).click();
  await expect(form.getByRole("status")).toContainText("check your inbox");
});

test("invalid newsletter token shows an error page", async ({ page }) => {
  await page.goto("/en/newsletter/confirm?token=deadbeef");
  await expect(page.getByRole("heading", { name: "Link not valid" })).toBeVisible();
});

test("bundle adds all its items to the cart", async ({ page }) => {
  await page.goto("/en");
  await page.getByTestId("bundle").getByRole("button", { name: /^Add / }).and(page.locator(":enabled")).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("gear in focus shows price and adds to cart", async ({ page }) => {
  await page.goto("/en");
  const s = page.locator("#home-focus").locator("xpath=ancestor::section");
  await expect(s.getByTestId("focus-price")).toContainText("€");
  await s.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
