import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCatalog } from "@/lib/data/catalog";
import { getCurrency } from "@/lib/data/currency";
import { getHomeReviews } from "@/lib/data/reviews";
import { HeroSlider, type HeroSlide } from "@/components/home/hero-slider";
import { discountPercent, type CatalogProduct } from "@/lib/catalog/types";
import { UspStrip } from "@/components/home/usp-strip";
import { CategoryCards } from "@/components/home/category-cards";
import { ProductRail } from "@/components/home/product-rail";
import { BrandsSection } from "@/components/home/brands-section";
import { ReviewsSection } from "@/components/home/reviews-section";
import { FaqSection } from "@/components/home/faq-section";
import { NewsletterCta } from "@/components/home/newsletter-cta";
import { GearInFocus } from "@/components/home/gear-in-focus";
import { BundlesSection } from "@/components/home/bundles-section";
import { BrandStory } from "@/components/home/brand-story";
import { FieldJournal } from "@/components/home/field-journal";
import { getBundles } from "@/lib/marketing/bundles";
import type { Locale } from "@/lib/i18n/routing";

/**
 * Home: hero → trust strip → category cards → top sellers → brands → new arrivals →
 * gear in focus (after top sellers) → bundles (after new arrivals) → reviews → story → journal → FAQ → newsletter. Dark/light sections alternate for rhythm.
 */
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [th, snap, currency, reviews, bundles] = await Promise.all([
    getTranslations("home"),
    getCatalog(locale as Locale),
    getCurrency(),
    getHomeReviews(locale as Locale),
    getBundles(locale as Locale),
  ]);
  const inStockFirst = (a: { variants: { stock: number }[] }, b: { variants: { stock: number }[] }) =>
    Number(b.variants.some((v) => v.stock > 0)) - Number(a.variants.some((v) => v.stock > 0));
  const topSellers = [...snap.products].sort((a, b) => b.soldCount - a.soldCount || b.rating - a.rating).sort(inStockFirst).slice(0, 10);
  const bySlug = (slug: string) => snap.products.find((p) => p.slug === slug) ?? null;
  const bestSale = [...snap.products].sort((a, b) => discountPercent(b.price, b.compareAt) - discountPercent(a.price, a.compareAt))[0] ?? null;
  const card = (p: CatalogProduct | null) =>
    p ? { slug: p.slug, name: p.name, brand: p.brand?.name ?? null, price: p.price, compareAt: p.compareAt, image: p.images[0]?.url ?? null } : null;
  const heroSlides: HeroSlide[] = [
    { key: "s0", href: "/catalog/fishing", secondaryHref: "/catalog", product: card(bySlug("silverfin-stillwater-spin-270")),
      background: "radial-gradient(80% 70% at 70% 60%, #145a5e 0%, #0c2a30 45%, #061619 100%)" },
    { key: "s1", href: "/catalog/camping", secondaryHref: "/catalog/tents", product: card(bySlug("northpine-summit-2")),
      background: "radial-gradient(70% 60% at 72% 70%, #3a2a2a 0%, #1a1d2e 40%, #070b18 100%)" },
    { key: "s2", href: "/catalog/hiking", secondaryHref: "/catalog/backpacks", product: card(bySlug("ridgeway-ascent-45")),
      background: "linear-gradient(180deg, #0c2a30 0%, #1d4a42 55%, #b97b5f 100%)" },
    { key: "s3", href: { pathname: "/catalog", query: { sale: "1" } }, secondaryHref: "/catalog", product: card(bestSale),
      background: "radial-gradient(60% 60% at 70% 50%, #6fd3c8 0%, #145a5e 40%, #061619 100%)" },
  ];
  const focus = bySlug("silverfin-stillwater-spin-270") ?? snap.products.find((p) => p.featured) ?? null;
  const img = (slug: string) => bySlug(slug)?.images[0]?.url ?? null;
  const newArrivals = [...snap.products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);

  return (
    <main>
      <HeroSlider slides={heroSlides} />

      <UspStrip freeShippingThreshold={snap.settings.freeShippingThreshold} currency={currency} usdRate={snap.settings.usdRate} />
      <CategoryCards snap={snap} />
      <ProductRail
        id="home-bestsellers"
        eyebrow={th("bestsellers.eyebrow")}
        title={th("bestsellers.title")}
        products={topSellers}
        link={{ href: "/catalog", label: th("featured.cta") }}
      />
      {focus && <GearInFocus product={focus} />}
      <BrandsSection snap={snap} />
      <ProductRail
        id="home-new"
        eyebrow={th("newArrivals.eyebrow")}
        title={th("newArrivals.title")}
        products={newArrivals}
        link={{ href: { pathname: "/catalog", query: { sort: "newest" } }, label: th("featured.cta") }}
      />
      <BundlesSection bundles={bundles} />
      <ReviewsSection reviews={reviews.items} total={reviews.total} average={reviews.average} />
      <BrandStory image={img("northpine-basecamp-4")} />
      <FieldJournal images={[img("silverfin-stillwater-spin-270"), img("ridgeway-solo-ul-1"), img("coldwater-carp-classic-360")]} />
      <FaqSection />
      <NewsletterCta />
    </main>
  );
}
