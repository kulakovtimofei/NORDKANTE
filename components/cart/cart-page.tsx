"use client";

import { Loader2 } from "lucide-react";

import { useTranslations } from "next-intl";
import { AlertTriangle, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "./cart-provider";
import { CartLines } from "./cart-lines";
import { FreeShippingBar, PromoForm, SummaryRows } from "./summary";

export function CartPage() {
  const t = useTranslations("cart");
  const { format } = useMoney();
  const { ready, cart } = useCart();

  if (!ready) {
    return (
      <div className="grid min-h-[40vh] place-items-center" aria-busy="true">
        <Loader2 className="size-6 animate-spin text-aqua-400" aria-hidden="true" />
      </div>
    );
  }
  if (!cart.items.length) {
    return (
      <div className="grid place-items-center gap-4 rounded-[16px] border border-dashed border-border px-6 py-20 text-center">
        <ShoppingBag className="size-10 text-aqua-400" aria-hidden="true" />
        <h2 className="font-display text-3xl uppercase">{t("empty.title")}</h2>
        <p className="text-pebble-400">{t("empty.body")}</p>
        <Button asChild><Link href="/catalog">{t("empty.cta")}</Link></Button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-4">
        {cart.warnings.length > 0 && (
          <ul role="alert" className="space-y-2 rounded-[16px] border border-buoy-500/40 bg-buoy-500/10 p-4 text-sm">
            {cart.warnings.map((w, i) => (
              <li key={i} className="flex gap-2">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-buoy-500" aria-hidden="true" />
                {w.type === "reduced" && t("warnings.reduced", { name: w.name, available: w.available })}
                {w.type === "removed" && t("warnings.removed", { name: w.name })}
                {w.type === "priceChanged" && t("warnings.priceChanged", { name: w.name, from: format(w.from), to: format(w.to) })}
              </li>
            ))}
          </ul>
        )}
        <FreeShippingBar cart={cart} />
        <CartLines items={cart.items} />
        <Link href="/catalog" className="inline-block text-sm text-aqua-400 underline-offset-4 hover:underline">← {t("continue")}</Link>
      </div>
      <aside aria-labelledby="summary-title" className="h-fit min-w-0 space-y-5 rounded-[16px] border border-border bg-card p-6 lg:sticky lg:top-24">
        <h2 id="summary-title" className="font-display text-2xl uppercase">{t("summary.title")}</h2>
        <PromoForm />
        <SummaryRows cart={cart} />
        <Button size="lg" className="w-full" asChild>
          <Link href="/checkout">{t("checkout")}</Link>
        </Button>
      </aside>
    </div>
  );
}
