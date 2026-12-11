import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import type { CatalogSnapshot } from "@/lib/catalog/types";
import { SectionHeading } from "./section-heading";

export async function BrandsSection({ snap }: { snap: CatalogSnapshot }) {
  const t = await getTranslations("home.brands");
  const brands = snap.brands
    .map((b) => ({ ...b, count: snap.products.filter((p) => p.brand?.slug === b.slug).length }))
    .sort((a, b) => b.count - a.count);
  return (
    <section aria-labelledby="home-brands" className="theme-foam bg-background py-16 text-foreground md:py-24">
      <div className="mx-auto max-w-[1440px] px-4 md:px-10">
        <SectionHeading id="home-brands" eyebrow={t("eyebrow")} title={t("title")} />
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          {brands.map((b) => (
            <li key={b.slug}>
              <Link
                href={{ pathname: "/catalog", query: { brand: b.slug } }}
                className="group flex h-full min-h-40 flex-col justify-between rounded-[16px] bg-abyss-950 p-4 sm:p-5 text-foam-50 transition-colors hover:bg-tide-600"
              >
                <span className="text-display text-[clamp(1.0625rem,2vw,1.875rem)] leading-[1.05] [overflow-wrap:normal] [hyphens:none] text-balance transition-colors group-hover:text-aqua-200">
                  {b.name}
                </span>
                <span className="mt-6 space-y-1">
                  <span className="block text-sm text-pebble-400 group-hover:text-foam-50">
                    {t.has(`tagline.${b.slug}`) ? t(`tagline.${b.slug}` as "tagline.ridgeway") : null}
                  </span>
                  <span className="block font-mono text-xs text-aqua-400">{t("products", { count: b.count })}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
