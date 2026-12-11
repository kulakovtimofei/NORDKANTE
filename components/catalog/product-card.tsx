"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Eye, Loader2, ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react";
import { useDesktopFx } from "@/lib/motion/use-desktop-fx";
import { Link } from "@/lib/i18n/navigation";
import { Price } from "@/components/product/price";
import { Stars } from "@/components/product/stars";
import { useUI } from "@/store/ui";
import { WishlistButton } from "@/components/wishlist/wishlist-provider";
import { discountPercent, productStock, type CatalogProduct } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export type CardProduct = Pick<
  CatalogProduct,
  "id" | "slug" | "name" | "brand" | "price" | "compareAt" | "images" | "rating" | "ratingCount" | "badges" | "model3d" | "variants" | "description"
>;

export function ProductCard({ product, layout = "grid", priority, omitBadge }: { product: CardProduct; layout?: "grid" | "list"; priority?: boolean; omitBadge?: "new" | "bestseller" }) {
  const t = useTranslations("product");
  const tb = useTranslations("common.badges");
  const ts = useTranslations("common.stock");
  const tr = useTranslations("common");
  const openQuickView = useUI((s) => s.openQuickView);

  const stock = productStock(product as CatalogProduct);
  const pct = discountPercent(product.price, product.compareAt);
  const colors = [...new Map(product.variants.filter((v) => v.colorKey).map((v) => [v.colorKey!, v.colorHex])).entries()];
  const distinctPrices = new Set(product.variants.map((v) => v.price)).size > 1;
  const [img1, img2] = product.images;
  const { add } = useCart();
  const [adding, setAdding] = useState(false);
  // One purchasable variant → add straight from the card; several → pick options in quick view.
  const singleVariant = product.variants.length === 1 ? product.variants[0] : null;
  const desktopFx = useDesktopFx();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 220, damping: 18 });
  const sry = useSpring(ry, { stiffness: 220, damping: 18 });
  const sheen = useMotionTemplate`radial-gradient(420px circle at ${gx}% ${gy}%, rgba(238,246,244,0.55), transparent 45%)`;

  const badges: { label: string; tone: string }[] = [];
  if (pct > 0) badges.push({ label: t("discount", { percent: pct }), tone: "bg-buoy-500 text-abyss-950" });
  if (omitBadge !== "new" && product.badges.includes("new")) badges.push({ label: tb("new"), tone: "bg-aqua-400 text-abyss-950" });
  if (omitBadge !== "bestseller" && product.badges.includes("bestseller")) badges.push({ label: tb("bestseller"), tone: "bg-foam-50 text-abyss-950" });
  if (stock.state === "out_of_stock") badges.push({ label: ts("out_of_stock"), tone: "bg-abyss-950/80 text-foam-50" });
  else if (stock.state === "low_stock") badges.push({ label: ts("low_stock_short"), tone: "bg-abyss-950/80 text-buoy-500" });

  const tilt = desktopFx && layout === "grid";
  return (
    <motion.article
      onPointerMove={
        tilt
          ? (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - r.left) / r.width;
              const y = (e.clientY - r.top) / r.height;
              rx.set((0.5 - y) * 10);
              ry.set((x - 0.5) * 12);
              gx.set(x * 100);
              gy.set(y * 100);
            }
          : undefined
      }
      onPointerLeave={tilt ? () => (rx.set(0), ry.set(0)) : undefined}
      style={tilt ? { rotateX: srx, rotateY: sry, transformPerspective: 900 } : undefined}
      className={cn(
        "group relative flex rounded-[16px] border border-border bg-card transition-[border-color,translate,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-aqua-400/40",
        tilt && "hover:-translate-y-1.5 hover:shadow-[0_24px_48px_-20px_rgba(111,211,200,0.35)]",
        layout === "grid" ? "flex-col" : "flex-row gap-4 p-3",
      )}
    >
      {tilt && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] rounded-[16px] opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: sheen }}
        />
      )}
      <div className={cn("relative overflow-hidden bg-deep-800", layout === "grid" ? "aspect-[4/5] rounded-t-[16px]" : "aspect-square w-32 shrink-0 rounded-xl sm:w-44")}>
        {img1 && (
          <Image
            src={img1.url}
            alt={img1.alt}
            fill
            priority={priority}
            sizes={layout === "grid" ? "(min-width:1440px) 22vw, (min-width:1024px) 30vw, 50vw" : "176px"}
            className={cn("object-cover transition-[opacity,transform] duration-500 group-hover:scale-105", img2 && "group-hover:opacity-0")}
          />
        )}
        {img2 && <Image src={img2.url} alt="" fill sizes="(min-width:1024px) 30vw, 50vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />}

        <div className="absolute top-2 left-2 flex max-w-[calc(100%-3.5rem)] flex-wrap gap-1">
          {badges.map((b) => (
            <span key={b.label} className={cn("rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wide uppercase sm:text-[11px]", b.tone)}>
              {b.label}
            </span>
          ))}
        </div>
        {product.model3d !== "none" && (
          <span className="absolute right-2 bottom-2 rounded-full border border-aqua-400/50 bg-abyss-950/70 px-2 py-0.5 font-mono text-[10px] text-aqua-400 backdrop-blur">
            {tb("3d")}
          </span>
        )}

        <div className="absolute top-2 right-2 z-10 flex flex-col gap-1.5 transition-opacity md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100">
          <WishlistButton
            productId={product.id}
            name={product.name}
            className="relative z-10 grid size-9 place-items-center rounded-full bg-abyss-950/70 backdrop-blur transition-colors hover:bg-aqua-400 hover:text-abyss-950"
          />
          <button
            type="button"
            aria-label={t("quickViewOf", { name: product.name })}
            onClick={() => openQuickView(product.slug)}
            className="relative z-10 grid size-9 place-items-center rounded-full bg-abyss-950/70 backdrop-blur transition-colors hover:bg-aqua-400 hover:text-abyss-950"
          >
            <Eye className="size-4" />
          </button>
        </div>
      </div>

      <div className={cn("flex flex-1 flex-col gap-1.5", layout === "grid" ? "p-3 sm:p-4" : "py-1 pr-2")}>
        {product.brand && <p className="text-[11px] tracking-[0.15em] text-muted-foreground uppercase">{product.brand.name}</p>}
        <h3 className="text-sm leading-snug font-semibold sm:text-base">
          <Link href={`/product/${product.slug}`} className="after:absolute after:inset-0 after:rounded-[16px] focus-visible:outline-none">
            {product.name}
          </Link>
        </h3>
        {layout === "list" && <p className="line-clamp-2 hidden text-sm text-muted-foreground sm:block">{product.description}</p>}
        {product.ratingCount > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Stars rating={product.rating} label={tr("ratingLabel", { rating: product.rating.toFixed(1) })} />
            <span>({product.ratingCount})</span>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Price price={product.price} compareAt={product.compareAt} from={distinctPrices} />
            {colors.length > 0 && (
              <ul className="flex -space-x-1" aria-label={t("colorsAvailable", { count: colors.length })}>
                {colors.slice(0, 4).map(([key, hex]) => (
                  <li key={key} title={tr(`colors.${key}` as "colors.aqua")} className="size-3.5 rounded-full border-2 border-card" style={{ background: hex ?? undefined }} />
                ))}
              </ul>
            )}
          </div>
          {stock.state !== "out_of_stock" && (
            <button
              type="button"
              disabled={adding}
              aria-label={singleVariant ? t("quickAdd", { name: product.name }) : t("chooseOptions", { name: product.name })}
              title={singleVariant ? t("addToCart") : t("quickView")}
              onClick={async () => {
                if (!singleVariant) return openQuickView(product.slug);
                setAdding(true);
                await add(singleVariant.id, 1, product.name).finally(() => setAdding(false));
              }}
              className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-aqua-400 text-abyss-950 transition-[transform,background-color] hover:scale-105 hover:bg-aqua-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aqua-400 disabled:opacity-60"
            >
              {adding ? <Loader2 className="size-4 animate-spin" /> : <ShoppingBag className="size-4" />}
            </button>
          )}
        </div>
      </div>
    </motion.article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse rounded-[16px] border border-border bg-card" aria-hidden="true">
      <div className="aspect-[4/5] rounded-t-[16px] bg-deep-800" />
      <div className="space-y-2 p-4">
        <div className="h-2.5 w-1/3 rounded bg-foam-50/10" />
        <div className="h-3.5 w-3/4 rounded bg-foam-50/10" />
        <div className="h-3 w-1/4 rounded bg-foam-50/10" />
      </div>
    </div>
  );
}
