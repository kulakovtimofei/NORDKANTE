import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { loadCatalogPage } from "@/lib/catalog/page-data";
import { getCatalog } from "@/lib/data/catalog";
import { routing, type Locale } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/catalog/[category]">): Promise<Metadata> {
  const { locale, category } = await params;
  const snap = await getCatalog(locale as Locale);
  const c = snap.categories.find((x) => x.slug === category);
  if (!c) return {};
  return {
    title: c.name,
    description: c.description ?? undefined,
    alternates: {
      canonical: `/${locale}/catalog/${category}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/catalog/${category}`])),
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps<"/[locale]/catalog/[category]">) {
  const { locale, category } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  const d = await loadCatalogPage(locale as Locale, await searchParams, category);
  if (!d.current) notFound();
  const parent = d.current.parentSlug ? d.snap.categories.find((c) => c.slug === d.current!.parentSlug) : null;
  const crumbs = [{ href: "/catalog", label: t("title") }, ...(parent ? [{ href: `/catalog/${parent.slug}`, label: parent.name }] : [])];
  return (
    <main className="pb-24 lg:pb-16">
      <CatalogHero title={d.current.name} description={d.current.description} crumbs={crumbs} image={d.current.imageUrl} />
      <CatalogView
        key={category}
        items={d.items}
        total={d.result.total}
        hasMore={d.result.hasMore}
        facets={d.result.facets}
        filters={d.filters}
        categories={d.categories}
        specFields={d.specFields}
        brands={d.snap.brands}
        basePath={`/catalog/${category}`}
        currencySymbol={d.currencySymbol}
        initialView={d.view}
      />
    </main>
  );
}
