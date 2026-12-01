import { expect, test } from "@playwright/test";

test("reject non-essential → banner closes, consent stored, no analytics script", async ({ page, context }) => {
  await page.goto("/en");
  const banner = page.getByTestId("cookie-banner");
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Reject all" }).click();
  await expect(banner).toBeHidden();
  const cookie = (await context.cookies()).find((c) => c.name === "tl_consent");
  expect(cookie).toBeTruthy();
  const parsed = JSON.parse(decodeURIComponent(cookie!.value));
  expect(parsed.c).toEqual({ preferences: false, analytics: false, marketing: false });
  await expect(page.locator("script#nk-analytics")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("cookie-banner")).toBeHidden();
});

test("customize dialog saves granular choices and reopens from footer", async ({ page, context }) => {
  await page.goto("/de");
  await page.getByTestId("cookie-banner").getByRole("button", { name: "Einstellungen" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("switch", { name: /Präferenzen/ }).click();
  await dialog.getByRole("button", { name: "Auswahl speichern" }).click();
  const parsed = JSON.parse(decodeURIComponent((await context.cookies()).find((c) => c.name === "tl_consent")!.value));
  expect(parsed.c).toEqual({ preferences: true, analytics: false, marketing: false });
  await page.getByRole("button", { name: "Cookie-Einstellungen" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("switch", { name: /Präferenzen/ })).toHaveAttribute("aria-checked", "true");
});

test("German banner: reject is on the first layer with equal weight; imprint & privacy linked", async ({ page }) => {
  await page.goto("/de");
  const banner = page.getByTestId("cookie-banner");
  const accept = banner.getByRole("button", { name: "Alle akzeptieren" });
  const reject = banner.getByRole("button", { name: "Alle ablehnen" });
  await expect(accept).toBeVisible();
  await expect(reject).toBeVisible();
  const [a, r] = [await accept.boundingBox(), await reject.boundingBox()];
  expect(Math.abs(a!.height - r!.height)).toBeLessThan(1);
  expect(await accept.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(
    await reject.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  await expect(banner.getByRole("link", { name: "Impressum" })).toHaveAttribute("href", "/de/imprint");
  await expect(banner.getByRole("link", { name: "Datenschutz" })).toHaveAttribute("href", "/de/privacy");
});
