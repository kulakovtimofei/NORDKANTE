import { getFormatter, getTranslations } from "next-intl/server";
import { BadgeCheck, Quote } from "lucide-react";
import { Stars } from "@/components/product/stars";
import { Link } from "@/lib/i18n/navigation";
import type { HomeReview } from "@/lib/data/reviews";
import { Carousel } from "./carousel";
import { SectionHeading } from "./section-heading";

export async function ReviewsSection({ reviews, total, average }: { reviews: HomeReview[]; total: number; average: number }) {
  const t = await getTranslations("home.reviews");
  const tc = await getTranslations("common");
  const tcar = await getTranslations("home.carousel");
  const fmt = await getFormatter();
  if (!reviews.length) return null;
  return (
    <section aria-labelledby="home-reviews" className="theme-foam bg-background py-16 text-foreground md:py-24">
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 md:px-10">
        <SectionHeading id="home-reviews" eyebrow={t("eyebrow")} title={t("title")} />
        <p className="-mt-3 mb-2 flex items-center gap-2 text-sm text-muted-foreground">
          <Stars rating={average} label={tc("ratingLabel", { rating: fmt.number(average) })} />
          {t("summary", { rating: fmt.number(average), count: total })}
        </p>
        <Carousel label={t("title")} prevLabel={tcar("prev")} nextLabel={tcar("next")} itemClassName="w-[85%] sm:w-[48%] lg:w-[32%]" tone="light">
          {reviews.map((r) => (
            <figure key={r.id} className="flex h-full flex-col gap-4 rounded-[16px] border border-border bg-card p-6">
              <div className="flex items-center justify-between gap-3">
                <Stars rating={r.rating} label={tc("ratingLabel", { rating: r.rating })} />
                <Quote className="size-6 text-tide-600/40" aria-hidden="true" />
              </div>
              <blockquote className="flex-1 space-y-2" lang={r.locale}>
                {r.title && <p className="font-semibold">{r.title}</p>}
                <p className="text-sm leading-relaxed text-muted-foreground">{r.body}</p>
              </blockquote>
              <figcaption className="space-y-1 border-t border-border pt-4 text-sm">
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="font-semibold">{r.author}</span>
                  <span className="inline-flex items-center gap-1 text-xs text-tide-600">
                    <BadgeCheck className="size-3.5" aria-hidden="true" />
                    {t("verified")}
                  </span>
                </p>
                {r.product && (
                  <Link href={`/product/${r.product.slug}`} className="block text-xs text-muted-foreground hover:text-tide-600">
                    {t("on", { product: r.product.name })}
                  </Link>
                )}
              </figcaption>
            </figure>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
