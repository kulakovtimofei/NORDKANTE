import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCatalog } from "@/lib/data/catalog";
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
  const [th, snap, reviews, bundles] = await Promise.all([
    getTranslations("home"),
    getCatalog(locale as Locale),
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
      photo: { position: "50% 55%", grade: "linear-gradient(180deg, rgba(6,22,25,0.05) 0%, rgba(6,22,25,0.45) 100%)" } },
    { key: "s1", href: "/catalog/camping", secondaryHref: "/catalog/tents", product: card(bySlug("northpine-summit-2")),
      photo: { position: "35% 50%", grade: "linear-gradient(180deg, rgba(7,11,24,0.55) 0%, rgba(7,11,24,0.5) 100%)", filter: "saturate(0.55) brightness(0.8) hue-rotate(-10deg)" } },
    { key: "s2", href: "/catalog/hiking", secondaryHref: "/catalog/backpacks", product: card(bySlug("ridgeway-ascent-45")),
      photo: { position: "55% 30%", grade: "linear-gradient(180deg, rgba(6,22,25,0) 0%, rgba(6,22,25,0.5) 100%)" } },
    { key: "s3", href: { pathname: "/catalog", query: { sale: "1" } }, secondaryHref: "/catalog", product: card(bestSale),
      photo: { position: "60% 70%", grade: "linear-gradient(180deg, rgba(20,90,94,0.3) 0%, rgba(6,22,25,0.6) 100%)", filter: "saturate(0.8)" } },
  ];
  // Gear in focus: the hero rod + popular products with a 3D model, one per model type.
  const focus: CatalogProduct[] = [];
  for (const p of [bySlug("silverfin-stillwater-spin-270"), ...topSellers, ...snap.products]) {
    if (p && p.model3d !== "none" && !focus.some((f) => f.id === p.id || f.model3d === p.model3d)) focus.push(p);
    if (focus.length === 4) break;
  }
  const img = (slug: string) => bySlug(slug)?.images[0]?.url ?? null;
  const newArrivals = [...snap.products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);

  return (
    <main>
      <ScrollReveal />
      <HeroSlider slides={heroSlides} />

      <UspStrip freeShippingThreshold={snap.settings.freeShippingThreshold} />
      <CategoryCards snap={snap} />
      <ProductRail
        id="home-bestsellers"
        eyebrow={th("bestsellers.eyebrow")}
        title={th("bestsellers.title")}
        products={topSellers}
        background="/images/home/dock.webp"
        link={{ href: "/catalog", label: th("featured.cta") }}
      />
      {focus.length > 0 && <GearInFocus products={focus} />}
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
