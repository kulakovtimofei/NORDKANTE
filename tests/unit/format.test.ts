import { describe, expect, it } from "vitest";
import { formatMoney, fromDisplayAmount, toDisplayAmount } from "@/lib/format/money";
import { hasConsentIn, makeConsent, parseConsent, serializeConsent, CONSENT_VERSION } from "@/lib/consent";

const nbsp = (s: string) => s.replace(/ | /g, " ");

describe("formatMoney", () => {
  it("formats per locale", () => {
    const o = { currency: "EUR" as const, usdRate: 1.08 };
    expect(nbsp(formatMoney(12900, { ...o, locale: "en" }))).toBe("€129.00");
    expect(nbsp(formatMoney(12900, { ...o, locale: "de" }))).toBe("129,00 €");
    expect(nbsp(formatMoney(12900, { ...o, locale: "ru" }))).toBe("129,00 €");
  });
  it("converts USD for display only", () => {
    expect(toDisplayAmount(10000, "USD", 1.08)).toBe(108);
    expect(fromDisplayAmount(108, "USD", 1.08)).toBe(10000);
    expect(nbsp(formatMoney(10000, { locale: "en", currency: "USD", usdRate: 1.08 }))).toBe("US$108.00");
  });
});

describe("consent", () => {
  it("round-trips and defaults to denied", () => {
    const c = makeConsent({ preferences: true, analytics: false, marketing: false });
    const parsed = parseConsent(serializeConsent(c));
    expect(parsed?.c).toEqual(c.c);
    expect(hasConsentIn(parsed, "preferences")).toBe(true);
    expect(hasConsentIn(parsed, "analytics")).toBe(false);
    expect(hasConsentIn(null, "analytics")).toBe(false);
    expect(hasConsentIn(null, "necessary")).toBe(true);
  });
  it("re-asks when the version changes or the cookie is garbage", () => {
    expect(parseConsent(encodeURIComponent(JSON.stringify({ v: CONSENT_VERSION + 1, c: {} })))).toBeNull();
    expect(parseConsent("%%%")).toBeNull();
  });
});
