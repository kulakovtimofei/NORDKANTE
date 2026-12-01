"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";

type Item = { slug: string; name: string; price: number; image: string | null; variantId: string };

export function CompleteSetup({ main, extras }: { main: Item; extras: Item[] }) {
  const t = useTranslations("product");
  const { format } = useMoney();
  const { addMany, pending } = useCart();
  const [on, setOn] = useState<Record<string, boolean>>(() => Object.fromEntries(extras.map((e) => [e.slug, true])));
  const chosen = [main, ...extras.filter((e) => on[e.slug])];
  const total = chosen.reduce((s, x) => s + x.price, 0);
  if (!extras.length) return null;
  return (
    <section aria-labelledby="setup-title" className="rounded-[16px] border border-border p-5 md:p-8">
      <h2 id="setup-title" className="font-display text-3xl uppercase">{t("bundle.title")}</h2>
      <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center">
        <ul className="flex flex-1 flex-wrap items-center gap-3">
          {[main, ...extras].map((x, i) => (
            <li key={x.slug} className="flex items-center gap-3">
              {i > 0 && <Plus className="size-5 text-pebble-400" aria-hidden="true" />}
              <div className="w-40 space-y-2">
                <div className="relative aspect-square overflow-hidden rounded-xl bg-deep-800">
                  {x.image && <Image src={x.image} alt="" fill sizes="160px" className="object-cover" />}
                  {i > 0 && (
                    <Checkbox
                      checked={on[x.slug]}
                      onCheckedChange={(v) => setOn((o) => ({ ...o, [x.slug]: v === true }))}
                      aria-label={t("bundle.toggle", { name: x.name })}
                      className="absolute top-2 left-2 bg-abyss-950/70"
                    />
                  )}
                </div>
                {i === 0 ? (
                  <p className="text-xs text-aqua-400">{t("bundle.this")}</p>
                ) : (
                  <Link href={`/product/${x.slug}`} className="line-clamp-2 text-sm hover:text-aqua-400">{x.name}</Link>
                )}
                <p className="font-mono text-sm">{format(x.price)}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="space-y-3 lg:w-64">
          <p className="text-sm text-pebble-400">{t("bundle.total", { count: chosen.length })}</p>
          <p className="font-mono text-3xl">{format(total)}</p>
          <Button className="w-full" disabled={pending} onClick={() => addMany(chosen.map((c) => c.variantId))}>{t("bundle.add")}</Button>
        </div>
      </div>
    </section>
  );
}
