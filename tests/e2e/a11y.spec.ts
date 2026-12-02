import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const consent = encodeURIComponent(JSON.stringify({ v: 1, d: "x", c: { preferences: false, analytics: false, marketing: false } }));
test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: "tl_consent", value: consent, url: baseURL! }]);
});

const pages = ["/en", "/de/catalog", "/ru/catalog/fishing", "/en/product/silverfin-stillwater-spin-270", "/de/cart", "/en/checkout", "/ru/login", "/en/imprint"];

for (const path of pages) {
  test(`no serious a11y violations on ${path}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).exclude("canvas").analyze();
    const bad = r.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}

test("sitemap and robots are served", async ({ request }) => {
  const sm = await request.get("/sitemap.xml");
  expect(sm.ok()).toBeTruthy();
  const xml = await sm.text();
  expect(xml).toContain("/en/product/silverfin-stillwater-spin-270");
  expect(xml).toContain('hreflang="de"');
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /*/admin");
});
