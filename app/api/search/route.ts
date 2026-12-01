import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { getCatalog } from "@/lib/data/catalog";
import { parseFilters, runCatalogQuery } from "@/lib/catalog/query";

const schema = z.object({
  q: z.string().trim().min(2).max(80),
  locale: z.string().refine((l) => hasLocale(routing.locales, l)),
});

export async function GET(req: NextRequest) {
  const parsed = schema.safeParse({
    q: req.nextUrl.searchParams.get("q") ?? "",
    locale: req.nextUrl.searchParams.get("locale") ?? "en",
  });
  if (!parsed.success) return NextResponse.json({ total: 0, items: [] });
  const { q, locale } = parsed.data;
  const snap = await getCatalog(locale as (typeof routing.locales)[number]);
  const res = runCatalogQuery(snap.products, parseFilters({ q, sort: "featured" }), {
    categories: snap.categories,
    toDisplay: (c) => c / 100,
  });
  const catName = new Map(snap.categories.map((c) => [c.slug, c.name]));
  return NextResponse.json(
    {
      total: res.total,
      items: res.items.slice(0, 6).map((p) => ({
        slug: p.slug,
        name: p.name,
        brand: p.brand?.name ?? null,
        category: p.categorySlug ? catName.get(p.categorySlug) : null,
        price: p.price,
        image: p.images[0]?.url ?? null,
      })),
    },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
