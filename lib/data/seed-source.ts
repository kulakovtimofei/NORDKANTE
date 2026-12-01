import "server-only";
/**
 * Read-only catalog built from supabase/seed-data — used when Supabase isn't configured
 * (local preview / design work). Same shape as the database source.
 */
import { createHash } from "node:crypto";
import { brands, categories, vatRates } from "@/supabase/seed-data/catalog";
import { products } from "@/supabase/seed-data/products";
import { reviews } from "@/supabase/seed-data/community";
import { memProducts } from "@/lib/admin/memory-db";
import { memorySold } from "@/lib/cart/store";
import type { Locale } from "@/lib/i18n/routing";
import type { CatalogSnapshot } from "@/lib/catalog/types";

const uuid = (key: string) => {
  const h = createHash("md5").update(key).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

export function seedSnapshot(locale: Locale): CatalogSnapshot {
  const parentOf = Object.fromEntries(categories.map((c) => [c.slug, c.parent ?? null]));
  const root = (slug: string): string => (parentOf[slug] ? root(parentOf[slug]!) : slug);

  return {
    locale,
    brands: brands.map((b) => ({ slug: b.slug, name: b.name })),
    categories: categories.map((c) => ({
      id: uuid(`category:${c.slug}`),
      slug: c.slug,
      parentSlug: c.parent ?? null,
      sortOrder: c.sort,
      name: c.name[locale],
      description: c.description?.[locale] ?? null,
      imageUrl: `/images/categories/${c.slug}.svg`,
      specSchema: c.specSchema ?? [],
    })),
    settings: {
      freeShippingThreshold: 10000,
      flatShippingRate: 590,
      expressShippingRate: 1290,
      usdRate: 1.08,
      homeCountry: "DE",
      homeVatRate: vatRates.DE,
      vatRates,
      shippingCountries: Object.keys(vatRates),
      paymentMethods: ["cash_on_delivery", "bank_transfer"],
      bankDetails: { account_holder: "NORDKANTE Outdoor GmbH (placeholder)", iban: "DE00 0000 0000 0000 0000 00", bic: "XXXXDEXXXXX" },
      storeEmail: "hello@nordkante.example",
    },
    products: [...memProducts().values()]
      .filter((p) => p.status === "active")
      .flatMap((p) => {
        const t = p.translations[locale].name ? p.translations[locale] : p.translations.en;
        const approved = reviews.filter((r) => r.product === p.slug && r.approved !== false);
        const rating = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;
        const brand = brands.find((b) => b.slug === p.brandSlug);
        const variants = p.variants
          .filter((v) => v.active)
          .map((v) => ({
            id: v.id!,
            sku: v.sku,
            colorKey: v.colorKey,
            colorHex: v.colorHex,
            size: v.size,
            price: v.priceOverride ?? p.basePrice,
            stock: Math.max(0, v.stock - (memorySold.get(v.id!) ?? 0)),
            lowStockThreshold: v.lowStockThreshold,
          }));
        if (!variants.length) return [];
        const seed = products.find((x) => x.slug === p.slug);
        return [{
          id: p.id,
          slug: p.slug,
          name: t.name,
          description: t.description,
          features: t.features,
          brand: brand ? { slug: brand.slug, name: brand.name } : null,
          categorySlug: p.categorySlug,
          rootCategorySlug: p.categorySlug ? root(p.categorySlug) : null,
          price: Math.min(...variants.map((v) => v.price)),
          compareAt: p.compareAt,
          images: p.images.map((i) => ({ url: i.url, alt: i.alt[locale] || t.name })),
          rating: Math.round(rating * 100) / 100,
          ratingCount: approved.length,
          badges: p.badges,
          specs: p.specs,
          model3d: p.model3d,
          weightG: p.weightG,
          featured: p.featured,
          soldCount: approved.length * 7 + (p.badges.includes("bestseller") ? 50 : 0) + (seed ? 0 : 0),
          createdAt: p.createdAt,
          variants,
        }];
      }),
  };
}
