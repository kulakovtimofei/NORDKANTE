"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export function Gallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const t = useTranslations("product.media");
  const tc = useTranslations("common.actions");
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState<string | null>(null);
  const touch = useRef<number | null>(null);
  const n = images.length;
  const go = (d: number) => setI((x) => (x + d + n) % n);
  const img = images[i];
  if (!img) return null;

  const swipe = {
    onTouchStart: (e: React.TouchEvent) => (touch.current = e.touches[0].clientX),
    onTouchEnd: (e: React.TouchEvent) => {
      if (touch.current === null) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      touch.current = null;
    },
  };

  return (
    <div className="flex size-full flex-col gap-3 md:flex-row-reverse">
      <button
        type="button"
        onClick={() => setOpen(true)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`);
        }}
        onMouseLeave={() => setOrigin(null)}
        aria-label={t("zoom")}
        className="group relative flex-1 cursor-zoom-in overflow-hidden rounded-[16px] bg-deep-800"
        {...swipe}
      >
        <Image
          src={img.url}
          alt={img.alt || name}
          fill
          priority
          sizes="(min-width:1024px) 55vw, 100vw"
          className="object-cover transition-transform duration-300 motion-reduce:transition-none"
          style={origin ? { transformOrigin: origin, transform: "scale(1.8)" } : undefined}
        />
        <Expand className="absolute right-3 bottom-3 size-5 text-foam-50/70" aria-hidden="true" />
      </button>
      {n > 1 && (
        <ul className="flex gap-2 md:w-20 md:flex-col" aria-label={t("label")}>
          {images.map((im, k) => (
            <li key={im.url + k}>
              <button
                type="button"
                onClick={() => setI(k)}
                aria-label={t("thumb", { n: k + 1 })}
                aria-current={k === i}
                className={cn("relative block aspect-square w-16 overflow-hidden rounded-xl ring-2 md:w-20", k === i ? "ring-aqua-400" : "ring-transparent opacity-70 hover:opacity-100")}
              >
                <Image src={im.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={tc("close")} className="h-[90svh] max-w-6xl bg-abyss-950 p-0" onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}>
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">{t("imageOf", { n: i + 1, total: n })}</DialogDescription>
          <div className="relative size-full" {...swipe}>
            <Image src={img.url} alt={img.alt || name} fill sizes="100vw" className="object-contain" />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={t("prevImage")} className="absolute top-1/2 left-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-abyss-950/70">
                  <ChevronLeft />
                </button>
                <button type="button" onClick={() => go(1)} aria-label={t("nextImage")} className="absolute top-1/2 right-3 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-abyss-950/70">
                  <ChevronRight />
                </button>
              </>
            )}
            <p className="absolute bottom-3 left-1/2 -translate-x-1/2 font-mono text-xs text-pebble-400">{i + 1} / {n}</p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
