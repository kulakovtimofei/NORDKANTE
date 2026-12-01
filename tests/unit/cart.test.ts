import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined, set: () => {} }), headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { getCartStore } from "@/lib/cart/store";
import { buildCartView } from "@/lib/cart/service";
import { seedSnapshot } from "@/lib/data/seed-source";

const snap = seedSnapshot("en");
const variantOf = (slug: string, i = 0) => snap.products.find((p) => p.slug === slug)!.variants[i];

describe("cart service (in-memory store, seed catalog)", () => {
  const store = getCartStore()!;
  let token: string;
  beforeEach(async () => {
    token = await store.createCart();
  });

  it("uses the memory store when Supabase is not configured", () => {
    expect(store.kind).toBe("memory");
  });

  it("computes totals from server prices, not from what the client saw", async () => {
    const v = variantOf("silverfin-stillwater-spin-270"); // €189, stock 14
    await store.setLine(token, v.id, 2, 1); // client "saw" 1 cent
    const cart = await buildCartView("en", { store, token });
    expect(cart.items[0].unitPrice).toBe(18900);
    expect(cart.totals.subtotal).toBe(37800);
    expect(cart.totals.shipping).toBe(0);
    expect(cart.warnings).toEqual([{ type: "priceChanged", name: "Stillwater Spin 2.70", from: 1, to: 18900 }]);
    // the seen price is corrected, so the warning shows only once
    expect((await buildCartView("en", { store, token })).warnings).toEqual([]);
  });

  it("reduces quantity to available stock with a warning", async () => {
    const v = variantOf("silverfin-pike-hunter-240"); // stock 2
    await store.setLine(token, v.id, 5, v.price);
    const cart = await buildCartView("en", { store, token });
    expect(cart.items[0].quantity).toBe(2);
    expect(cart.items[0].maxQuantity).toBe(2);
    expect(cart.warnings[0]).toMatchObject({ type: "reduced", available: 2 });
  });

  it("removes out-of-stock lines", async () => {
    const v = variantOf("northpine-polar-2"); // stock 0
    await store.setLine(token, v.id, 1, v.price);
    const cart = await buildCartView("en", { store, token });
    expect(cart.items).toHaveLength(0);
    expect(cart.warnings[0]).toMatchObject({ type: "removed" });
  });

  it("applies promo codes case-insensitively and charges shipping below threshold", async () => {
    const v = variantOf("silverfin-glint-spinner-3"); // €6.90
    await store.setLine(token, v.id, 1, v.price);
    expect((await buildCartView("en", { store, token })).totals).toMatchObject({ subtotal: 690, shipping: 590, total: 1280 });
    await store.setPromo(token, (await store.findPromo("shipfree"))!.code);
    const cart = await buildCartView("en", { store, token });
    expect(cart.promoCode).toBe("SHIPFREE");
    expect(cart.totals).toMatchObject({ shipping: 0, total: 690 });
  });

  it("counts items and offers upsells not already in the cart", async () => {
    const v = variantOf("ember-and-ash-insulated-mug");
    await store.setLine(token, v.id, 3, v.price);
    const cart = await buildCartView("en", { store, token });
    expect(cart.count).toBe(3);
    expect(cart.upsell.map((u) => u.slug)).not.toContain("ember-and-ash-insulated-mug");
  });

  it("rate limiter blocks after the limit", async () => {
    const key = `t:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(await store.rateLimit(key, 3, 60)).toBe(true);
    expect(await store.rateLimit(key, 3, 60)).toBe(false);
  });
});
