"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { HeroScene } from "@/components/three/hero-scene";
import { Price } from "@/components/product/price";
import { cn } from "@/lib/utils";
import { motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { useDesktopFx } from "@/lib/motion/use-desktop-fx";

export type HeroSlide = {
  key: "s0" | "s1" | "s2" | "s3";
  href: string | { pathname: string; query?: Record<string, string> };
  secondaryHref: string | { pathname: string; query?: Record<string, string> };
  /** Crop + colour grade of the shared lake photo for this slide */
  photo: { position: string; grade: string; filter?: string };
  product: { slug: string; name: string; brand: string | null; price: number; compareAt: number | null; image: string | null } | null;
};

const DURATION = 7000;

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export function HeroSlider({ slides }: { slides: HeroSlide[] }) {
  const t = useTranslations("home.hero");
  const tc = useTranslations("common");
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [cycle, setCycle] = useState(0); // restarts progress animation
  const touch = useRef<number | null>(null);
  const paused = hovered || userPaused || reduced;
  const desktopFx = useDesktopFx();
  // Pointer parallax (springy) + scroll parallax for the photo stack.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 });
  const sy = useSpring(my, { stiffness: 60, damping: 20 });
  const { scrollY } = useScroll();
  const px = useTransform(sx, (v) => v * -24);
  const py = useTransform([sy, scrollY], ([v, s]: number[]) => v * -16 + Math.min(s, 1200) * 0.3);
  const n = slides.length;

  const go = useCallback(
    (i: number) => {
      setIndex(((i % n) + n) % n);
      setCycle((c) => c + 1);
    },
    [n],
  );

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => go(index + 1), DURATION);
    return () => clearTimeout(id);
  }, [index, paused, go, cycle]);

  const slide = slides[index];
  const title = t(`slides.${slide.key}.title`);
  const words = title.split(" ");

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t("label")}
      className="grain relative -mt-16 overflow-hidden md:-mt-20"
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1);
        if (e.key === "ArrowLeft") go(index - 1);
      }}
      onPointerMove={(e) => {
        if (!desktopFx) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
        my.set(((e.clientY - r.top) / r.height) * 2 - 1);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 50) go(index + (dx < 0 ? 1 : -1));
        touch.current = null;
      }}
    >
      {/* Photo layers (crossfade + Ken Burns); on desktop the whole stack follows the pointer and scroll */}
      <motion.div aria-hidden="true" className="absolute -inset-[4%]" style={desktopFx ? { x: px, y: py } : undefined}>
        {slides.map((s, i) => (
          <div key={s.key} className={cn("absolute inset-0 transition-opacity duration-1000", i === index ? "opacity-100" : "opacity-0")}>
            <div
              key={i === index ? cycle : "idle"}
              className={cn("absolute inset-0", i === index && !reduced && "animate-[kenburns_9s_ease-out_forwards]")}
            >
              <Image
                src="/images/hero/misty-lake.webp"
                alt=""
                fill
                priority={i === 0}
                sizes="100vw"
                className="object-cover"
                style={{ objectPosition: s.photo.position, filter: s.photo.filter }}
              />
              <div className="absolute inset-0" style={{ background: s.photo.grade }} />
            </div>
          </div>
        ))}
      </motion.div>
      {/* Drifting mist over the water (desktop only) */}
      {desktopFx && (
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[-20%] bottom-[18%] h-[30%] bg-[radial-gradient(50%_50%_at_50%_50%,rgba(238,246,244,0.16),transparent_70%)] blur-2xl"
          animate={{ x: ["-6%", "6%", "-6%"], opacity: [0.5, 0.85, 0.5] }}
          transition={{ duration: 24, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-r from-abyss-950/90 via-abyss-950/50 to-transparent" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid min-h-[100svh] w-full max-w-[1440px] items-center gap-6 px-4 pt-28 pb-28 md:grid-cols-[1fr_1fr] md:px-10 xl:grid-cols-[1.05fr_1fr]">
        <div
          key={`${slide.key}-${cycle}`}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} / ${n}`}
          className="space-y-7" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        >
          <p className="font-display text-sm tracking-[0.08em] text-aqua-400 uppercase sm:text-base">{tc("slogan")}</p>
          <p className={cn("font-mono text-xs tracking-[0.3em] text-aqua-200 uppercase", !reduced && "animate-in fade-in duration-700")}>
            {t(`slides.${slide.key}.eyebrow`)}
          </p>
          <h1 className="text-display max-w-5xl pt-[0.12em] text-[clamp(2.4rem,7.5vw,6.5rem)] md:text-[clamp(2.4rem,5.4vw,6.25rem)]">
            {words.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <span
                  className={cn("inline-block bg-gradient-to-br from-foam-50 to-aqua-200 bg-clip-text text-transparent", !reduced && "animate-[wordup_0.8s_cubic-bezier(0.2,0.7,0.2,1)_both]")}
                  style={{ animationDelay: `${120 + i * 90}ms` }}
                >
                  {w}
                </span>
                {i < words.length - 1 && " "}
              </span>
            ))}
          </h1>
          <p className={cn("max-w-xl text-lg text-pebble-400", !reduced && "animate-in fade-in slide-in-from-bottom-2 duration-700 [animation-delay:400ms] [animation-fill-mode:both]")}>
            {t(`slides.${slide.key}.subtitle`)}
          </p>
          {slide.product && (
            <ProductGlassCard slide={slide} reduced={reduced} label={t("featured")} sr={t("view")} className="w-full max-w-xs md:hidden" onHover={setHovered} />
          )}
          <div className={cn("flex flex-wrap gap-3", !reduced && "animate-in fade-in slide-in-from-bottom-2 duration-700 [animation-delay:550ms] [animation-fill-mode:both]")}>
            <Button size="lg" asChild className={slide.key === "s3" ? "bg-buoy-500 text-abyss-950 hover:bg-buoy-500/90" : undefined}>
              <Link href={slide.href as never}>{t(`slides.${slide.key}.cta`)}</Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link href={slide.secondaryHref as never}>{t(`slides.${slide.key}.secondary`)}</Link>
            </Button>
          </div>
        </div>

        <div className="relative hidden aspect-square w-full md:block md:max-h-[70svh] md:self-center">
          <HeroScene slide={index} />
          {slide.product && <ProductGlassCard slide={slide} reduced={reduced} label={t("featured")} sr={t("view")} className="absolute right-2 bottom-2 w-64 xl:right-6 xl:bottom-6" onHover={setHovered} />}
        </div>
      </div>

      {/* Controls */}
      <div className="absolute inset-x-0 bottom-0 z-20">
        <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 pb-6 md:px-10" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
          <p className="font-mono text-sm text-foam-50" aria-live="polite">
            {String(index + 1).padStart(2, "0")} <span className="text-pebble-400">/ {String(n).padStart(2, "0")}</span>
          </p>
          <ul className="flex flex-1 gap-2">
            {slides.map((s, i) => (
              <li key={s.key} className="flex-1">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={t("goTo", { n: i + 1, title: t(`slides.${s.key}.title`) })}
                  aria-current={i === index}
                  className="group block w-full py-3"
                >
                  <span className="block h-0.5 overflow-hidden rounded-full bg-foam-50/20">
                    <span
                      key={i === index ? cycle : "x"}
                      className={cn(
                        "block h-full origin-left bg-aqua-400",
                        i < index && "scale-x-100",
                        i > index && "scale-x-0",
                        i === index && (paused ? "scale-x-100 opacity-70" : "animate-[progress_7s_linear_forwards]"),
                      )}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-1">
            <button type="button" onClick={() => setUserPaused((p) => !p)} aria-label={userPaused ? t("play") : t("pause")} className="grid size-10 place-items-center rounded-full border border-foam-50/20 hover:border-aqua-400">
              {userPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
            </button>
            <button type="button" onClick={() => go(index - 1)} aria-label={t("prev")} className="grid size-10 place-items-center rounded-full border border-foam-50/20 hover:border-aqua-400">
              <ChevronLeft className="size-4" />
            </button>
            <button type="button" onClick={() => go(index + 1)} aria-label={t("next")} className="grid size-10 place-items-center rounded-full border border-foam-50/20 hover:border-aqua-400">
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      </div>
      <a href="#home-usp" className="absolute bottom-20 left-1/2 z-20 hidden -translate-x-1/2 text-pebble-400 hover:text-aqua-400 md:block" aria-label={t("scroll")}>
        <ChevronDown className={cn("size-6", !reduced && "animate-bounce")} />
      </a>
    </section>
  );
}

function ProductGlassCard({
  slide,
  reduced,
  label,
  sr,
  className,
  onHover,
}: {
  slide: HeroSlide;
  reduced: boolean;
  label: string;
  sr: string;
  className?: string;
  onHover: (v: boolean) => void;
}) {
  const p = slide.product!;
  return (
    <Link
      key={`card-${slide.key}`}
      href={`/product/${p.slug}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      className={cn(
        "flex items-center gap-3 rounded-[16px] border border-foam-50/15 bg-foam-50/10 p-3 text-foam-50 shadow-2xl backdrop-blur-xl transition-colors hover:border-aqua-400/60",
        !reduced && "animate-in fade-in slide-in-from-right-4 duration-700 [animation-delay:700ms] [animation-fill-mode:both]",
        className,
      )}
    >
      <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-deep-800">
        {p.image && <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="font-mono text-[10px] tracking-[0.2em] text-aqua-400 uppercase">{label}</p>
        <p className="truncate text-sm font-semibold">{p.name}</p>
        <Price price={p.price} compareAt={p.compareAt} className="mt-0.5" />
        <span className="sr-only">{sr}</span>
      </div>
    </Link>
  );
}
