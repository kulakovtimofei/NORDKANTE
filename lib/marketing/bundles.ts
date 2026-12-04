import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Locale } from "@/lib/i18n/routing";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { getCatalog } from "@/lib/data/catalog";
import { bundles as seedBundles } from "@/supabase/seed-data/community";
import { seedUuid } from "@/lib/admin/memory-db";
import { KIT_DISCOUNT_PERCENT } from "./kit";
export { KIT_DISCOUNT_PERCENT, KIT_PROMO_CODE } from "./kit";

export type Bundle = {
  slug: string;
  name: string;
  description: string;
  items: { variantId: string; slug: string; name: string; image: string | null; price: number; inStock: boolean }[];
  /** Sum of item prices (cents) and the kit price after KIT_DISCOUNT_PERCENT. */
  total: number;
  kitPrice: number;
  available: boolean;
};

/** Kits get this discount via the KIT10 promo (applied server-side in lib/pricing when the kit is added). */

/** Curated kits: only in-stock items are shown; kits with fewer than two left are hidden. */
export async function getBundles(locale: Locale): Promise<Bundle[]> {
  const snap = await getCatalog(locale);
  const byVariant = new Map(snap.products.flatMap((p) => p.variants.map((v) => [v.id, { p, v }] as const)));
  let raw: { slug: string; t: { name: string; description: string }; variantIds: string[] }[] = [];

  const env = getSupabaseEnv();
  if (env && process.env.CART_DEV_MEMORY !== "1") {
    const sb = createClient<Database>(env.url, env.anonKey, { auth: { persistSession: false } });
    const { data, error } = await sb.from("bundles").select("slug, translations, sort_order, bundle_items(variant_id)").eq("is_active", true).order("sort_order");
    if (!error) {
      raw = (data ?? []).map((b) => {
        const tr = b.translations as Record<string, { name: string; description: string }>;
        return { slug: b.slug, t: tr[locale] ?? tr.en, variantIds: b.bundle_items.map((i) => i.variant_id) };
      });
    }
  }
  if (!raw.length) {
    raw = seedBundles.map((b) => ({
      slug: b.slug,
      t: { name: b.t[locale][0], description: b.t[locale][1] },
      variantIds: b.items.map((item) => {
        const [slug, rest] = item.split(":");
        const [color, size] = (rest ?? "").split("|");
        const p = snap.products.find((x) => x.slug === slug);
        const v = p?.variants.find((x) => (x.colorKey ?? "") === (color ?? "") && (!size || x.size === size)) ?? p?.variants[0];
        return v?.id ?? seedUuid(`missing:${item}`);
      }),
    }));
  }

  return raw
    .map((b) => {
      const items = b.variantIds.flatMap((id) => {
        const m = byVariant.get(id);
        return m && m.v.stock > 0 ? [{ variantId: id, slug: m.p.slug, name: m.p.name, image: m.p.images[0]?.url ?? null, price: m.v.price, inStock: m.v.stock > 0 }] : [];
      });
      const total = items.reduce((s, i) => s + i.price, 0);
      return { slug: b.slug, name: b.t.name, description: b.t.description, items, total, kitPrice: Math.round((total * (100 - KIT_DISCOUNT_PERCENT)) / 100), available: items.length > 1 };
    })
    .filter((b) => b.available);
}
