"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import type { CartItem } from "@/lib/cart/types";
import { useCart } from "./cart-provider";
import { cn } from "@/lib/utils";

export function CartLines({ items, compact }: { items: CartItem[]; compact?: boolean }) {
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const tp = useTranslations("product");
  const { format } = useMoney();
  const { setQuantity, remove, pending, setDrawerOpen } = useCart();
  return (
    <ul className="divide-y divide-border">
      {items.map((i) => {
        const variant = [i.colorKey ? tc(`colors.${i.colorKey}` as "colors.aqua") : null, i.size].filter(Boolean).join(" · ");
        return (
          <li key={i.variantId} className="flex gap-4 py-4">
            <Link href={`/product/${i.slug}`} onClick={() => setDrawerOpen(false)} className={cn("relative shrink-0 overflow-hidden rounded-xl bg-deep-800", compact ? "size-20" : "size-24 sm:size-28")}>
              {i.image && <Image src={i.image} alt="" fill sizes="112px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  {i.brand && <p className="text-[11px] tracking-[0.15em] text-pebble-400 uppercase">{i.brand}</p>}
                  <Link href={`/product/${i.slug}`} onClick={() => setDrawerOpen(false)} className="line-clamp-2 font-semibold hover:text-aqua-400">{i.name}</Link>
                  {variant && <p className="text-xs text-pebble-400">{variant}</p>}
                  {!compact && <p className="font-mono text-[11px] text-pebble-400">{i.sku}</p>}
                </div>
                <p className="shrink-0 font-mono text-sm">{format(i.lineTotal)}</p>
              </div>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center rounded-full border border-input" role="group" aria-label={t("quantityOf", { name: i.name })}>
                  <button type="button" disabled={pending} onClick={() => setQuantity(i.variantId, i.quantity - 1)} aria-label={t("remove", { name: i.name })} className={cn("grid size-9 place-items-center disabled:opacity-40", i.quantity > 1 && "hidden")}>
                    <Trash2 className="size-3.5" />
                  </button>
                  <button type="button" disabled={pending} onClick={() => setQuantity(i.variantId, i.quantity - 1)} aria-label={tp("decrease")} className={cn("grid size-9 place-items-center disabled:opacity-40", i.quantity <= 1 && "hidden")}>
                    <Minus className="size-3.5" />
                  </button>
                  <output aria-live="polite" className="w-7 text-center font-mono text-sm">{i.quantity}</output>
                  <button type="button" disabled={pending || i.quantity >= i.maxQuantity} onClick={() => setQuantity(i.variantId, i.quantity + 1)} aria-label={tp("increase")} className="grid size-9 place-items-center disabled:opacity-40">
                    <Plus className="size-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-3 text-xs text-pebble-400">
                  {i.quantity > 1 && <span>{t("each", { price: format(i.unitPrice) })}</span>}
                  {i.quantity >= i.maxQuantity && <span className="text-buoy-500">{t("maxReached", { count: i.maxQuantity })}</span>}
                  <button type="button" disabled={pending} onClick={() => remove(i.variantId)} aria-label={t("remove", { name: i.name })} className="rounded-full p-1.5 hover:text-buoy-500">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
