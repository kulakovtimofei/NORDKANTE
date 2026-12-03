"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { useMoney } from "@/components/providers/store-provider";
import { useCart } from "@/components/cart/cart-provider";
import { useLiveStock } from "@/lib/data/use-live-stock";
import { StockIndicator } from "@/components/product/stock-badge";
import { cn } from "@/lib/utils";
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

/** "Gear in focus": a few popular products, each viewable as a live 3D model or as a photo. */
export function GearInFocus({ products }: { products: CatalogProduct[] }) {
  const t = useTranslations("home.focus");
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState<"3d" | "photo">("3d");
  const product = products[idx] ?? products[0];
  if (!product) return null;
  const photo = product.images[0];
  const tab = (active: boolean) =>
    cn("rounded-full px-4 py-1.5 font-mono text-xs uppercase transition-colors disabled:opacity-40", active ? "bg-aqua-400 text-abyss-950" : "text-foam-50/80 hover:text-aqua-400");
  return (
    <section aria-labelledby="home-focus" className="grain relative overflow-hidden bg-abyss-950 text-foam-50">
      <div className="relative z-10 mx-auto grid max-w-[1440px] gap-8 px-4 py-14 md:px-10 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-[16px] border border-foam-50/10 bg-deep-800 sm:aspect-[4/3]">
            {mode === "3d" || !photo ? (
              <Viewer3D key={product.id} type={product.model3d} modelUrl={null} color={null} name={product.name} />
            ) : (
              <Image key={product.id} src={photo.url} alt={photo.alt} fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover" />
            )}
            <div role="group" aria-label={t("view")} className="absolute top-3 left-3 z-10 flex rounded-full border border-foam-50/15 bg-abyss-950/80 p-1 backdrop-blur">
              <button type="button" aria-pressed={mode === "3d"} onClick={() => setMode("3d")} className={tab(mode === "3d")}>{t("view3d")}</button>
              <button type="button" aria-pressed={mode === "photo"} onClick={() => setMode("photo")} disabled={!photo} className={tab(mode === "photo")}>{t("viewPhoto")}</button>
            </div>
          </div>
          {products.length > 1 && (
            <ul aria-label={t("pick")} className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
              {products.map((p, i) => (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={i === idx}
                    aria-label={p.name}
                    onClick={() => setIdx(i)}
                    className={cn("relative block aspect-[4/3] w-full overflow-hidden rounded-xl border-2 bg-deep-800 transition-[opacity,border-color]", i === idx ? "border-aqua-400" : "border-transparent opacity-60 hover:opacity-100")}
                  >
                    {p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="160px" className="object-cover" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <FocusInfo key={product.id} product={product} />
      </div>
    </section>
  );
}

function FocusInfo({ product }: { product: CatalogProduct }) {
  const reduced = useReducedMotion();
  const t = useTranslations("home.focus");
  const ts = useTranslations("catalog.specs");
  const { format } = useMoney();
  const { add, pending } = useCart();
  const { variants } = useLiveStock(product.id, product.variants);
  const variant = variants.find((v) => v.stock > 0) ?? variants[0];
  const numeric = Object.entries(product.specs).filter(([k, v]) => typeof v === "number" && ts.has(k)).slice(0, 4) as [string, number][];
  return (
    <motion.div className="min-w-0" initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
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
        </motion.div>
  );
}
