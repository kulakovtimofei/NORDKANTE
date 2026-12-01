"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Box, ImageIcon, Minus, Plus, Radio, Truck, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useMoney, useStore } from "@/components/providers/store-provider";
import { useLiveStock } from "@/lib/data/use-live-stock";
import { variantStockState, type CatalogProduct, type CatalogVariant } from "@/lib/catalog/types";
import { formatNumber } from "@/lib/format/money";
import { requestStockNotification } from "@/actions/notify";
import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { WishlistButton } from "@/components/wishlist/wishlist-provider";
import { Gallery } from "./gallery";
import { Price } from "./price";
import { Stars } from "./stars";
import { StockIndicator } from "./stock-badge";
import { VariantPicker } from "./variant-picker";
import { cn } from "@/lib/utils";

const Viewer3D = dynamic(() => import("./viewer-3d"), {
  ssr: false,
  loading: () => <div className="grid size-full place-items-center bg-deep-800"><span className="size-10 animate-spin rounded-full border-2 border-aqua-400 border-t-transparent" /></div>,
});

type Tab = "photos" | "3d" | "video";

/** Adds working days (Mon–Fri) to a date. */
function addWorkdays(from: Date, days: number) {
  const d = new Date(from);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) added++;
  }
  return d;
}

export function ProductDetail({ product, specLabels }: { product: CatalogProduct; specLabels: Record<string, string> }) {
  const t = useTranslations("product");
  const tc = useTranslations("common");
  const fmt = useFormatter();
  const locale = useLocale();
  const { format } = useMoney();
  const { freeShippingThreshold } = useStore();
  const { variants, live } = useLiveStock(product.id, product.variants);
  const [variantId, setVariantId] = useState(() => (product.variants.find((v) => v.stock > 0) ?? product.variants[0]).id);
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const [qty, setQty] = useState(1);
  const has3d = product.model3d !== "none";
  const [tab, setTab] = useState<Tab>("photos");
  const state = variantStockState(variant);
  const maxQty = Math.max(1, Math.min(variant.stock, 10));
  const quantity = Math.min(qty, maxQty);

  // Sticky mini bar when the main CTA scrolls away
  const cta = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);
  useEffect(() => {
    const el = cta.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Delivery estimate (computed client-side to avoid stale prerender dates)
  const [now] = useState(() => new Date());
  const std = [addWorkdays(now, 2), addWorkdays(now, 5)];
  const exp = addWorkdays(now, 2);
  const day = (d: Date) => fmt.dateTime(d, { weekday: "short", day: "numeric", month: "short" });

  const tabs: { id: Tab; label: string; Icon: typeof ImageIcon; enabled: boolean }[] = [
    { id: "photos", label: t("media.photos"), Icon: ImageIcon, enabled: true },
    { id: "3d", label: t("media.view3d"), Icon: Box, enabled: has3d },
    { id: "video", label: t("media.video"), Icon: Video, enabled: true },
  ];
  const specEntries = Object.entries(product.specs);
  const specValue = (k: string, v: string | number) => specLabels[`${k}.${v}`] ?? (typeof v === "number" ? formatNumber(v, locale) : v);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-12">
      {/* Media */}
      <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
        <div role="tablist" aria-label={t("media.label")} className="mb-3 inline-flex max-w-full flex-wrap rounded-full border border-border p-1">
          {tabs.filter((x) => x.enabled).map(({ id, label, Icon }) => (
            <button
              key={id}
              role="tab"
              id={`tab-${id}`}
              aria-selected={tab === id}
              aria-controls={`panel-${id}`}
              onClick={() => setTab(id)}
              className={cn("flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors", tab === id ? "bg-aqua-400 text-abyss-950" : "hover:text-aqua-400")}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="aspect-square overflow-hidden rounded-[16px] lg:aspect-[5/4]">
          {tab === "photos" && <Gallery images={product.images} name={product.name} />}
          {tab === "3d" && <Viewer3D type={product.model3d} modelUrl={null} color={variant.colorHex} name={product.name} />}
          {tab === "video" && (
            <div className="grain relative grid size-full place-items-center bg-deep-800 text-center">
              <div className="relative z-10 space-y-3">
                <Video className="mx-auto size-10 text-aqua-400" aria-hidden="true" />
                <p className="text-pebble-400">{t("media.videoSoon")}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Buy box */}
      <div className="min-w-0 space-y-6">
        <div>
          {product.brand && <p className="text-xs tracking-[0.2em] text-pebble-400 uppercase">{product.brand.name}</p>}
          <h1 className="text-display mt-2 text-[clamp(2rem,4vw,3.25rem)]">{product.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-pebble-400">
            {product.ratingCount > 0 ? (
              <a href="#reviews" className="flex items-center gap-2 hover:text-aqua-400">
                <Stars rating={product.rating} label={tc("ratingLabel", { rating: product.rating.toFixed(1) })} />
                {tc("reviews", { count: product.ratingCount })}
              </a>
            ) : (
              <span>{t("noRating")}</span>
            )}
            <span className="font-mono text-xs">{t("sku")}: {variant.sku}</span>
          </p>
        </div>

        <div>
          <Price price={variant.price} compareAt={product.compareAt} size="lg" />
          <p className="mt-1 text-xs text-pebble-400">
            {t("vatIncluded")} · {t("installments", { amount: format(Math.ceil(variant.price / 4)) })}
          </p>
        </div>

        <VariantPicker variants={variants} selected={variant} onSelect={(v: CatalogVariant) => setVariantId(v.id)} />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <StockIndicator state={state} count={variant.stock} />
          {live && (
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-aqua-400">
              <Radio className="size-3.5 animate-pulse" aria-hidden="true" />
              {t("liveStock")}
            </span>
          )}
        </div>

        {state === "out_of_stock" ? (
          <NotifyForm variantId={variant.id} />
        ) : (
          <div ref={cta} className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center rounded-full border border-input" role="group" aria-label={t("quantity")}>
                <button type="button" onClick={() => setQty(Math.max(1, quantity - 1))} disabled={quantity <= 1} aria-label={t("decrease")} className="grid size-12 place-items-center disabled:opacity-30">
                  <Minus className="size-4" />
                </button>
                <output aria-live="polite" className="w-8 text-center font-mono">{quantity}</output>
                <button type="button" onClick={() => setQty(Math.min(maxQty, quantity + 1))} disabled={quantity >= maxQty} aria-label={t("increase")} className="grid size-12 place-items-center disabled:opacity-30">
                  <Plus className="size-4" />
                </button>
              </div>
              <AddToCartButton variantId={variant.id} quantity={quantity} name={product.name} className="order-last h-12 min-w-0 shrink basis-full whitespace-normal sm:order-none sm:flex-1 sm:basis-40" />
              <WishlistButton productId={product.id} name={product.name} iconClassName="size-5" className="ml-auto grid h-12 w-14 place-items-center rounded-full border border-current/30 hover:bg-foreground/10 sm:ml-0" />
            </div>
          </div>
        )}

        <div className="space-y-1 rounded-[16px] border border-border p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold"><Truck className="size-4 text-aqua-400" aria-hidden="true" />{t("delivery.title")}</p>
          <p className="text-pebble-400" suppressHydrationWarning>{t("delivery.standard", { from: day(std[0]), to: day(std[1]) })}</p>
          <p className="text-pebble-400" suppressHydrationWarning>{t("delivery.express", { date: day(exp) })}</p>
          <p className="text-xs text-aqua-400">{t("delivery.free", { amount: format(freeShippingThreshold, 0) })}</p>
        </div>

        <Accordion type="multiple" defaultValue={["description"]}>
          <AccordionItem value="description">
            <AccordionTrigger>{t("tabs.description")}</AccordionTrigger>
            <AccordionContent className="space-y-3 leading-relaxed text-pebble-400">
              <p>{product.description}</p>
              <ul className="space-y-1.5">
                {product.features.map((f) => (
                  <li key={f} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-aqua-400" aria-hidden="true" />{f}</li>
                ))}
              </ul>
            </AccordionContent>
          </AccordionItem>
          {specEntries.length > 0 && (
            <AccordionItem value="specs">
              <AccordionTrigger>{t("tabs.specs")}</AccordionTrigger>
              <AccordionContent>
                <dl className="divide-y divide-border rounded-xl border border-border">
                  {specEntries.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-2 gap-4 px-3 py-2.5">
                      <dt className="text-pebble-400">{specLabels[k] ?? k}</dt>
                      <dd className="font-mono">{specValue(k, v)}</dd>
                    </div>
                  ))}
                </dl>
              </AccordionContent>
            </AccordionItem>
          )}
          <AccordionItem value="box">
            <AccordionTrigger>{t("tabs.box")}</AccordionTrigger>
            <AccordionContent className="text-pebble-400">
              <ul className="list-inside list-disc space-y-1">
                <li>{t("box.item", { name: product.name })}</li>
                {["tent", "sleepingbag", "rod"].includes(product.model3d) && <li>{t("box.bag")}</li>}
                <li>{t("box.manual")}</li>
              </ul>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="shipping">
            <AccordionTrigger>{t("tabs.shipping")}</AccordionTrigger>
            <AccordionContent className="text-pebble-400">{t("shippingText", { amount: format(freeShippingThreshold, 0) })}</AccordionContent>
          </AccordionItem>
          <AccordionItem value="warranty">
            <AccordionTrigger>{t("tabs.warranty")}</AccordionTrigger>
            <AccordionContent className="text-pebble-400">{t("warrantyText")}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      {/* Sticky mini add-to-cart */}
      <div
        aria-hidden={!showSticky}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-border bg-abyss-950/90 backdrop-blur-xl transition-transform duration-300",
          showSticky && state !== "out_of_stock" ? "translate-y-0" : "pointer-events-none translate-y-full",
        )}
      >
        <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 md:px-10">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{product.name}</p>
            <Price price={variant.price} compareAt={product.compareAt} />
          </div>
          <AddToCartButton variantId={variant.id} quantity={quantity} name={product.name} size="default" tabIndex={showSticky ? 0 : -1} />
        </div>
      </div>
    </div>
  );
}

function NotifyForm({ variantId }: { variantId: string }) {
  const t = useTranslations("product.notify");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "ok" | "error" | "invalid">("idle");
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-2 rounded-[16px] border border-border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await requestStockNotification({ variantId, email, locale });
          setStatus(r.ok ? "ok" : r.error === "invalid" ? "invalid" : "error");
        });
      }}
    >
      <p className="font-semibold">{t("title")}</p>
      {status === "ok" ? (
        <p role="status" className="text-sm text-aqua-400">{t("success")}</p>
      ) : (
        <>
          <div className="flex gap-2">
            <label htmlFor="notify-email" className="sr-only">{t("email")}</label>
            <input id="notify-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("email")} autoComplete="email" className="h-11 min-w-0 flex-1 rounded-full border border-input bg-transparent px-4 text-sm" />
            <Button type="submit" disabled={pending}>{t("submit")}</Button>
          </div>
          <p className="text-xs text-pebble-400">{t("consent")}</p>
          {status !== "idle" && <p role="alert" className="text-sm text-buoy-500">{status === "invalid" ? t("invalid") : t("error")}</p>}
        </>
      )}
    </form>
  );
}
