import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { getCatalog } from "@/lib/data/catalog";
import { getCurrency } from "@/lib/data/currency";
import { getHomeReviews } from "@/lib/data/reviews";
import { HeroScene } from "@/components/three/hero-scene";
import { UspStrip } from "@/components/home/usp-strip";
import { CategoryCards } from "@/components/home/category-cards";
import { ProductRail } from "@/components/home/product-rail";
import { BrandsSection } from "@/components/home/brands-section";
import { ReviewsSection } from "@/components/home/reviews-section";
import { FaqSection } from "@/components/home/faq-section";
import { NewsletterCta } from "@/components/home/newsletter-cta";
import type { Locale } from "@/lib/i18n/routing";

/**
 * Home: hero → trust strip → category cards → top sellers → brands → new arrivals →
 * reviews → FAQ → newsletter. Dark/light sections alternate for rhythm.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, th, snap, currency, reviews] = await Promise.all([
    getTranslations("home.placeholder"),
    getTranslations("home"),
    getCatalog(locale as Locale),
    getCurrency(),
    getHomeReviews(locale as Locale),
  ]);
  const inStockFirst = (a: { variants: { stock: number }[] }, b: { variants: { stock: number }[] }) =>
    Number(b.variants.some((v) => v.stock > 0)) - Number(a.variants.some((v) => v.stock > 0));
  const topSellers = [...snap.products].sort((a, b) => b.soldCount - a.soldCount || b.rating - a.rating).sort(inStockFirst).slice(0, 10);
  const newArrivals = [...snap.products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);

  return (
    <main>
      <section className="grain relative -mt-16 flex min-h-[86svh] flex-col justify-center overflow-hidden px-4 pt-28 pb-12 md:-mt-20 md:px-10">
        <div className="pointer-events-none absolute -right-40 -bottom-40 size-[40rem] rounded-full bg-aqua-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative z-10 mx-auto grid w-full max-w-[1440px] items-center gap-6 md:grid-cols-[1fr_1fr] xl:grid-cols-[1.05fr_1fr]">
          <div className="space-y-8">
            <p className="font-mono text-xs tracking-[0.3em] text-pebble-400 uppercase">{t("eyebrow")}</p>
            <h1 className="text-display max-w-5xl bg-gradient-to-br from-foam-50 via-aqua-200 to-aqua-400 bg-clip-text pt-[0.12em] text-[clamp(2.5rem,7.5vw,6.75rem)] text-transparent md:text-[clamp(2.5rem,5.6vw,6.5rem)]">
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
          <div className="hidden aspect-square w-full md:block md:max-h-[70svh] md:self-center">
            <HeroScene />
          </div>
        </div>
      </section>

      <UspStrip freeShippingThreshold={snap.settings.freeShippingThreshold} currency={currency} usdRate={snap.settings.usdRate} />
      <CategoryCards snap={snap} />
      <ProductRail
        id="home-bestsellers"
        eyebrow={th("bestsellers.eyebrow")}
        title={th("bestsellers.title")}
        products={topSellers}
        link={{ href: "/catalog", label: th("featured.cta") }}
      />
      <BrandsSection snap={snap} />
      <ProductRail
        id="home-new"
        eyebrow={th("newArrivals.eyebrow")}
        title={th("newArrivals.title")}
        products={newArrivals}
        link={{ href: { pathname: "/catalog", query: { sort: "newest" } }, label: th("featured.cta") }}
      />
      <ReviewsSection reviews={reviews.items} total={reviews.total} average={reviews.average} />
      <FaqSection />
      <NewsletterCta />
    </main>
  );
}
