import "server-only";
import { connection } from "next/server";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { hasLocale } from "next-intl";
import { routing } from "@/lib/i18n/routing";
import type { Database } from "@/types/database";
import type { Locale } from "@/lib/i18n/routing";
import type { CatalogProduct, CatalogSnapshot, SpecField } from "@/lib/catalog/types";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { seedSnapshot } from "./seed-source";

export const CATALOG_TAG = "catalog";
export const dataSource = () => (getSupabaseEnv() ? "supabase" : "seed");

type L = Database["public"]["Enums"]["locale"];

/** Picks the translation for `locale`, falling back to EN. */
function pick<T extends { locale: L }>(rows: T[] | null | undefined, locale: L): T | undefined {
  return rows?.find((r) => r.locale === locale) ?? rows?.find((r) => r.locale === "en");
}

async function fetchFromSupabase(locale: Locale): Promise<CatalogSnapshot> {
  const env = getSupabaseEnv()!;
  // Anonymous client: RLS limits results to active, public rows. No cookies → cacheable.
  const sb = createClient<Database>(env.url, env.anonKey, { auth: { persistSession: false } });

  const [cats, brs, prods, settings, vat] = await Promise.all([
    sb.from("categories").select("id, slug, parent_id, sort_order, image_url, spec_schema, category_translations(locale, name, description)"),
    sb.from("brands").select("slug, name").order("name"),
    sb
      .from("products")
      .select(
        "id, slug, base_price, compare_at_price, model_3d_type, specs, badges, weight_g, is_featured, rating_avg, rating_count, sold_count, created_at, category_id, brands(slug, name), product_translations(locale, name, description, features), product_images(url, alt, sort_order), product_variants(id, sku, color_key, color_hex, size, price_override, stock_quantity, low_stock_threshold, sort_order)",
      ),
    sb.from("store_settings").select("*").maybeSingle(),
    sb.from("vat_rates").select("country, rate"),
  ]);
  for (const r of [cats, brs, prods, vat]) {
    if (!r.error && Array.isArray(r.data)) continue;
    if (!r.error) throw new Error("catalog fetch failed: empty response");
    // Supabase configured but migrations not applied yet → keep the storefront usable.
    if (r.error.code === "PGRST205" || r.error.code === "42P01") {
      console.warn("[catalog] Supabase schema not found — serving seed data. Run supabase/setup-all.sql.");
      return seedSnapshot(locale);
    }
    throw new Error(`catalog fetch failed: ${r.error.message}`);
  }

  const catRows = cats.data ?? [];
  const slugById = new Map(catRows.map((c) => [c.id, c.slug]));
  const parentById = new Map(catRows.map((c) => [c.id, c.parent_id]));
  const rootOf = (id: string | null): string | null => {
    let cur = id;
    while (cur && parentById.get(cur)) cur = parentById.get(cur)!;
    return cur ? (slugById.get(cur) ?? null) : null;
  };
  const s = settings.data;
  const homeVat = vat.data?.find((v) => v.country === (s?.home_country ?? "DE"))?.rate ?? 19;

  return {
    locale,
    brands: brs.data ?? [],
    categories: catRows.map((c) => {
      const t = pick(c.category_translations, locale);
      return {
        id: c.id,
        slug: c.slug,
        parentSlug: c.parent_id ? (slugById.get(c.parent_id) ?? null) : null,
        sortOrder: c.sort_order,
        name: t?.name ?? c.slug,
        description: t?.description ?? null,
        imageUrl: c.image_url,
        specSchema: (c.spec_schema as SpecField[] | null) ?? [],
      };
    }),
    settings: {
      freeShippingThreshold: s?.free_shipping_threshold ?? 10000,
      flatShippingRate: s?.flat_shipping_rate ?? 590,
      expressShippingRate: s?.express_shipping_rate ?? 1290,
      usdRate: Number(s?.usd_rate ?? 1.08),
      homeCountry: s?.home_country ?? "DE",
      homeVatRate: Number(homeVat),
      vatRates: Object.fromEntries((vat.data ?? []).map((v) => [v.country, Number(v.rate)])),
      shippingCountries: (s?.shipping_countries as string[] | undefined)?.length
        ? (s!.shipping_countries as string[])
        : (vat.data ?? []).map((v) => v.country),
      paymentMethods: s?.enabled_payment_methods ?? ["cash_on_delivery", "bank_transfer"],
      bankDetails: (s?.bank_details as { account_holder?: string; iban?: string; bic?: string }) ?? {},
      storeEmail: s?.store_email ?? null,
    },
    products: (prods.data ?? []).flatMap((p): CatalogProduct[] => {
      const t = pick(p.product_translations, locale);
      const variants = [...(p.product_variants ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((v) => ({
          id: v.id,
          sku: v.sku,
          colorKey: v.color_key,
          colorHex: v.color_hex,
          size: v.size,
          price: v.price_override ?? p.base_price,
          stock: v.stock_quantity,
          lowStockThreshold: v.low_stock_threshold,
        }));
      if (!variants.length || !t) return [];
      const images = [...(p.product_images ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((i) => ({ url: i.url, alt: ((i.alt as Record<string, string>)?.[locale] ?? t.name) as string }));
      return [
        {
          id: p.id,
          slug: p.slug,
          name: t.name,
          description: t.description ?? "",
          features: (t.features as string[]) ?? [],
          brand: p.brands ? { slug: p.brands.slug, name: p.brands.name } : null,
          categorySlug: p.category_id ? (slugById.get(p.category_id) ?? null) : null,
          rootCategorySlug: rootOf(p.category_id),
          price: Math.min(...variants.map((v) => v.price)),
          compareAt: p.compare_at_price,
          images,
          rating: Number(p.rating_avg),
          ratingCount: p.rating_count,
          badges: p.badges,
          specs: p.specs as Record<string, string | number>,
          model3d: p.model_3d_type,
          weightG: p.weight_g,
          featured: p.is_featured,
          soldCount: p.sold_count,
          createdAt: p.created_at,
          variants,
        },
      ];
    }),
  };
}

const cachedSupabase = unstable_cache(fetchFromSupabase, ["catalog-snapshot"], {
  tags: [CATALOG_TAG],
  revalidate: 300,
});

/** Full catalog for a locale. Cached with tag "catalog"; revalidate after admin edits/orders. */
export const getCatalog = cache(async (requested: Locale): Promise<CatalogSnapshot> => {
  const locale: Locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  // In-memory mode: data lives in this process — never put it in the shared on-disk cache.
  // `connection()` also opts these renders out of prerendering: in-memory data changes at runtime.
  if (dataSource() === "seed" || process.env.CART_DEV_MEMORY === "1") {
    try {
      await connection();
    } catch (e) {
      // Outside a request (unit tests, scripts) there is nothing to opt out of; during prerendering
      // Next throws a special error that must propagate.
      if (!(e instanceof Error && e.message.includes("outside a request scope"))) throw e;
    }
    return seedSnapshot(locale);
  }
  return cachedSupabase(locale);
});

/** Product slugs for generateStaticParams (no request APIs, so it is safe at build time). */
export async function getStaticProductSlugs(locale: Locale): Promise<string[]> {
  const snap = dataSource() === "seed" || process.env.CART_DEV_MEMORY === "1" ? await seedSnapshot(locale) : await cachedSupabase(locale);
  return snap.products.map((p) => p.slug);
}

export async function getProductBySlug(locale: Locale, slug: string) {
  const snap = await getCatalog(locale);
  return snap.products.find((p) => p.slug === slug) ?? null;
}
