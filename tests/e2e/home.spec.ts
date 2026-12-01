import { expect, test } from "@playwright/test";

test("home renders all sections in order", async ({ page }) => {
  await page.goto("/de");
  const ids = ["home-categories", "home-bestsellers", "home-brands", "home-new", "home-reviews", "home-faq", "home-newsletter"];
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
