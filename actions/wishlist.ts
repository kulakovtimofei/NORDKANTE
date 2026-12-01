"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getCartStore } from "@/lib/cart/store";
import { readCartToken, writeCartToken } from "@/lib/cart/service";
import { toggleWishlistItem } from "@/lib/wishlist/service";

export async function toggleWishlist(input: unknown): Promise<{ ok: boolean; ids: string[] }> {
  const p = z.object({ productId: z.string().uuid() }).safeParse(input);
  const store = getCartStore();
  if (!p.success || !store) return { ok: false, ids: [] };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!(await store.rateLimit(`wish:${ip}`, 60, 60))) return { ok: false, ids: [] };
  const ids = await toggleWishlistItem(p.data.productId, async () => {
    const existing = await readCartToken();
    if (existing) return existing;
    const token = await store.createCart();
    await writeCartToken(token);
    return token;
  });
  return { ok: true, ids };
}
