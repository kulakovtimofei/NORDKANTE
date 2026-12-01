"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Price } from "./price";
import { Stars } from "./stars";
import { StockIndicator } from "./stock-badge";
import { VariantPicker } from "./variant-picker";
import { variantStockState, type CatalogProduct } from "@/lib/catalog/types";

export function ProductBuyBox({ product }: { product: CatalogProduct }) {
  const t = useTranslations("product");
  const tc = useTranslations("common");
  const [variant, setVariant] = useState(product.variants.find((v) => v.stock > 0) ?? product.variants[0]);
  const state = variantStockState(variant);
  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs tracking-[0.2em] text-pebble-400 uppercase">{product.brand?.name}</p>
        <h1 className="text-display mt-2 text-[clamp(2rem,4vw,3.25rem)]">{product.name}</h1>
        {product.ratingCount > 0 && (
          <p className="mt-3 flex items-center gap-2 text-sm text-pebble-400">
            <Stars rating={product.rating} label={tc("ratingLabel", { rating: product.rating.toFixed(1) })} />
            {tc("reviews", { count: product.ratingCount })}
          </p>
        )}
      </div>
      <div>
        <Price price={variant.price} compareAt={product.compareAt} size="lg" />
        <p className="mt-1 text-xs text-pebble-400">{t("vatIncluded")}</p>
      </div>
      <VariantPicker variants={product.variants} selected={variant} onSelect={setVariant} />
      <StockIndicator state={state} count={variant.stock} />
      <p className="font-mono text-xs text-pebble-400">{t("sku")}: {variant.sku}</p>
      <div className="flex gap-2">
        <Button size="lg" className="flex-1" disabled title={t("cartSoon")}>
          {state === "out_of_stock" ? t("notifyMe") : t("addToCart")}
        </Button>
        <Button size="lg" variant="ghost" aria-label={t("addToWishlist")}>
          <Heart />
        </Button>
      </div>
      <p className="text-xs text-pebble-400">{t("cartSoon")}</p>
    </div>
  );
}
