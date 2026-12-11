import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/catalog/product-card";
import type { CatalogProduct } from "@/lib/catalog/types";
import { Carousel } from "./carousel";
import { SectionHeading } from "./section-heading";

export async function ProductRail({
  id,
  eyebrow,
  title,
  products,
  link,
  tone = "dark",
  background,
  omitBadge,
}: {
  id: string;
  eyebrow: string;
  title: string;
  products: CatalogProduct[];
  link: { href: string | { pathname: string; query?: Record<string, string> }; label: string };
  tone?: "dark" | "light";
  /** Optional atmospheric photo behind a dark rail (darkened so cards stay readable). */
  background?: string;
  /** Badge every card in this rail would repeat (the section title already says it). */
  omitBadge?: "new" | "bestseller";
}) {
  const t = await getTranslations("home.carousel");
  return (
    <section
      aria-labelledby={id}
      className={tone === "light" ? "theme-foam bg-background py-16 text-foreground md:py-24" : "grain relative overflow-hidden py-16 md:py-24"}
    >
      {background && tone === "dark" && (
        <div aria-hidden="true" className="absolute inset-0">
          <Image src={background} alt="" fill sizes="100vw" className="object-cover object-[50%_75%] opacity-100" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--abyss-950)_0%,rgba(6,22,25,0.35)_25%,rgba(6,22,25,0.15)_60%,var(--abyss-950)_100%)]" />
        </div>
      )}
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 md:px-10">
        <SectionHeading id={id} eyebrow={eyebrow} title={title} link={link} />
        <Carousel label={title} prevLabel={t("prev")} nextLabel={t("next")} tone={tone}>
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} omitBadge={omitBadge} />
          ))}
        </Carousel>
      </div>
    </section>
  );
}
