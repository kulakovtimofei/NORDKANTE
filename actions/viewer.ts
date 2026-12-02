"use server";

import { z } from "zod";
import { routing, type Locale } from "@/lib/i18n/routing";
import { buildCartView } from "@/lib/cart/service";
import { getWishlistIds } from "@/lib/wishlist/service";
import { getSessionUser } from "@/lib/auth/session";
import type { CartView } from "@/lib/cart/types";

export type ViewerState = {
  cart: CartView;
  wishlist: string[];
  user: { email: string; name: string | null; isAdmin: boolean } | null;
};

/**
 * Per-visitor state (cart, wishlist, account) loaded by the client after the page is shown.
 * Keeping it out of the server render lets store pages be prerendered and served from the CDN.
 */
export async function getViewerState(input: unknown): Promise<ViewerState> {
  const locale = z.enum(routing.locales).catch(routing.defaultLocale).parse(input) as Locale;
  const [cart, wishlist, user] = await Promise.all([buildCartView(locale), getWishlistIds(), getSessionUser()]);
  return { cart, wishlist, user: user ? { email: user.email, name: user.fullName, isAdmin: user.role === "admin" } : null };
}
