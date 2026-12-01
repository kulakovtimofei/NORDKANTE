import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import type { Locale } from "@/lib/i18n/routing";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { reviews as seedReviews } from "@/supabase/seed-data/community";
import { products as seedProducts } from "@/supabase/seed-data/products";

export type HomeReview = {
  productSlug?: string;
  id: string;
  author: string;
  rating: number;
  title: string | null;
  body: string;
  locale: string;
  createdAt: string;
  product: { slug: string; name: string } | null;
};

export const REVIEWS_TAG = "reviews";

function fromSeed(locale: Locale): HomeReview[] {
  const DAY = 86_400_000;
  const now = Math.floor(Date.now() / DAY) * DAY;
  return seedReviews
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => r.approved !== false)
    .map(({ r, i }) => {
      const p = seedProducts.find((x) => x.slug === r.product);
      return {
        id: `seed-${i}`,
        author: r.author,
        rating: r.rating,
        title: r.title,
        body: r.body,
        locale: r.locale,
        createdAt: new Date(now - r.daysAgo * DAY).toISOString(),
        product: p ? { slug: p.slug, name: p.copy[locale][0] } : null,
        productSlug: r.product,
      };
    });
}

async function fromSupabase(locale: Locale): Promise<HomeReview[]> {
  const env = getSupabaseEnv()!;
  const sb = createClient<Database>(env.url, env.anonKey, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("reviews")
    .select("id, author_name, rating, title, body, locale, created_at, products(slug, product_translations(locale, name))")
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    if (error.code === "PGRST205") return fromSeed(locale);
    throw new Error(`reviews fetch failed: ${error.message}`);
  }
  return (data ?? []).map((r) => {
    const tr = r.products?.product_translations ?? [];
    const name = (tr.find((t) => t.locale === locale) ?? tr.find((t) => t.locale === "en"))?.name;
    return {
      id: r.id,
      author: r.author_name,
      rating: r.rating,
      title: r.title,
      body: r.body,
      locale: r.locale,
      createdAt: r.created_at,
      product: r.products && name ? { slug: r.products.slug, name } : null,
      productSlug: r.products?.slug,
    };
  });
}

const cached = unstable_cache(fromSupabase, ["home-reviews"], { tags: [REVIEWS_TAG], revalidate: 600 });

/** Approved reviews, the visitor's language first, then newest. */
export async function getHomeReviews(locale: Locale, limit = 9) {
  const all = getSupabaseEnv() ? await cached(locale) : fromSeed(locale);
  const sorted = [...all].sort(
    (a, b) => Number(b.locale === locale) - Number(a.locale === locale) || b.createdAt.localeCompare(a.createdAt),
  );
  const avg = all.length ? all.reduce((s, r) => s + r.rating, 0) / all.length : 0;
  return { items: sorted.slice(0, limit), total: all.length, average: Math.round(avg * 10) / 10 };
}

/** All approved reviews for one product (newest first) + star breakdown. */
export async function getProductReviews(locale: Locale, slug: string) {
  const all = getSupabaseEnv() ? await cached(locale) : fromSeed(locale);
  const items = all.filter((r) => r.productSlug === slug).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({ stars, count: items.filter((r) => r.rating === stars).length }));
  const average = items.length ? Math.round((items.reduce((s, r) => s + r.rating, 0) / items.length) * 10) / 10 : 0;
  return { items, breakdown, average, total: items.length };
}
