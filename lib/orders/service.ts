import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCatalog } from "@/lib/data/catalog";
import { computeTotals, promoError } from "@/lib/pricing";
import { getCartStore, memorySold, MemoryCartStore } from "@/lib/cart/store";
import type { Locale } from "@/lib/i18n/routing";
import type { CheckoutInput } from "@/lib/checkout/schema";
import type { OrderView, PlaceOrderError } from "./types";

type Placed = { ok: true; orderNumber: string; accessToken: string } | { ok: false; error: PlaceOrderError };

const g = globalThis as unknown as { __nkOrders?: Map<string, MemOrder>; __nkSeq?: number };
export type MemOrder = OrderView & {
  accessToken: string;
  userId: string | null;
  adminNote: string | null;
  customerNote: string | null;
  lines: { variantId: string; quantity: number }[];
  history: { from: string | null; to: string; note: string | null; at: string; by: string | null }[];
};
const memOrders: Map<string, MemOrder> = (g.__nkOrders ??= new Map<string, MemOrder>());

export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Places the order for the cart behind `cartToken`. Supabase: one transactional RPC
 * (re-reads prices/stock FOR UPDATE, applies promo, snapshots items, decrements stock).
 */
export async function placeOrder(locale: Locale, cartToken: string, input: CheckoutInput, userId: string | null): Promise<Placed> {
  const store = getCartStore();
  if (!store) return { ok: false, error: { code: "UNAVAILABLE" } };
  const snap = await getCatalog(locale);
  const address = { name: input.name, street: input.street, postal_code: input.postalCode, city: input.city, country: input.country, phone: input.phone || undefined };

  if (store.kind === "supabase") {
    const sb = createAdminClient();
    const { data: cart } = await sb.from("carts").select("id, promo_codes(code)").eq("session_token", cartToken).maybeSingle();
    if (!cart) return { ok: false, error: { code: "CART_NOT_FOUND" } };
    const { data, error } = await sb.rpc("place_order", {
      p_cart_id: cart.id,
      p_checkout: {
        email: input.email, user_id: userId, locale, payment_method: input.paymentMethod, shipping_method: input.shippingMethod,
        shipping_address: address, customer_note: input.customerNote ?? null, promo_code: cart.promo_codes?.code ?? null,
      },
    });
    if (error) {
      if (error.message === "INSUFFICIENT_STOCK") {
        const detail = JSON.parse(error.details ?? "[]") as { variant_id: string; available: number; requested: number }[];
        const nameOf = (id: string) => snap.products.find((p) => p.variants.some((v) => v.id === id))?.name ?? "—";
        return { ok: false, error: { code: "INSUFFICIENT_STOCK", items: detail.map((d) => ({ name: nameOf(d.variant_id), available: d.available, requested: d.requested })) } };
      }
      if (error.message.startsWith("PROMO_")) return { ok: false, error: { code: "PROMO", reason: error.message.slice(6) } };
      const known = ["CART_EMPTY", "CART_NOT_FOUND", "UNSUPPORTED_COUNTRY", "PAYMENT_METHOD_DISABLED"] as const;
      const code = known.find((k) => k === error.message) ?? "UNAVAILABLE";
      return { ok: false, error: { code } };
    }
    const r = data as { order_number: string; access_token: string };
    return { ok: true, orderNumber: r.order_number, accessToken: r.access_token };
  }

  // ── In-memory mirror of place_order (local preview / e2e) ──
  const mem = store as MemoryCartStore;
  const cart = await mem.read(cartToken);
  if (!cart) return { ok: false, error: { code: "CART_NOT_FOUND" } };
  if (!cart.lines.length) return { ok: false, error: { code: "CART_EMPTY" } };
  if (!snap.settings.paymentMethods.includes(input.paymentMethod)) return { ok: false, error: { code: "PAYMENT_METHOD_DISABLED" } };
  const destRate = snap.settings.vatRates[input.country];
  if (destRate === undefined || !snap.settings.shippingCountries.includes(input.country)) return { ok: false, error: { code: "UNSUPPORTED_COUNTRY" } };

  const info = await mem.variantInfo(cart.lines.map((l) => l.variantId), snap);
  const meta = new Map(snap.products.flatMap((p) => p.variants.map((v) => [v.id, { p, v }] as const)));
  const short = cart.lines
    .filter((l) => (info.get(l.variantId)?.stock ?? 0) < l.quantity)
    .map((l) => ({ name: meta.get(l.variantId)?.p.name ?? "—", available: info.get(l.variantId)?.stock ?? 0, requested: l.quantity }));
  if (short.length) return { ok: false, error: { code: "INSUFFICIENT_STOCK", items: short } };

  const promo = cart.promoCode ? await mem.findPromo(cart.promoCode) : null;
  const lines = cart.lines.map((l) => ({ unitPrice: info.get(l.variantId)!.price, quantity: l.quantity }));
  const totals = computeTotals({ lines, promo, shipping: snap.settings, shippingMethod: input.shippingMethod, homeVatRate: snap.settings.homeVatRate, destVatRate: destRate });
  if (promo && promoError(promo, totals.subtotal)) return { ok: false, error: { code: "PROMO", reason: promoError(promo, totals.subtotal)! } };

  for (const l of cart.lines) memorySold.set(l.variantId, (memorySold.get(l.variantId) ?? 0) + l.quantity);
  g.__nkSeq = (g.__nkSeq ?? 0) + 1;
  const orderNumber = `NK-${new Date().getFullYear()}-${String(900000 + g.__nkSeq).padStart(6, "0")}`;
  const accessToken = randomBytes(24).toString("hex");
  memOrders.set(orderNumber, {
    orderNumber,
    accessToken,
    userId,
    adminNote: null,
    customerNote: input.customerNote ?? null,
    lines: cart.lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
    history: [{ from: null, to: "processing", note: "order placed", at: new Date().toISOString(), by: null }],
    status: "processing",
    paymentMethod: input.paymentMethod,
    paymentStatus: "pending",
    createdAt: new Date().toISOString(),
    email: input.email,
    locale,
    items: cart.lines.map((l) => {
      const m = meta.get(l.variantId)!;
      const unit = Math.round((info.get(l.variantId)!.price * (100 + destRate)) / (100 + snap.settings.homeVatRate));
      return { name: m.p.name, sku: m.v.sku, label: [m.v.colorKey, m.v.size].filter(Boolean).join(" / ") || null, image: m.p.images[0]?.url ?? null, unitPrice: unit, quantity: l.quantity, lineTotal: unit * l.quantity };
    }),
    subtotal: totals.subtotal,
    discount: totals.discount,
    shipping: totals.shipping,
    vatRate: totals.vatRate,
    vatIncluded: totals.vatIncluded,
    total: totals.total,
    promoCode: promo?.code ?? null,
    shippingMethod: input.shippingMethod,
    shippingAddress: address,
  });
  await mem.clear(cartToken);
  return { ok: true, orderNumber, accessToken };
}

/** Loads an order for display if the caller owns it (user) or holds its access token (guest link). */
export async function getOrderForViewer(orderNumber: string, opts: { token?: string | null; userId?: string | null }): Promise<OrderView | null> {
  if (!/^NK-\d{4}-\d{6}$/.test(orderNumber)) return null;
  const store = getCartStore();
  if (store?.kind === "memory") {
    const o = memOrders.get(orderNumber);
    if (!o) return null;
    const allowed = (opts.token && safeEqual(opts.token, o.accessToken)) || (opts.userId && o.userId === opts.userId);
    if (!allowed) return null;
    return toView(o);
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  const sb = createAdminClient();
  const { data: o } = await sb.from("orders").select("*, order_items(*)").eq("order_number", orderNumber).maybeSingle();
  if (!o) return null;
  const allowed = (opts.token && safeEqual(opts.token, o.access_token)) || (opts.userId && o.user_id === opts.userId);
  if (!allowed) return null;
  return {
    orderNumber: o.order_number, status: o.status, paymentMethod: o.payment_method, paymentStatus: o.payment_status,
    createdAt: o.created_at, email: o.email, locale: o.locale,
    items: o.order_items.map((i) => ({ name: i.product_name_snapshot, sku: i.sku_snapshot, label: i.variant_label_snapshot, image: i.image_url_snapshot, unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total })),
    subtotal: o.subtotal, discount: o.discount_total, shipping: o.shipping_total, vatRate: Number(o.tax_rate), vatIncluded: o.tax_total,
    total: o.grand_total, promoCode: o.promo_code, shippingMethod: o.shipping_method, shippingAddress: o.shipping_address as OrderView["shippingAddress"],
  };
}

/** Orders of the logged-in user (account area). */
export async function listUserOrders(userId: string) {
  const store = getCartStore();
  if (store?.kind === "memory") {
    return [...memOrders.values()].filter((o) => o.userId === userId).map((o) => ({ orderNumber: o.orderNumber, status: o.status, createdAt: o.createdAt, total: o.total, count: o.items.reduce((s, i) => s + i.quantity, 0) }));
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const sb = createAdminClient();
  const { data } = await sb.from("orders").select("order_number, status, created_at, grand_total, order_items(quantity)").eq("user_id", userId).order("created_at", { ascending: false });
  return (data ?? []).map((o) => ({ orderNumber: o.order_number, status: o.status, createdAt: o.created_at, total: o.grand_total, count: o.order_items.reduce((s: number, i: { quantity: number }) => s + i.quantity, 0) }));
}

/** All in-memory orders (admin preview dashboard). */
export function listMemoryOrders() {
  return [...memOrders.values()];
}

function toView(o: MemOrder): OrderView {
  return {
    orderNumber: o.orderNumber, status: o.status, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, createdAt: o.createdAt,
    email: o.email, locale: o.locale, items: o.items, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, vatRate: o.vatRate,
    vatIncluded: o.vatIncluded, total: o.total, promoCode: o.promoCode, shippingMethod: o.shippingMethod, shippingAddress: o.shippingAddress,
  };
}

/** Same transition table as public.order_transition_allowed() in SQL. */
export const ORDER_TRANSITIONS: Record<string, string[]> = {
  pending_payment: ["paid", "cancelled"],
  paid: ["processing", "refunded", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export function memOrder(number: string) {
  return memOrders.get(number) ?? null;
}

/** Memory mirror of set_order_status()/cancel_order(): validates transitions, returns stock on cancel. */
export function memSetStatus(number: string, to: string, note: string | null) {
  const o = memOrders.get(number);
  if (!o) throw new Error("ORDER_NOT_FOUND");
  if (o.status === to) return;
  if (!(ORDER_TRANSITIONS[o.status] ?? []).includes(to)) throw new Error(to === "cancelled" ? "CANNOT_CANCEL" : "INVALID_TRANSITION");
  if (to === "cancelled") for (const l of o.lines) memorySold.set(l.variantId, (memorySold.get(l.variantId) ?? 0) - l.quantity);
  if (to === "paid") o.paymentStatus = "paid";
  if (to === "refunded") o.paymentStatus = "refunded";
  if (to === "delivered" && o.paymentMethod === "cash_on_delivery") o.paymentStatus = "paid";
  o.history.push({ from: o.status, to, note, at: new Date().toISOString(), by: "admin" });
  o.status = to;
}
