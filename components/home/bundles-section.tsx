"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { SectionHeading } from "./section-heading";
import { KIT_DISCOUNT_PERCENT, KIT_PROMO_CODE } from "@/lib/marketing/kit";
import type { Bundle } from "@/lib/marketing/bundles";

export function BundlesSection({ bundles }: { bundles: Bundle[] }) {
  const t = useTranslations("home.bundles");
  const { format } = useMoney();
  const { addMany, applyPromo, pending } = useCart();
  if (!bundles.length) return null;
  return (
    <section aria-labelledby="home-bundles" className="theme-foam bg-foam-50 text-abyss-950">
      <div className="mx-auto max-w-[1440px] px-4 py-14 md:px-10 md:py-20">
        <SectionHeading id="home-bundles" eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />
        <ul className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {bundles.map((b) => (
            <li key={b.slug} data-testid="bundle" className="relative flex min-w-0 flex-col rounded-[16px] border border-abyss-950/10 bg-white/60 p-5">
              <span className="absolute -top-3 right-5 rounded-full bg-buoy-500 px-3 py-1 text-xs font-bold text-abyss-950">{t("kitDiscount", { percent: KIT_DISCOUNT_PERCENT })}</span>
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
              <h3 className="mt-5 heading-sm hyphens-auto">{b.name}</h3>
              <p className="mt-1 text-sm text-abyss-950/70">{b.description}</p>
              <ul className="mt-4 space-y-1 text-sm">
                {b.items.map((i) => (
                  <li key={i.variantId} className="flex justify-between gap-3">
                    <span className="min-w-0">{i.name}</span><span className="shrink-0 font-mono">{format(i.price)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
                <div>
                  <p className="text-xs text-abyss-950/60">{t("total", { count: b.items.length })}</p>
                  <p className="flex items-baseline gap-2">
                    <span className="font-mono text-2xl text-sale">{format(b.kitPrice)}</span>
                    <s className="font-mono text-sm text-abyss-950/50">{format(b.total)}</s>
                  </p>
                  <p className="mt-1 text-xs text-abyss-950/60">{t("kitNote")}</p>
                </div>
                <Button
                  disabled={pending}
                  onClick={async () => {
                    if (await addMany(b.items.map((i) => i.variantId))) await applyPromo(KIT_PROMO_CODE);
                  }}
                >
                  {t("add")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
