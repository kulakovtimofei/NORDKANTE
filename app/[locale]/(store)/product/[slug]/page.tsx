import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight } from "lucide-react";
import { getCatalog, getProductBySlug } from "@/lib/data/catalog";
import { Link } from "@/lib/i18n/navigation";
import { routing, type Locale } from "@/lib/i18n/routing";
import { formatNumber } from "@/lib/format/money";
import { ProductBuyBox } from "@/components/product/buy-box";

/**
 * Interim product page (Phase 4). The full cinematic page — gallery, 3D viewer, reviews,
 * JSON-LD, live stock — replaces this in Phase 6.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const p = await getProductBySlug(locale as Locale, slug);
  if (!p) return {};
  return {
    title: p.name,
    description: p.description.slice(0, 155),
    alternates: { canonical: `/${locale}/product/${slug}`, languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/product/${slug}`])) },
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [p, snap, t, tc, tn] = await Promise.all([
    getProductBySlug(locale as Locale, slug),
    getCatalog(locale as Locale),
    getTranslations("product"),
    getTranslations("catalog"),
    getTranslations("nav"),
  ]);
  if (!p) notFound();
  const cat = snap.categories.find((c) => c.slug === p.categorySlug);
  const specEntries = Object.entries(p.specs);
  const fmt = (k: string, v: string | number) => {
    if (tc.has(`specValues.${k}.${v}`)) return tc(`specValues.${k}.${v}` as "specValues.action.fast");
    return typeof v === "number" ? formatNumber(v, locale) : v;
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-6 pb-20 md:px-8">
      <nav aria-label={tc("breadcrumb")} className="mb-6">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-pebble-400">
          <li><Link href="/" className="hover:text-aqua-400">{tn("home")}</Link></li>
          <li className="flex items-center gap-1"><ChevronRight className="size-3" aria-hidden="true" /><Link href="/catalog" className="hover:text-aqua-400">{tc("title")}</Link></li>
          {cat && (
            <li className="flex items-center gap-1"><ChevronRight className="size-3" aria-hidden="true" /><Link href={`/catalog/${cat.slug}`} className="hover:text-aqua-400">{cat.name}</Link></li>
          )}
        </ol>
      </nav>
      <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
        <div className="relative aspect-square overflow-hidden rounded-[16px] bg-deep-800 lg:aspect-[4/3]">
          {p.images[0] && <Image src={p.images[0].url} alt={p.images[0].alt} fill priority sizes="(min-width:1024px) 60vw, 100vw" className="object-cover" />}
        </div>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <ProductBuyBox product={p} />
        </div>
      </div>

      <div className="mt-16 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-2xl uppercase">{t("features")}</h2>
          <p className="mt-4 text-pebble-400">{p.description}</p>
          <ul className="mt-6 space-y-3">
            {p.features.map((f) => (
              <li key={f} className="flex gap-3"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua-400" aria-hidden="true" />{f}</li>
            ))}
          </ul>
        </section>
        {specEntries.length > 0 && (
          <section>
            <h2 className="font-display text-2xl uppercase">{t("specifications")}</h2>
            <dl className="mt-4 divide-y divide-border rounded-[16px] border border-border">
              {specEntries.map(([k, v]) => (
                <div key={k} className="grid grid-cols-2 gap-4 px-4 py-3 text-sm">
                  <dt className="text-pebble-400">{tc.has(`specs.${k}`) ? tc(`specs.${k}` as "specs.action") : k}</dt>
                  <dd className="font-mono">{fmt(k, v)}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
      <p className="mt-12 rounded-[16px] border border-dashed border-border p-4 text-center text-sm text-pebble-400">{t("interimNote")}</p>
    </main>
  );
}
