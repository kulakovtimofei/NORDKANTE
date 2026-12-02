"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { useLiveStock } from "@/lib/data/use-live-stock";
import { StockIndicator } from "@/components/product/stock-badge";
import { variantStockState, type CatalogProduct } from "@/lib/catalog/types";

const Viewer3D = dynamic(() => import("@/components/product/viewer-3d"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center bg-deep-800"><span className="size-10 animate-spin rounded-full border-2 border-aqua-400 border-t-transparent" /></div>,
});

/** Counts a number up once it scrolls into view (instant with reduced motion). */
function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(0);
  const decimals = Number.isInteger(value) ? 0 : 1;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 1200);
        setShown(value * (1 - Math.pow(1 - k, 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return <span ref={ref}>{shown.toFixed(decimals)}</span>;
}

const UNITS: Record<string, string> = { _m: "m", _g: "g", _kg: "kg", _cm: "cm", _mm: "mm", _l: "l", _h: "h", _w: "W", _c: "°C", _min: "min" };
const unitOf = (k: string) => Object.entries(UNITS).find(([s]) => k.endsWith(s))?.[1] ?? "";

export function GearInFocus({ product }: { product: CatalogProduct }) {
  const t = useTranslations("home.focus");
  const ts = useTranslations("catalog.specs");
  const { format } = useMoney();
  const { add, pending } = useCart();
  const { variants } = useLiveStock(product.id, product.variants);
  const variant = variants.find((v) => v.stock > 0) ?? variants[0];
  const numeric = Object.entries(product.specs).filter(([k, v]) => typeof v === "number" && ts.has(k)).slice(0, 4) as [string, number][];
  return (
    <section aria-labelledby="home-focus" className="grain relative overflow-hidden bg-abyss-950 text-foam-50">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-8 px-4 py-14 md:px-10 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="aspect-square min-w-0 overflow-hidden rounded-[16px] border border-foam-50/10 sm:aspect-[4/3]">
          <Viewer3D type={product.model3d} modelUrl={null} color={variant?.colorHex ?? null} name={product.name} />
        </div>
        <div className="min-w-0">
          <p className="mb-2 font-mono text-xs tracking-[0.25em] text-aqua-400 uppercase">{t("eyebrow")}</p>
          <h2 id="home-focus" className="text-display text-[clamp(2rem,5vw,4rem)] hyphens-auto">{product.name}</h2>
          {product.brand && <p className="mt-1 text-pebble-400">{product.brand.name}</p>}
          <p className="mt-4 max-w-xl text-foam-50/80">{t("body")}</p>
          {numeric.length > 0 && (
            <dl className="mt-8 grid grid-cols-2 gap-4">
              {numeric.map(([k, v]) => (
                <div key={k} className="rounded-[16px] border border-foam-50/10 bg-deep-800/60 p-4">
                  <dt className="text-xs text-pebble-400 uppercase">{ts(k)}</dt>
                  <dd className="mt-1 font-mono text-2xl text-aqua-200"><Counter value={v} /> <span className="text-sm text-pebble-400">{unitOf(k)}</span></dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <p className="font-mono text-3xl" data-testid="focus-price">{format(variant?.price ?? product.price)}</p>
            {variant && <StockIndicator state={variantStockState(variant)} count={variant.stock} />}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" disabled={pending || !variant || variant.stock <= 0} onClick={() => variant && add(variant.id, 1, product.name)}>
              <ShoppingBag className="size-4" aria-hidden="true" /> {t("add")}
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href={`/product/${product.slug}`}>{t("details")} <ArrowRight className="size-4" aria-hidden="true" /></Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
