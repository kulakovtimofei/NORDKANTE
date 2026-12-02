"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { SectionHeading } from "./section-heading";
import type { Bundle } from "@/lib/marketing/bundles";

export function BundlesSection({ bundles }: { bundles: Bundle[] }) {
  const t = useTranslations("home.bundles");
  const { format } = useMoney();
  const { addMany, pending } = useCart();
  if (!bundles.length) return null;
  return (
    <section aria-labelledby="home-bundles" className="theme-foam bg-foam-50 text-abyss-950">
      <div className="mx-auto max-w-[1440px] px-4 py-14 md:px-10 md:py-20">
        <SectionHeading id="home-bundles" eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />
        <ul className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {bundles.map((b) => (
            <li key={b.slug} data-testid="bundle" className="flex min-w-0 flex-col rounded-[16px] border border-abyss-950/10 bg-white/60 p-5">
              <div className="flex flex-wrap items-center gap-2">
                {b.items.map((i, n) => (
                  <span key={i.variantId} className="flex items-center gap-2">
                    {n > 0 && <Plus className="size-3 text-abyss-950/40" aria-hidden="true" />}
                    <Link href={`/product/${i.slug}`} className="relative block size-16 overflow-hidden rounded-xl bg-deep-800" title={i.name}>
                      {i.image && <Image src={i.image} alt={i.name} fill sizes="64px" className="object-cover" />}
                    </Link>
                  </span>
                ))}
              </div>
              <h3 className="mt-5 font-display text-2xl uppercase hyphens-auto">{b.name}</h3>
              <p className="mt-1 text-sm text-abyss-950/70">{b.description}</p>
              <ul className="mt-4 space-y-1 text-sm">
                {b.items.map((i) => (
                  <li key={i.variantId} className="flex justify-between gap-3">
                    <span className="min-w-0">{i.name}{!i.inStock && <span className="ml-2 text-xs font-semibold text-sale">{t("soldOut")}</span>}</span><span className="shrink-0 font-mono">{format(i.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
                <div>
                  <p className="text-xs text-abyss-950/60">{t("total", { count: b.items.length })}</p>
                  <p className="font-mono text-2xl">{format(b.total)}</p>
                </div>
                {(() => {
                  const addable = b.items.filter((i) => i.inStock);
                  return (
                    <Button disabled={pending || !addable.length} onClick={() => addMany(addable.map((i) => i.variantId))}>
                      {b.available ? t("add") : addable.length ? t("addAvailable", { count: addable.length }) : t("unavailable")}
                    </Button>
                  );
                })()}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
