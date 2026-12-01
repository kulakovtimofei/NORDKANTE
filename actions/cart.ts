"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { routing, type Locale } from "@/lib/i18n/routing";
import { getCatalog } from "@/lib/data/catalog";
import { getCartStore } from "@/lib/cart/store";
import { buildCartView, MAX_LINE_QTY, readCartToken, writeCartToken } from "@/lib/cart/service";
import { promoError } from "@/lib/pricing";
import type { CartActionError, CartActionResult } from "@/lib/cart/types";

const locale = z.enum(routing.locales);
const variantId = z.string().uuid();

async function clientKey() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

async function fail(l: Locale, error: CartActionError): Promise<CartActionResult> {
  return { ok: false, cart: await buildCartView(l), error };
}

export async function getCartAction(input: unknown): Promise<CartActionResult> {
  const l = locale.safeParse(input);
  return { ok: true, cart: await buildCartView(l.success ? l.data : "en") };
}

/** Adds (or increments) a variant. Validates existence, activity and stock on the server. */
export async function addToCart(input: unknown): Promise<CartActionResult> {
  const parsed = z.object({ locale, variantId, quantity: z.number().int().min(1).max(MAX_LINE_QTY) }).safeParse(input);
  if (!parsed.success) return fail("en", { code: "INVALID" });
  const { locale: l, variantId: id, quantity } = parsed.data;
  const store = getCartStore();
  if (!store) return fail(l, { code: "CART_UNAVAILABLE" });
  if (!(await store.rateLimit(`cart:${await clientKey()}`, 60, 60))) return fail(l, { code: "RATE_LIMITED" });

  const snap = await getCatalog(l);
  const info = (await store.variantInfo([id], snap)).get(id);
  if (!info || !info.active) return fail(l, { code: "UNAVAILABLE" });

  let token = await readCartToken();
  let current = token ? await store.read(token) : null;
  if (!token || !current) {
    token = await store.createCart();
    await writeCartToken(token);
    current = { lines: [], promoCode: null };
  }
  const existing = current.lines.find((x) => x.variantId === id)?.quantity ?? 0;
  const wanted = existing + quantity;
  const cap = Math.min(info.stock, MAX_LINE_QTY);
  if (cap <= 0) return fail(l, { code: "OUT_OF_STOCK", available: 0 });
  if (wanted > cap) {
    if (existing < cap) await store.setLine(token, id, cap, info.price);
    return { ok: false, cart: await buildCartView(l, { store, token }), error: { code: "OUT_OF_STOCK", available: info.stock } };
  }
  await store.setLine(token, id, wanted, info.price);
  return { ok: true, cart: await buildCartView(l, { store, token }) };
}

/** Adds several variants at once (bundles / "complete the setup"). Each line respects stock. */
export async function addManyToCart(input: unknown): Promise<CartActionResult> {
  const parsed = z.object({ locale, variantIds: z.array(variantId).min(1).max(6) }).safeParse(input);
  if (!parsed.success) return fail("en", { code: "INVALID" });
  let last: CartActionResult | null = null;
  for (const id of parsed.data.variantIds) last = await addToCart({ locale: parsed.data.locale, variantId: id, quantity: 1 });
  return last!;
}

export async function updateCartQuantity(input: unknown): Promise<CartActionResult> {
  const parsed = z.object({ locale, variantId, quantity: z.number().int().min(0).max(MAX_LINE_QTY) }).safeParse(input);
  if (!parsed.success) return fail("en", { code: "INVALID" });
  const { locale: l, variantId: id, quantity } = parsed.data;
  const store = getCartStore();
  const token = await readCartToken();
  if (!store || !token) return fail(l, { code: "CART_UNAVAILABLE" });
  if (quantity === 0) {
    await store.removeLine(token, id);
    return { ok: true, cart: await buildCartView(l, { store, token }) };
  }
  const info = (await store.variantInfo([id], await getCatalog(l))).get(id);
  if (!info || !info.active) {
    await store.removeLine(token, id);
    return { ok: false, cart: await buildCartView(l, { store, token }), error: { code: "UNAVAILABLE" } };
  }
  const q = Math.min(quantity, info.stock, MAX_LINE_QTY);
  await store.setLine(token, id, q, info.price);
  const cart = await buildCartView(l, { store, token });
  return q < quantity ? { ok: false, cart, error: { code: "OUT_OF_STOCK", available: info.stock } } : { ok: true, cart };
}

export async function removeFromCart(input: unknown): Promise<CartActionResult> {
  return updateCartQuantity({ ...(input as object), quantity: 0 });
}

export async function applyPromoCode(input: unknown): Promise<CartActionResult> {
  const parsed = z.object({ locale, code: z.string().trim().min(2).max(40) }).safeParse(input);
  if (!parsed.success) return fail("en", { code: "PROMO", reason: "INVALID" });
  const { locale: l, code } = parsed.data;
  const store = getCartStore();
  const token = await readCartToken();
  if (!store || !token) return fail(l, { code: "CART_UNAVAILABLE" });
  if (!(await store.rateLimit(`promo:${await clientKey()}`, 10, 300))) return fail(l, { code: "RATE_LIMITED" });

  const promo = await store.findPromo(code);
  const view = await buildCartView(l, { store, token });
  const reason = promoError(promo, view.totals.subtotal);
  if (reason) return { ok: false, cart: view, error: { code: "PROMO", reason, minOrderAmount: promo?.minOrderAmount } };
  await store.setPromo(token, promo!.code);
  return { ok: true, cart: await buildCartView(l, { store, token }) };
}

export async function removePromoCode(input: unknown): Promise<CartActionResult> {
  const l = locale.safeParse(input);
  const lc = l.success ? l.data : "en";
  const store = getCartStore();
  const token = await readCartToken();
  if (store && token) await store.setPromo(token, null);
  return { ok: true, cart: await buildCartView(lc, { store, token }) };
}

/** Server-computed totals for the checkout summary (destination VAT + shipping method). */
export async function checkoutPreview(input: unknown): Promise<CartActionResult> {
  const p = z
    .object({ locale, country: z.string().length(2).toUpperCase().optional(), shippingMethod: z.enum(["standard", "express"]).optional() })
    .safeParse(input);
  if (!p.success) return fail("en", { code: "INVALID" });
  return { ok: true, cart: await buildCartView(p.data.locale, { country: p.data.country, shippingMethod: p.data.shippingMethod }) };
}
