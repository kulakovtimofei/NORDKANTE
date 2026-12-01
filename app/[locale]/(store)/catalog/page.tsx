import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CatalogView } from "@/components/catalog/catalog-view";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { loadCatalogPage } from "@/lib/catalog/page-data";
import type { Locale } from "@/lib/i18n/routing";
import { routing } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/catalog">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return {
    title: t("catalog"),
    description: t("catalogDescription"),
    alternates: { canonical: `/${locale}/catalog`, languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/catalog`])) },
  };
}

export default async function CatalogPage({ params, searchParams }: PageProps<"/[locale]/catalog">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("catalog");
  const d = await loadCatalogPage(locale as Locale, await searchParams);
  return (
    <main className="pb-24 lg:pb-16">
      <CatalogHero title={t("title")} crumbs={[]} />
      <CatalogView
        key="all"
        items={d.items}
        total={d.result.total}
        hasMore={d.result.hasMore}
        facets={d.result.facets}
        filters={d.filters}
        categories={d.categories}
        specFields={d.specFields}
        brands={d.snap.brands}
        basePath="/catalog"
        currencySymbol={d.currencySymbol}
        initialView={d.view}
      />
    </main>
  );
}
