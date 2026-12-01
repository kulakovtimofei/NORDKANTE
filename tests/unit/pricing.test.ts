import { describe, expect, it } from "vitest";
import { computeTotals, priceForCountry, promoError, type Promo } from "@/lib/pricing";

const shipping = { freeShippingThreshold: 10000, flatShippingRate: 590, expressShippingRate: 1290 };
const base = { shipping, homeVatRate: 19 };
const TRAIL10: Promo = { code: "TRAIL10", type: "percent", value: 10, minOrderAmount: 0 };
const CAMP20: Promo = { code: "CAMP20", type: "fixed", value: 2000, minOrderAmount: 15000 };
const SHIPFREE: Promo = { code: "SHIPFREE", type: "free_shipping", value: 0, minOrderAmount: 0 };

// Expected values are the same as the SQL integration tests in tests/db/commerce.test.ts (parity).
describe("computeTotals — parity with place_order()", () => {
  it("2 × €189 in DE: free shipping, 19% VAT included", () => {
    const t = computeTotals({ ...base, lines: [{ unitPrice: 18900, quantity: 2 }] });
    expect(t).toMatchObject({ subtotal: 37800, shipping: 0, total: 37800, vatIncluded: 37800 - Math.round((37800 * 100) / 119) });
  });

  it("re-grosses for France (20%)", () => {
    const t = computeTotals({ ...base, destVatRate: 20, lines: [{ unitPrice: 18900, quantity: 1 }] });
    expect(t.subtotal).toBe(Math.round((18900 * 120) / 119));
    expect(t.vatRate).toBe(20);
  });

  it("flat shipping under the threshold, express always charged", () => {
    expect(computeTotals({ ...base, lines: [{ unitPrice: 690, quantity: 1 }] })).toMatchObject({ shipping: 590, total: 1280, freeShippingRemaining: 9310 });
    expect(computeTotals({ ...base, shippingMethod: "express", lines: [{ unitPrice: 690, quantity: 1 }] })).toMatchObject({ shipping: 1290, total: 1980 });
  });

  it("TRAIL10 takes 10%", () => {
    expect(computeTotals({ ...base, promo: TRAIL10, lines: [{ unitPrice: 18900, quantity: 1 }] })).toMatchObject({ discount: 1890, total: 17010, promoError: null });
  });

  it("CAMP20 needs €150; SHIPFREE removes shipping", () => {
    expect(computeTotals({ ...base, promo: CAMP20, lines: [{ unitPrice: 690, quantity: 1 }] })).toMatchObject({ discount: 0, promoError: "MIN_NOT_REACHED" });
    expect(computeTotals({ ...base, promo: CAMP20, lines: [{ unitPrice: 20000, quantity: 1 }] })).toMatchObject({ discount: 2000, total: 18000 });
    expect(computeTotals({ ...base, promo: SHIPFREE, lines: [{ unitPrice: 690, quantity: 1 }] })).toMatchObject({ shipping: 0, freeShipping: true, total: 690 });
  });

  it("free shipping threshold applies after discount", () => {
    const t = computeTotals({ ...base, promo: TRAIL10, lines: [{ unitPrice: 10500, quantity: 1 }] });
    expect(t.subtotal - t.discount).toBe(9450);
    expect(t.shipping).toBe(590);
  });

  it("empty cart costs nothing", () => {
    expect(computeTotals({ ...base, lines: [] })).toMatchObject({ subtotal: 0, shipping: 0, total: 0, vatIncluded: 0 });
  });

  it("fixed discount never exceeds subtotal", () => {
    const t = computeTotals({ ...base, promo: { ...CAMP20, minOrderAmount: 0 }, lines: [{ unitPrice: 1500, quantity: 1 }] });
    expect(t.discount).toBe(1500);
  });
});

describe("promoError", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("reports each failure mode", () => {
    expect(promoError(null, 100, now)).toBe("INVALID");
    expect(promoError({ ...TRAIL10, isActive: false }, 100, now)).toBe("INVALID");
    expect(promoError({ ...TRAIL10, startsAt: "2027-01-01" }, 100, now)).toBe("NOT_STARTED");
    expect(promoError({ ...TRAIL10, endsAt: "2026-11-01" }, 100, now)).toBe("EXPIRED");
    expect(promoError({ ...TRAIL10, usageLimit: 1, usedCount: 1 }, 100, now)).toBe("USAGE_LIMIT");
    expect(promoError(CAMP20, 100, now)).toBe("MIN_NOT_REACHED");
    expect(promoError(TRAIL10, 100, now)).toBeNull();
  });
  it("priceForCountry rounds like SQL", () => {
    expect(priceForCountry(18900, 19, 20)).toBe(19059);
    expect(priceForCountry(18900, 19)).toBe(18900);
  });
});
