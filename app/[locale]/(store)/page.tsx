import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { getCatalog } from "@/lib/data/catalog";
import { ProductCard } from "@/components/catalog/product-card";
import { HeroScene } from "@/components/three/hero-scene";
import type { Locale } from "@/lib/i18n/routing";

/** Interim home — the cinematic hero (Phase 5) and remaining sections (Phase 11) replace this. */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, tf, snap] = await Promise.all([
    getTranslations("home.placeholder"),
    getTranslations("home.featured"),
    getCatalog(locale as Locale),
  ]);
  const featured = snap.products.filter((p) => p.featured).slice(0, 8);

  return (
    <main>
      <section className="grain relative -mt-16 flex min-h-[88svh] flex-col justify-center overflow-hidden px-4 pt-28 pb-16 md:-mt-20 md:px-10">
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[40rem] rounded-full bg-aqua-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-6 md:grid-cols-[1fr_1fr] xl:grid-cols-[1.05fr_1fr]">
          <div className="space-y-8">
          <p className="font-mono text-xs tracking-[0.3em] text-pebble-400 uppercase">{t("eyebrow")}</p>
          <h1 className="text-display max-w-5xl bg-gradient-to-br pt-[0.12em] from-foam-50 via-aqua-200 to-aqua-400 bg-clip-text text-[clamp(2.5rem,7.5vw,6.75rem)] text-transparent md:text-[clamp(2.5rem,5.6vw,6.5rem)]">
            {t("title")}
          </h1>
          <p className="max-w-xl text-lg text-pebble-400">{t("subtitle")}</p>
          <div className="flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/catalog">{t("primaryCta")}</Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link href={{ pathname: "/catalog", query: { sale: "1" } }}>{t("secondaryCta")}</Link>
            </Button>
          </div>
          </div>
          <div className="hidden aspect-square w-full md:block md:max-h-[72svh] md:self-center">
            <HeroScene />
          </div>
        </div>
      </section>

      <section className="theme-foam bg-background py-16 text-foreground md:py-24">
        <div className="mx-auto max-w-[1440px] px-4 md:px-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-display text-[clamp(2rem,5vw,4rem)]">{tf("title")}</h2>
            <Link href="/catalog" className="inline-flex items-center gap-2 font-semibold hover:text-tide-600">
              {tf("cta")} <ArrowRight className="size-4" />
            </Link>
          </div>
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {featured.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
