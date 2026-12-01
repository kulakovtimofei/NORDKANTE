"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { Link } from "@/lib/i18n/navigation";
import { useUI } from "@/store/ui";
import { Price } from "@/components/product/price";
import { StockIndicator } from "@/components/product/stock-badge";
import { VariantPicker } from "@/components/product/variant-picker";
import { variantStockState, type CatalogProduct, type CatalogVariant } from "@/lib/catalog/types";

export function QuickViewHost() {
  const t = useTranslations("product");
  const tc = useTranslations("common.actions");
  const locale = useLocale();
  const { quickViewSlug, closeQuickView } = useUI();
  const [data, setData] = useState<{ slug: string; product: CatalogProduct } | null>(null);
  const [picked, setPicked] = useState<{ slug: string; variantId: string } | null>(null);
  const product = data && data.slug === quickViewSlug ? data.product : null;
  const variant: CatalogVariant | null = product
    ? (product.variants.find((v) => picked?.slug === product.slug && v.id === picked.variantId) ??
      product.variants.find((v) => v.stock > 0) ??
      product.variants[0])
    : null;
  const setVariant = (v: CatalogVariant) => product && setPicked({ slug: product.slug, variantId: v.id });

  useEffect(() => {
    if (!quickViewSlug) return;
    const ctrl = new AbortController();
    fetch(`/api/products/${quickViewSlug}?locale=${locale}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: CatalogProduct | null) => {
        if (p) setData({ slug: quickViewSlug, product: p });
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [quickViewSlug, locale]);

  const state = variant ? variantStockState(variant) : "out_of_stock";

  return (
    <Dialog open={!!quickViewSlug} onOpenChange={(o) => !o && closeQuickView()}>
      <DialogContent closeLabel={tc("close")} className="max-w-4xl p-0">
        {!product || !variant ? (
          <div className="grid h-80 place-items-center">
            <DialogTitle className="sr-only">{t("quickView")}</DialogTitle>
            <DialogDescription className="sr-only">{t("quickView")}</DialogDescription>
            <Loader2 className="size-8 animate-spin text-aqua-400" />
          </div>
        ) : (
          <div className="grid md:grid-cols-2">
            <div className="relative aspect-square overflow-hidden bg-deep-800 md:aspect-auto md:rounded-l-[16px]">
              {product.images[0] && <Image src={product.images[0].url} alt={product.images[0].alt} fill sizes="(min-width:768px) 448px, 100vw" className="object-cover" />}
            </div>
            <div className="flex flex-col gap-4 p-6">
              <div>
                <p className="text-xs tracking-[0.15em] text-muted-foreground uppercase">{product.brand?.name}</p>
                <DialogTitle className="mt-1 pr-8 font-display text-3xl leading-tight uppercase">{product.name}</DialogTitle>
              </div>
              <Price price={variant.price} compareAt={product.compareAt} size="lg" />
              <DialogDescription className="line-clamp-3 text-sm text-muted-foreground">{product.description}</DialogDescription>
              <VariantPicker variants={product.variants} selected={variant} onSelect={setVariant} />
              <StockIndicator state={state} count={variant.stock} />
              <p className="font-mono text-xs text-muted-foreground">
                {t("sku")}: {variant.sku}
              </p>
              <div className="mt-auto flex flex-col gap-2">
                {state === "out_of_stock" ? (
                  <Button size="lg" variant="outline" asChild>
                    <Link href={`/product/${product.slug}`} onClick={closeQuickView}>{t("notifyMe")}</Link>
                  </Button>
                ) : (
                  <AddToCartButton variantId={variant.id} name={product.name} />
                )}
                <Link href={`/product/${product.slug}`} onClick={closeQuickView} className="text-center text-sm text-aqua-400 underline-offset-4 hover:underline">
                  {t("viewDetails")}
                </Link>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
