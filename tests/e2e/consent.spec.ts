import { expect, test } from "@playwright/test";

test("reject non-essential → banner closes, consent stored, no analytics script", async ({ page, context }) => {
  await page.goto("/en");
  const banner = page.getByTestId("cookie-banner");
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: "Reject non-essential" }).click();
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
  await page.getByTestId("cookie-banner").getByRole("button", { name: "Anpassen" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("switch", { name: /Präferenzen/ }).click();
  await dialog.getByRole("button", { name: "Auswahl speichern" }).click();
  const parsed = JSON.parse(decodeURIComponent((await context.cookies()).find((c) => c.name === "tl_consent")!.value));
  expect(parsed.c).toEqual({ preferences: true, analytics: false, marketing: false });
  await page.getByRole("button", { name: "Cookie-Einstellungen" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("switch", { name: /Präferenzen/ })).toHaveAttribute("aria-checked", "true");
});
