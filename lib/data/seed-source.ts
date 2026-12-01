import "server-only";
/**
 * Read-only catalog built from supabase/seed-data — used when Supabase isn't configured
 * (local preview / design work). Same shape as the database source.
 */
import { products } from "@/supabase/seed-data/products";
import { memProducts } from "@/lib/admin/memory-db";
import { memBrands, memCategories, memReviews, memSettings } from "@/lib/admin/memory-store";
import { memorySold } from "@/lib/cart/store";
import type { Locale } from "@/lib/i18n/routing";
import type { CatalogSnapshot } from "@/lib/catalog/types";


export function seedSnapshot(locale: Locale): CatalogSnapshot {
  const cats = [...memCategories().values()].filter((c) => c.isActive);
  const parentOf = Object.fromEntries(cats.map((c) => [c.slug, c.parentSlug]));
  const root = (slug: string): string => (parentOf[slug] ? root(parentOf[slug]!) : slug);
  const brandList = [...memBrands().values()].filter((b) => b.isActive);
  const st = memSettings();
  const reviews = [...memReviews().values()];

  return {
    locale,
    brands: brandList.map((b) => ({ slug: b.slug, name: b.name })),
    categories: cats.map((c) => ({
      id: c.id,
      slug: c.slug,
      parentSlug: c.parentSlug,
      sortOrder: c.sortOrder,
      name: c.name[locale] || c.name.en,
      description: c.description[locale] || c.description.en || null,
      imageUrl: c.imageUrl,
      specSchema: c.specSchema,
    })),
    settings: {
      freeShippingThreshold: st.freeShippingThreshold,
      flatShippingRate: st.flatShippingRate,
      expressShippingRate: st.expressShippingRate,
      usdRate: st.usdRate,
      homeCountry: st.homeCountry,
      homeVatRate: st.vatRates[st.homeCountry] ?? 19,
      vatRates: st.vatRates,
      shippingCountries: Object.keys(st.vatRates),
      paymentMethods: st.paymentMethods,
      bankDetails: st.bankDetails,
      storeEmail: st.storeEmail,
    },
    products: [...memProducts().values()]
      .filter((p) => p.status === "active")
      .flatMap((p) => {
        const t = p.translations[locale].name ? p.translations[locale] : p.translations.en;
        const approved = reviews.filter((r) => r.productSlug === p.slug && r.isApproved);
        const rating = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;
        const brand = brandList.find((b) => b.slug === p.brandSlug);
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
          categorySlug: p.categorySlug && parentOf[p.categorySlug] !== undefined ? p.categorySlug : null,
          rootCategorySlug: p.categorySlug && parentOf[p.categorySlug] !== undefined ? root(p.categorySlug) : null,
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
