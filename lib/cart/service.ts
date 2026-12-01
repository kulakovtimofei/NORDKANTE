import "server-only";
import { cookies } from "next/headers";
import { getCatalog } from "@/lib/data/catalog";
import { computeTotals } from "@/lib/pricing";
import { variantStockState, type CatalogProduct } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/routing";
import { getCartStore, type CartStore } from "./store";
import type { CartItem, CartView, CartWarning } from "./types";

export const CART_COOKIE = "tl_cart";
export const MAX_LINE_QTY = 10;

export async function readCartToken() {
  return (await cookies()).get(CART_COOKIE)?.value ?? null;
}

export async function writeCartToken(token: string) {
  (await cookies()).set(CART_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

const emptyTotals = (threshold: number) =>
  computeTotals({ lines: [], shipping: { freeShippingThreshold: threshold, flatShippingRate: 0, expressShippingRate: 0 }, homeVatRate: 0 });

/**
 * Loads the cart, re-validates every line against CURRENT stock and prices (server truth),
 * persists any automatic adjustments and returns a display-ready view with totals.
 */
export async function buildCartView(
  locale: Locale,
  opts: { store?: CartStore | null; token?: string | null; country?: string; shippingMethod?: "standard" | "express" } = {},
): Promise<CartView> {
  const store = opts.store === undefined ? getCartStore() : opts.store;
  const snap = await getCatalog(locale);
  const shipping = {
    freeShippingThreshold: snap.settings.freeShippingThreshold,
    flatShippingRate: snap.settings.flatShippingRate,
    expressShippingRate: snap.settings.expressShippingRate,
  };
  const empty: CartView = { available: !!store, items: [], count: 0, totals: emptyTotals(shipping.freeShippingThreshold), promoCode: null, warnings: [], upsell: [] };
  if (!store) return empty;
  const token = opts.token === undefined ? await readCartToken() : opts.token;
  const stored = token ? await store.read(token) : null;
  if (!token || !stored) return { ...empty, upsell: upsell(snap.products, []) };

  const byVariant = new Map<string, { p: CatalogProduct; v: CatalogProduct["variants"][number] }>();
  for (const p of snap.products) for (const v of p.variants) byVariant.set(v.id, { p, v });
  const info = await store.variantInfo(stored.lines.map((l) => l.variantId), snap);

  const items: CartItem[] = [];
  const warnings: CartWarning[] = [];
  for (const line of stored.lines) {
    const meta = byVariant.get(line.variantId);
    const live = info.get(line.variantId);
    if (!meta || !live || !live.active || live.stock <= 0) {
      warnings.push({ type: "removed", name: meta?.p.name ?? "—" });
      await store.removeLine(token, line.variantId);
      continue;
    }
    let qty = line.quantity;
    if (qty > live.stock) {
      qty = live.stock;
      warnings.push({ type: "reduced", name: meta.p.name, available: live.stock });
    }
    if (line.unitPriceSeen > 0 && line.unitPriceSeen !== live.price) {
      warnings.push({ type: "priceChanged", name: meta.p.name, from: line.unitPriceSeen, to: live.price });
    }
    if (qty !== line.quantity || line.unitPriceSeen !== live.price) await store.setLine(token, line.variantId, qty, live.price);
    items.push({
      variantId: line.variantId,
      slug: meta.p.slug,
      name: meta.p.name,
      brand: meta.p.brand?.name ?? null,
      image: meta.p.images[0]?.url ?? null,
      colorKey: meta.v.colorKey,
      size: meta.v.size,
      sku: meta.v.sku,
      unitPrice: live.price,
      compareAt: meta.p.compareAt,
      quantity: qty,
      maxQuantity: Math.min(live.stock, MAX_LINE_QTY),
      lineTotal: live.price * qty,
      stockState: variantStockState({ stock: live.stock, lowStockThreshold: meta.v.lowStockThreshold }),
    });
  }

  const promo = stored.promoCode ? await store.findPromo(stored.promoCode) : null;
  const totals = computeTotals({
    lines: items.map((i) => ({ unitPrice: i.unitPrice, quantity: i.quantity })),
    promo,
    shipping,
    homeVatRate: snap.settings.homeVatRate,
    destVatRate: opts.country ? snap.settings.vatRates[opts.country] : undefined,
    shippingMethod: opts.shippingMethod,
  });
  if (opts.country && snap.settings.vatRates[opts.country] !== undefined) {
    // Line prices re-grossed for the destination country (display only; place_order recomputes).
    const home = snap.settings.homeVatRate;
    const dest = snap.settings.vatRates[opts.country];
    for (const i of items) {
      i.unitPrice = Math.round((i.unitPrice * (100 + dest)) / (100 + home));
      i.lineTotal = i.unitPrice * i.quantity;
    }
  }
  return {
    available: true,
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    totals,
    promoCode: promo ? promo.code : null,
    warnings,
    upsell: upsell(snap.products, items.map((i) => i.slug)),
  };
}

function upsell(products: CatalogProduct[], exclude: string[]) {
  return products
    .filter((p) => !exclude.includes(p.slug) && p.price < 4000 && p.variants.some((v) => v.stock > 0))
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 2)
    .map((p) => ({ slug: p.slug, name: p.name, price: p.price, image: p.images[0]?.url ?? null, variantId: p.variants.find((v) => v.stock > 0)!.id }));
}
