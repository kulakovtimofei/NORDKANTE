"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { BadgeCheck } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { Stars } from "./stars";
import { cn } from "@/lib/utils";

type Review = { id: string; author: string; rating: number; title: string | null; body: string; locale: string; createdAt: string };

export function ProductReviews({
  items,
  breakdown,
  average,
  total,
}: {
  items: Review[];
  breakdown: { stars: number; count: number }[];
  average: number;
  total: number;
}) {
  const t = useTranslations("product.reviews");
  const tc = useTranslations("common");
  const th = useTranslations("home.reviews");
  const fmt = useFormatter();
  const [filter, setFilter] = useState<number | null>(null);
  const shown = filter ? items.filter((r) => r.rating === filter) : items;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24">
      <h2 id="reviews-title" className="font-display text-3xl uppercase">{t("title")}</h2>
      <div className="mt-6 grid gap-10 lg:grid-cols-[300px_1fr]">
        <div className="space-y-4">
          <p className="font-display text-6xl">{total ? fmt.number(average) : "–"}</p>
          <Stars rating={average} label={tc("ratingLabel", { rating: fmt.number(average) })} />
          <p className="text-sm text-pebble-400">{t("based", { count: total })}</p>
          <ul className="space-y-1.5">
            {breakdown.map(({ stars, count }) => (
              <li key={stars}>
                <button
                  type="button"
                  disabled={!count}
                  aria-pressed={filter === stars}
                  onClick={() => setFilter((f) => (f === stars ? null : stars))}
                  className={cn("flex w-full items-center gap-3 rounded-lg px-2 py-1 text-sm transition-colors disabled:opacity-40", filter === stars ? "bg-aqua-400/10 text-aqua-400" : "hover:bg-foam-50/5")}
                >
                  <span className="w-20 text-left">{t("stars", { n: stars })}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foam-50/10">
                    <span className="block h-full rounded-full bg-aqua-400" style={{ width: total ? `${(count / total) * 100}%` : 0 }} />
                  </span>
                  <span className="w-6 text-right font-mono text-xs">{count}</span>
                  <span className="sr-only">{t("filter", { n: stars })}</span>
                </button>
              </li>
            ))}
          </ul>
          {filter && (
            <button type="button" onClick={() => setFilter(null)} className="text-sm text-aqua-400 underline underline-offset-4">
              {t("all")}
            </button>
          )}
          <p className="rounded-xl border border-dashed border-border p-3 text-sm text-pebble-400">
            {t("write")}{" "}
            <Link href="/login" className="text-aqua-400 underline underline-offset-4">{t("login")}</Link>
          </p>
        </div>
        <ul className="space-y-4">
          {!items.length && <li className="text-pebble-400">{t("empty")}</li>}
          {items.length > 0 && !shown.length && <li className="text-pebble-400">{t("none")}</li>}
          {shown.map((r) => (
            <li key={r.id} className="rounded-[16px] border border-border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Stars rating={r.rating} label={tc("ratingLabel", { rating: r.rating })} />
                <time className="text-xs text-pebble-400" dateTime={r.createdAt}>{fmt.dateTime(new Date(r.createdAt), { dateStyle: "medium" })}</time>
              </div>
              <div lang={r.locale} className="mt-3 space-y-1">
                {r.title && <p className="font-semibold">{r.title}</p>}
                <p className="text-sm leading-relaxed text-pebble-400">{r.body}</p>
              </div>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold">{r.author}</span>
                <span className="inline-flex items-center gap-1 text-xs text-aqua-400"><BadgeCheck className="size-3.5" aria-hidden="true" />{th("verified")}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
