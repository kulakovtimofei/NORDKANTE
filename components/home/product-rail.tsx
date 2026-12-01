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
}: {
  id: string;
  eyebrow: string;
  title: string;
  products: CatalogProduct[];
  link: { href: string | { pathname: string; query?: Record<string, string> }; label: string };
  tone?: "dark" | "light";
}) {
  const t = await getTranslations("home.carousel");
  return (
    <section
      aria-labelledby={id}
      className={tone === "light" ? "theme-foam bg-background py-16 text-foreground md:py-24" : "grain relative py-16 md:py-24"}
    >
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 md:px-10">
        <SectionHeading id={id} eyebrow={eyebrow} title={title} link={link} />
        <Carousel label={title} prevLabel={t("prev")} nextLabel={t("next")} tone={tone}>
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </Carousel>
      </div>
    </section>
  );
}
