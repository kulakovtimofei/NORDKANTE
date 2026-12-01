import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCartStore } from "@/lib/cart/store";
import { readCartToken } from "@/lib/cart/service";
import { getSessionUser } from "@/lib/auth/session";

const g = globalThis as unknown as { __nkWish?: Map<string, Set<string>> };
const mem = (g.__nkWish ??= new Map());

/** Owner key: logged-in user id, else the guest session token (same cookie as the cart). */
async function owner() {
  const user = await getSessionUser();
  return { userId: user?.id ?? null, token: await readCartToken() };
}

export async function getWishlistIds(): Promise<string[]> {
  const store = getCartStore();
  const { userId, token } = await owner();
  if (!store || (!userId && !token)) return [];
  if (store.kind === "memory") return [...(mem.get(userId ?? token!) ?? [])];
  const sb = createAdminClient();
  const q = sb.from("wishlists").select("product_id");
  const { data } = userId ? await q.eq("user_id", userId) : await q.eq("session_token", token!);
  return (data ?? []).map((r) => r.product_id);
}

export async function toggleWishlistItem(productId: string, ensureToken: () => Promise<string>): Promise<string[]> {
  const store = getCartStore();
  if (!store) return [];
  const { userId } = await owner();
  const token = userId ? null : ((await readCartToken()) ?? (await ensureToken()));
  if (store.kind === "memory") {
    const key = userId ?? token!;
    const set = mem.get(key) ?? new Set<string>();
    if (set.has(productId)) set.delete(productId);
    else set.add(productId);
    mem.set(key, set);
    return [...set];
  }
  const sb = createAdminClient();
  const row: { product_id: string; user_id: string | null; session_token: string | null } = userId
    ? { product_id: productId, user_id: userId, session_token: null }
    : { product_id: productId, user_id: null, session_token: token! };
  const q = sb.from("wishlists").select("id").eq("product_id", productId);
  const { data: existing } = await (userId ? q.eq("user_id", userId) : q.eq("session_token", token!)).maybeSingle();
  if (existing) await sb.from("wishlists").delete().eq("id", existing.id);
  else await sb.from("wishlists").insert(row);
  return getWishlistIds();
}
