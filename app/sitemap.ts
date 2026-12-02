import type { MetadataRoute } from "next";
import { brand } from "@/lib/brand";
import { routing } from "@/lib/i18n/routing";
import { getCatalog } from "@/lib/data/catalog";

// Rendered on request (the catalog lives in the database; not available at build time).
export const dynamic = "force-dynamic";

/** All public pages in every locale, each with hreflang alternates. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const snap = await getCatalog("en").catch(() => null);
  const paths = [
    "", "/catalog", "/imprint", "/privacy", "/terms", "/withdrawal", "/cookies", "/shipping-returns",
    ...(snap?.categories ?? []).map((c) => `/catalog/${c.slug}`),
    ...(snap?.products ?? []).map((p) => `/product/${p.slug}`),
  ];
  return paths.map((path) => ({
    url: `${brand.url}/${routing.defaultLocale}${path}`,
    changeFrequency: path.startsWith("/product") ? "daily" : "weekly",
    priority: path === "" ? 1 : path.startsWith("/product") ? 0.8 : 0.6,
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${brand.url}/${l}${path}`])) },
  }));
}
