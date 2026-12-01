import { NextResponse, type NextRequest } from "next/server";
import { hasLocale } from "next-intl";
import { routing } from "@/lib/i18n/routing";
import { getProductBySlug } from "@/lib/data/catalog";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/products/[slug]">) {
  const { slug } = await ctx.params;
  const l = req.nextUrl.searchParams.get("locale") ?? "en";
  const locale = hasLocale(routing.locales, l) ? l : "en";
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const p = await getProductBySlug(locale, slug);
  if (!p) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(p, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" } });
}
