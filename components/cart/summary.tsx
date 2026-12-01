"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMoney } from "@/components/providers/store-provider";
import type { CartView } from "@/lib/cart/types";
import { useCart } from "./cart-provider";
import { cn } from "@/lib/utils";

export function FreeShippingBar({ cart }: { cart: CartView }) {
  const t = useTranslations("cart.freeShipping");
  const { format } = useMoney();
  const { freeShippingRemaining, subtotal, discount } = cart.totals;
  const reached = freeShippingRemaining === 0;
  const progress = reached ? 100 : Math.min(100, ((subtotal - discount) / (subtotal - discount + freeShippingRemaining)) * 100);
  return (
    <div className="space-y-2">
      <p className={cn("text-sm", reached ? "text-aqua-400" : "text-pebble-400")}>{reached ? t("reached") : t("remaining", { amount: format(freeShippingRemaining) })}</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-foam-50/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
        <div className="h-full rounded-full bg-aqua-400 transition-[width] duration-500" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export function PromoForm() {
  const t = useTranslations("cart.promo");
  const { cart, applyPromo, removePromo, pending } = useCart();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  if (cart.promoCode) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-aqua-400/40 bg-aqua-400/10 px-3 py-2 text-sm">
        <span className="flex items-center gap-2"><Tag className="size-4 text-aqua-400" aria-hidden="true" />{t("applied", { code: cart.promoCode })}</span>
        <button type="button" onClick={removePromo} aria-label={t("remove", { code: cart.promoCode })} className="rounded-full p-1 hover:text-buoy-500"><X className="size-4" /></button>
      </div>
    );
  }
  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setError(await applyPromo(code));
      }}
    >
      <label htmlFor="promo" className="text-sm font-semibold">{t("label")}</label>
      <div className="flex gap-2">
        <input id="promo" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" aria-invalid={!!error} aria-describedby={error ? "promo-error" : undefined} className="h-11 min-w-0 flex-1 rounded-full border border-input bg-transparent px-4 font-mono text-sm uppercase" />
        <Button type="submit" variant="outline" disabled={pending || code.trim().length < 2}>{t("apply")}</Button>
      </div>
      {error && <p id="promo-error" role="alert" className="text-sm text-buoy-500">{error}</p>}
    </form>
  );
}

export function SummaryRows({ cart }: { cart: CartView }) {
  const t = useTranslations("cart.summary");
  const { format, currency } = useMoney();
  const x = cart.totals;
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between"><dt className="text-pebble-400">{t("subtotal")}</dt><dd className="font-mono">{format(x.subtotal)}</dd></div>
      {x.discount > 0 && (
        <div className="flex justify-between text-aqua-400"><dt>{t("discount", { code: cart.promoCode ?? "" })}</dt><dd className="font-mono">−{format(x.discount)}</dd></div>
      )}
      <div className="flex justify-between"><dt className="text-pebble-400">{t("shipping")}</dt><dd className="font-mono">{x.shipping === 0 ? t("free") : format(x.shipping)}</dd></div>
      <div className="flex items-baseline justify-between border-t border-border pt-3 text-base font-semibold"><dt>{t("total")}</dt><dd className="font-mono text-xl">{format(x.total)}</dd></div>
      <div className="flex justify-between text-xs text-pebble-400"><dt>{t("vat", { rate: x.vatRate })}</dt><dd className="font-mono">{format(x.vatIncluded)}</dd></div>
      <p className="text-xs text-pebble-400">{t("vatNote")}{currency === "USD" && ` ${t("chargedInEur")}`}</p>
    </dl>
  );
}
