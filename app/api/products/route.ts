import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { getCatalog } from "@/lib/data/catalog";

const slugs = z.array(z.string().regex(/^[a-z0-9-]{1,120}$/)).max(12);

/** Card data for a list of slugs (recently viewed). */
export async function GET(req: NextRequest) {
  const l = req.nextUrl.searchParams.get("locale") ?? "en";
  const locale = hasLocale(routing.locales, l) ? l : "en";
  const parsed = slugs.safeParse((req.nextUrl.searchParams.get("slugs") ?? "").split(",").filter(Boolean));
  if (!parsed.success) return NextResponse.json([], { status: 400 });
  const snap = await getCatalog(locale);
  const items = parsed.data
    .map((s) => snap.products.find((p) => p.slug === s))
    .filter((p) => !!p)
    .map((p) => ({
      id: p.id, slug: p.slug, name: p.name, brand: p.brand, price: p.price, compareAt: p.compareAt, images: p.images,
      rating: p.rating, ratingCount: p.ratingCount, badges: p.badges, model3d: p.model3d, variants: p.variants, description: "",
    }));
  return NextResponse.json(items, { headers: { "Cache-Control": "public, s-maxage=30" } });
}
