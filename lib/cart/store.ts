import "server-only";
import { randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseEnv } from "@/lib/supabase/env";
import type { Promo } from "@/lib/pricing";
import type { CatalogSnapshot } from "@/lib/catalog/types";

export type StoredLine = { variantId: string; quantity: number; unitPriceSeen: number };
export type VariantInfo = { id: string; price: number; stock: number; active: boolean };

export interface CartStore {
  kind: "supabase" | "memory";
  createCart(): Promise<string>;
  read(token: string): Promise<{ lines: StoredLine[]; promoCode: string | null } | null>;
  setLine(token: string, variantId: string, quantity: number, unitPriceSeen: number): Promise<void>;
  removeLine(token: string, variantId: string): Promise<void>;
  setPromo(token: string, code: string | null): Promise<void>;
  findPromo(code: string): Promise<Promo | null>;
  variantInfo(ids: string[], snap: CatalogSnapshot): Promise<Map<string, VariantInfo>>;
  rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean>;
}

export const newToken = () => randomBytes(32).toString("base64url");

/* ── Supabase (production) ────────────────────────────────────────────────── */

class SupabaseCartStore implements CartStore {
  kind = "supabase" as const;
  private sb = createAdminClient();

  private async cartId(token: string) {
    const { data } = await this.sb.from("carts").select("id").eq("session_token", token).maybeSingle();
    return data?.id ?? null;
  }
  async createCart() {
    const token = newToken();
    const { error } = await this.sb.from("carts").insert({ session_token: token });
    if (error) throw new Error(`cart create failed: ${error.message}`);
    return token;
  }
  async read(token: string) {
    const { data } = await this.sb
      .from("carts")
      .select("id, promo_codes(code), cart_items(variant_id, quantity, unit_price_seen, added_at)")
      .eq("session_token", token)
      .maybeSingle();
    if (!data) return null;
    const lines = [...(data.cart_items ?? [])]
      .sort((a, b) => a.added_at.localeCompare(b.added_at))
      .map((l) => ({ variantId: l.variant_id, quantity: l.quantity, unitPriceSeen: l.unit_price_seen }));
    return { lines, promoCode: data.promo_codes?.code ?? null };
  }
  async setLine(token: string, variantId: string, quantity: number, unitPriceSeen: number) {
    const id = await this.cartId(token);
    if (!id) return;
    await this.sb.from("cart_items").upsert({ cart_id: id, variant_id: variantId, quantity, unit_price_seen: unitPriceSeen }, { onConflict: "cart_id,variant_id" });
    await this.sb.from("carts").update({ updated_at: new Date().toISOString() }).eq("id", id);
  }
  async removeLine(token: string, variantId: string) {
    const id = await this.cartId(token);
    if (id) await this.sb.from("cart_items").delete().eq("cart_id", id).eq("variant_id", variantId);
  }
  async setPromo(token: string, code: string | null) {
    let promoId: string | null = null;
    if (code) {
      const { data } = await this.sb.from("promo_codes").select("id").ilike("code", code).maybeSingle();
      promoId = data?.id ?? null;
    }
    await this.sb.from("carts").update({ promo_code_id: promoId }).eq("session_token", token);
  }
  async findPromo(code: string) {
    const { data } = await this.sb.from("promo_codes").select("*").ilike("code", code.trim()).maybeSingle();
    if (!data) return null;
    return {
      code: data.code, type: data.type, value: data.value, minOrderAmount: data.min_order_amount,
      startsAt: data.starts_at, endsAt: data.ends_at, usageLimit: data.usage_limit, usedCount: data.used_count, isActive: data.is_active,
    };
  }
  async variantInfo(ids: string[]) {
    const map = new Map<string, VariantInfo>();
    if (!ids.length) return map;
    // Fresh read (not the cached catalog) so stock and prices are current.
    const { data } = await this.sb
      .from("product_variants")
      .select("id, price_override, stock_quantity, is_active, products(base_price, is_active)")
      .in("id", ids);
    for (const v of data ?? []) {
      map.set(v.id, {
        id: v.id,
        price: v.price_override ?? v.products?.base_price ?? 0,
        stock: v.stock_quantity,
        active: v.is_active && !!v.products?.is_active,
      });
    }
    return map;
  }
  async rateLimit(key: string, max: number, windowSeconds: number) {
    const { data, error } = await this.sb.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
    return error ? true : data !== false;
  }
}

/* ── In-memory (local preview without Supabase, e2e) ──────────────────────── */

type MemCart = { lines: Map<string, StoredLine>; promo: string | null; touched: number };
const g = globalThis as unknown as {
  __nkCarts?: Map<string, MemCart>;
  __nkRate?: Map<string, { n: number; until: number }>;
  __nkSold?: Map<string, number>;
};
const carts = (g.__nkCarts ??= new Map());
const rate = (g.__nkRate ??= new Map());
/** In-memory sold quantities per variant (local preview/e2e) so stock really goes down. */
export const memorySold = (g.__nkSold ??= new Map<string, number>());

export class MemoryCartStore implements CartStore {
  kind = "memory" as const;
  async createCart() {
    const token = newToken();
    carts.set(token, { lines: new Map(), promo: null, touched: Date.now() });
    if (carts.size > 5000) {
      const oldest = [...carts.entries()].sort((a, b) => a[1].touched - b[1].touched).slice(0, 1000);
      for (const [k] of oldest) carts.delete(k);
    }
    return token;
  }
  async clear(token: string) {
    const c = carts.get(token);
    if (c) {
      c.lines.clear();
      c.promo = null;
    }
  }
  async read(token: string) {
    const c = carts.get(token);
    if (!c) return null;
    c.touched = Date.now();
    return { lines: [...c.lines.values()], promoCode: c.promo };
  }
  async setLine(token: string, variantId: string, quantity: number, unitPriceSeen: number) {
    carts.get(token)?.lines.set(variantId, { variantId, quantity, unitPriceSeen });
  }
  async removeLine(token: string, variantId: string) {
    carts.get(token)?.lines.delete(variantId);
  }
  async setPromo(token: string, code: string | null) {
    const c = carts.get(token);
    if (c) c.promo = code;
  }
  async findPromo(code: string) {
    const { memPromos } = await import("@/lib/admin/memory-store");
    const p = [...memPromos().values()].find((x) => x.code.toLowerCase() === code.trim().toLowerCase());
    return p ? { code: p.code, type: p.type, value: p.value, minOrderAmount: p.minOrderAmount, startsAt: p.startsAt, endsAt: p.endsAt, usageLimit: p.usageLimit, usedCount: p.usedCount, isActive: p.isActive } : null;
  }
  async variantInfo(ids: string[], snap: CatalogSnapshot) {
    const map = new Map<string, VariantInfo>();
    for (const p of snap.products)
      for (const v of p.variants)
        if (ids.includes(v.id)) map.set(v.id, { id: v.id, price: v.price, stock: Math.max(0, v.stock - (memorySold.get(v.id) ?? 0)), active: true });
    return map;
  }
  async rateLimit(key: string, max: number, windowSeconds: number) {
    const now = Date.now();
    const r = rate.get(key);
    if (!r || r.until < now) {
      rate.set(key, { n: 1, until: now + windowSeconds * 1000 });
      return true;
    }
    r.n++;
    return r.n <= max;
  }
}

/**
 * Supabase when URL + service key are configured; in-memory when Supabase isn't configured
 * at all (local preview) or CART_DEV_MEMORY=1 (tests). Otherwise null → "cart unavailable".
 */
export function getCartStore(): CartStore | null {
  const hasUrl = !!getSupabaseEnv();
  if (process.env.CART_DEV_MEMORY === "1" || !hasUrl) return new MemoryCartStore();
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) return new SupabaseCartStore();
  return null;
}
