import "server-only";
import { cookies } from "next/headers";
import { getCatalog } from "@/lib/data/catalog";
import { getCurrency } from "@/lib/data/currency";
import { toDisplayAmount } from "@/lib/format/money";
import type { Locale } from "@/lib/i18n/routing";
import { parseFilters, runCatalogQuery, specFieldsFor } from "./query";

/** Everything the catalog page needs, computed on the server. */
export async function loadCatalogPage(locale: Locale, params: Record<string, string | string[] | undefined>, category?: string) {
  const [snap, currency, jar] = await Promise.all([getCatalog(locale), getCurrency(), cookies()]);
  const filters = parseFilters(params, category);
  const toDisplay = (cents: number) => toDisplayAmount(cents, currency, snap.settings.usdRate);
  const result = runCatalogQuery(snap.products, filters, { categories: snap.categories, toDisplay });
  const current = category ? snap.categories.find((c) => c.slug === category) ?? null : null;
  const view = jar.get("tl_view")?.value === "list" ? "list" : "grid";
  return {
    snap,
    filters,
    result,
    current,
    view: view as "grid" | "list",
    currencySymbol: currency === "USD" ? "$" : "€",
    specFields: specFieldsFor(snap.categories, category),
    categories: [...snap.categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ slug: c.slug, name: c.name, parentSlug: c.parentSlug })),
    items: result.items.map((p) => ({
      id: p.id, slug: p.slug, name: p.name, brand: p.brand, price: p.price, compareAt: p.compareAt, images: p.images,
      rating: p.rating, ratingCount: p.ratingCount, badges: p.badges, model3d: p.model3d, variants: p.variants,
      description: p.description,
    })),
  };
}
