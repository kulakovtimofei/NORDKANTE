"use server";

import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { checkoutSchema, postalOk } from "@/lib/checkout/schema";
import { readCartToken } from "@/lib/cart/service";
import { getCartStore } from "@/lib/cart/store";
import { getSessionUser } from "@/lib/auth/session";
import { getOrderForViewer, placeOrder } from "@/lib/orders/service";
import { sendOrderConfirmation } from "@/lib/email";
import { rememberAddress } from "@/lib/account/addresses";
import { CATALOG_TAG } from "@/lib/data/catalog";
import type { PlaceOrderError } from "@/lib/orders/types";

export type CheckoutResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: PlaceOrderError; fieldErrors?: Record<string, string> };

export async function placeOrderAction(input: unknown): Promise<CheckoutResult> {
  const l = z.object({ locale: z.enum(routing.locales) }).safeParse(input);
  const locale = l.success ? l.data.locale : "en";
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, error: { code: "INVALID" }, fieldErrors };
  }
  const data = parsed.data;
  if (!postalOk(data.country, data.postalCode)) return { ok: false, error: { code: "INVALID" }, fieldErrors: { postalCode: "postalCode" } };

  const store = getCartStore();
  const token = await readCartToken();
  if (!store || !token) return { ok: false, error: { code: "CART_NOT_FOUND" } };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!(await store.rateLimit(`checkout:${ip}`, 10, 600))) return { ok: false, error: { code: "RATE_LIMITED" } };

  const user = await getSessionUser();
  const placed = await placeOrder(locale, token, data, user?.id ?? null);
  if (!placed.ok) return { ok: false, error: placed.error };

  updateTag(CATALOG_TAG); // stock changed — next page view must show it
  if (user) await rememberAddress(user.id, data).catch(() => {});
  const path = `/${locale}/order/${placed.orderNumber}/success?t=${placed.accessToken}`;
  const view = await getOrderForViewer(placed.orderNumber, { token: placed.accessToken });
  if (view) {
    const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
    sendOrderConfirmation(view, `${base}${path}`).catch((e) => console.error("[email]", e));
  }
  return { ok: true, redirectTo: path };
}
