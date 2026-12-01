"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogDescription, DialogTitle, SheetContent } from "@/components/ui/dialog";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "./cart-provider";
import { CartLines } from "./cart-lines";
import { FreeShippingBar, SummaryRows } from "./summary";

export function CartDrawer() {
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const { cart, drawerOpen, setDrawerOpen, add, pending } = useCart();
  const { format } = useMoney();
  const close = () => setDrawerOpen(false);
  return (
    <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
      <SheetContent side="right" closeLabel={tc("actions.close")} className="max-w-full sm:max-w-md">
        <div className="border-b border-border px-5 pt-5 pb-4">
          <DialogTitle className="font-display text-2xl uppercase">{t("title")} <span className="font-mono text-base text-pebble-400">({cart.count})</span></DialogTitle>
          <DialogDescription className="sr-only">{tc("items", { count: cart.count })}</DialogDescription>
          {cart.items.length > 0 && <div className="mt-3"><FreeShippingBar cart={cart} /></div>}
        </div>
        {cart.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="size-10 text-aqua-400" aria-hidden="true" />
            <p className="font-display text-2xl uppercase">{t("empty.title")}</p>
            <p className="text-sm text-pebble-400">{t("empty.body")}</p>
            <Button asChild onClick={close}><Link href="/catalog">{t("empty.cta")}</Link></Button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              <CartLines items={cart.items} compact />
              {cart.upsell.length > 0 && (
                <div className="border-t border-border py-4">
                  <p className="mb-3 text-xs tracking-[0.2em] text-pebble-400 uppercase">{t("upsell")}</p>
                  <ul className="space-y-3">
                    {cart.upsell.map((u) => (
                      <li key={u.slug} className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-deep-800">{u.image && <Image src={u.image} alt="" fill sizes="48px" className="object-cover" />}</div>
                        <div className="min-w-0 flex-1"><p className="truncate text-sm">{u.name}</p><p className="font-mono text-xs text-pebble-400">{format(u.price)}</p></div>
                        <Button size="sm" variant="outline" disabled={pending} onClick={() => add(u.variantId, 1, u.name)}>{t("add")}</Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="space-y-3 border-t border-border p-5">
              <SummaryRows cart={cart} />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="ghost" asChild onClick={close}><Link href="/cart">{t("viewCart")}</Link></Button>
                <Button asChild onClick={close}><Link href="/checkout">{t("checkout")}</Link></Button>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Dialog>
  );
}
