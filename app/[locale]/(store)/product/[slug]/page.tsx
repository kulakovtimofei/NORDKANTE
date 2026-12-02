import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight, Feather, Leaf, ShieldCheck, Wrench } from "lucide-react";
import { getCatalog, getProductBySlug, getStaticProductSlugs } from "@/lib/data/catalog";
import { getProductReviews } from "@/lib/data/reviews";
import { getQuestions } from "@/lib/data/questions";
import { Link } from "@/lib/i18n/navigation";
import { routing, type Locale } from "@/lib/i18n/routing";
import { brand } from "@/lib/brand";
import { ProductDetail } from "@/components/product/product-detail";
import { CompleteSetup } from "@/components/product/complete-setup";
import { ProductReviews } from "@/components/product/product-reviews";
import { RecentlyViewed } from "@/components/product/recently-viewed";
import { ProductRail } from "@/components/home/product-rail";
import { productStock } from "@/lib/catalog/types";

/** Prerender every product at build time; new products render on first request and are then cached. */
export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const slugs = await getStaticProductSlugs(params.locale as Locale).catch(() => []);
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProductBySlug(locale as Locale, slug);
  if (!p) return {};
  const description = p.description.slice(0, 155);
  const image = p.images[0]?.url;
  return {
    title: p.name,
    description,
    alternates: {
      canonical: `/${locale}/product/${slug}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/product/${slug}`])),
    },
    openGraph: { type: "website", title: p.name, description, url: `/${locale}/product/${slug}`, images: image ? [{ url: image, alt: p.name }] : undefined, locale },
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, snap, tc, tn, t, reviews] = await Promise.all([
    getProductBySlug(locale as Locale, slug),
    getCatalog(locale as Locale),
    getTranslations("catalog"),
    getTranslations("nav"),
    getTranslations("product"),
    getProductReviews(locale as Locale, slug),
  ]);
  if (!p) notFound();
  const questions = await getQuestions(p.id);
  const cat = snap.categories.find((c) => c.slug === p.categorySlug);
  const parent = cat?.parentSlug ? snap.categories.find((c) => c.slug === cat.parentSlug) : null;

  // Translated spec labels/values passed to the client component
  const specLabels: Record<string, string> = {};
  for (const [k, v] of Object.entries(p.specs)) {
    if (tc.has(`specs.${k}`)) specLabels[k] = tc(`specs.${k}` as "specs.action");
    if (tc.has(`specValues.${k}.${v}`)) specLabels[`${k}.${v}`] = tc(`specValues.${k}.${v}` as "specValues.action.fast");
  }

  const related = snap.products.filter((x) => x.slug !== p.slug && x.categorySlug === p.categorySlug).concat(
    snap.products.filter((x) => x.slug !== p.slug && x.rootCategorySlug === p.rootCategorySlug && x.categorySlug !== p.categorySlug),
  ).slice(0, 10);
  const setupExtras = snap.products
    .filter((x) => x.rootCategorySlug === p.rootCategorySlug && x.categorySlug !== p.categorySlug && productStock(x).total > 0)
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 2)
    .map((x) => ({ slug: x.slug, name: x.name, price: x.price, image: x.images[0]?.url ?? null, variantId: (x.variants.find((v) => v.stock > 0) ?? x.variants[0]).id }));

  const stock = productStock(p);
  const abs = (u: string) => (u.startsWith("http") ? u : `${brand.url}${u}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.description,
    image: p.images.map((i) => abs(i.url)),
    sku: p.variants[0]?.sku,
    brand: p.brand ? { "@type": "Brand", name: p.brand.name } : undefined,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "EUR",
      lowPrice: (Math.min(...p.variants.map((v) => v.price)) / 100).toFixed(2),
      highPrice: (Math.max(...p.variants.map((v) => v.price)) / 100).toFixed(2),
      offerCount: p.variants.length,
      availability: stock.total > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${brand.url}/${locale}/product/${p.slug}`,
    },
    aggregateRating: reviews.total
      ? { "@type": "AggregateRating", ratingValue: reviews.average, reviewCount: reviews.total, bestRating: 5, worstRating: 1 }
      : undefined,
    review: reviews.items.slice(0, 5).map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.author },
      datePublished: r.createdAt.slice(0, 10),
      reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
      name: r.title ?? undefined,
      reviewBody: r.body,
    })),
  };

  const featureIcons = [Feather, ShieldCheck, Wrench, Leaf];

  return (
    <main className="mx-auto max-w-[1440px] space-y-16 px-4 pt-6 pb-24 md:px-10 md:space-y-24">
      <nav aria-label={tc("breadcrumb")}>
        <ol className="flex flex-wrap items-center gap-1 text-xs text-pebble-400">
          <li><Link href="/" className="hover:text-aqua-400">{tn("home")}</Link></li>
          <li className="flex items-center gap-1"><ChevronRight className="size-3" aria-hidden="true" /><Link href="/catalog" className="hover:text-aqua-400">{tc("title")}</Link></li>
          {parent && <li className="flex items-center gap-1"><ChevronRight className="size-3" aria-hidden="true" /><Link href={`/catalog/${parent.slug}`} className="hover:text-aqua-400">{parent.name}</Link></li>}
          {cat && <li className="flex items-center gap-1"><ChevronRight className="size-3" aria-hidden="true" /><Link href={`/catalog/${cat.slug}`} className="hover:text-aqua-400">{cat.name}</Link></li>}
        </ol>
      </nav>

      <div className="-mt-10 md:-mt-16">
        <ProductDetail product={p} specLabels={specLabels} />
      </div>

      {p.features.length > 0 && (
        <section aria-labelledby="features-title">
          <h2 id="features-title" className="font-display text-3xl uppercase">{t("keyFeatures")}</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.features.map((f, i) => {
              const Icon = featureIcons[i % featureIcons.length];
              return (
                <li key={f} className="rounded-[16px] border border-border bg-card p-6">
                  <Icon className="size-7 text-aqua-400" aria-hidden="true" />
                  <p className="mt-4 text-lg font-semibold">{f}</p>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <CompleteSetup main={{ slug: p.slug, name: p.name, price: p.price, image: p.images[0]?.url ?? null, variantId: (p.variants.find((v) => v.stock > 0) ?? p.variants[0]).id }} extras={setupExtras} />

      <ProductReviews items={reviews.items} breakdown={reviews.breakdown} average={reviews.average} total={reviews.total} />

      <section aria-labelledby="qa-title">
        <h2 id="qa-title" className="font-display text-3xl uppercase">{t("qa.title")}</h2>
        {questions.length ? (
          <ul className="mt-6 space-y-4">
            {questions.map((q) => (
              <li key={q.id} className="rounded-[16px] border border-border p-5" lang={q.locale}>
                <p className="font-semibold">{q.body}</p>
                {q.answer && <p className="mt-2 border-l-2 border-aqua-400 pl-3 text-sm text-pebble-400">{q.answer}</p>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-pebble-400">
            {t("qa.empty")} <Link href="/login" className="text-aqua-400 underline underline-offset-4">{t("reviews.login")}</Link>
          </p>
        )}
      </section>

      {related.length > 0 && (
        <div className="-mx-4 md:-mx-10">
          <ProductRail id="related" eyebrow={cat?.name ?? ""} title={t("related")} products={related} link={{ href: `/catalog/${p.categorySlug ?? ""}`, label: tc("title") }} />
        </div>
      )}

      <RecentlyViewed current={p.slug} />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </main>
  );
}
