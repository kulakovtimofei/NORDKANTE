import { expect, test } from "@playwright/test";

test("root redirects to default locale", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

for (const [locale, heading] of [
  ["en", "Gear for the quiet hours"],
  ["de", "Ausrüstung für die stillen Stunden"],
  ["ru", "Снаряжение для тихих часов"],
] as const) {
  test(`home renders in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
  });
}

test("admin is 404 for anonymous users, with the localized not-found page", async ({ page }) => {
  const res = await page.goto("/de/admin");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Im Wald verirrt");
});

test("unknown paths render the localized 404", async ({ page }) => {
  const res = await page.goto("/ru/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Заблудились в лесу");
});

for (const path of ["privacy", "terms", "cookies", "shipping-returns", "imprint", "withdrawal"]) {
  test(`legal page /${path} renders`, async ({ page }) => {
    const res = await page.goto(`/de/${path}`);
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("note")).toBeVisible();
  });
}
