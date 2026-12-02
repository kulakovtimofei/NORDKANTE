import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import type { CatalogSnapshot } from "@/lib/catalog/types";
import { SectionHeading } from "./section-heading";
import { BlueprintCanvas, CategoryBlueprint } from "./category-blueprint";

const BLUEPRINTS = new Set(["rods", "reels", "lures", "tackle", "tents", "sleeping-bags", "camp-kitchen", "lighting", "backpacks", "trail-gear", "jackets", "base-layers"]);

/** Category navigation: one card per sub-category, grouped visually by their parent. */
export async function CategoryCards({ snap }: { snap: CatalogSnapshot }) {
  const t = await getTranslations("home.categories");
  const roots = snap.categories.filter((c) => !c.parentSlug).sort((a, b) => a.sortOrder - b.sortOrder);
  const cards = roots.flatMap((r) =>
    snap.categories
      .filter((c) => c.parentSlug === r.slug)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ ...c, parent: r.name, count: snap.products.filter((p) => p.categorySlug === c.slug).length })),
  );
  return (
    <section aria-labelledby="home-categories" className="theme-foam relative bg-background py-16 text-foreground md:py-24">
      <BlueprintCanvas className="pointer-events-none absolute inset-0 z-[1]" />
      <div className="mx-auto max-w-[1440px] px-4 md:px-10">
        <SectionHeading id="home-categories" title={t("title")} subtitle={t("subtitle")} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-6">
          {cards.map((c, i) => (
            <li key={c.slug}>
              <Link
                href={`/catalog/${c.slug}`}
                className="group block overflow-hidden rounded-[16px] bg-card shadow-sm ring-1 ring-border transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[5/4] overflow-hidden">
                  {BLUEPRINTS.has(c.slug) ? (
                    <CategoryBlueprint slug={c.slug} index={i} />
                  ) : c.imageUrl && (
                    <Image src={c.imageUrl} alt="" fill sizes="(min-width:1280px) 16vw, (min-width:640px) 30vw, 48vw" className="object-cover transition-transform duration-500 group-hover:scale-110" />
                  )}
                  <ArrowUpRight className="absolute top-3 right-3 z-[2] size-5 text-aqua-400 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                </div>
                <div className="p-3 sm:p-4">
                  <p className="text-[11px] tracking-[0.15em] text-muted-foreground uppercase">{c.parent}</p>
                  <p className="font-display text-lg leading-tight uppercase sm:text-xl">{c.name}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{t("count", { count: c.count })}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
