"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";

/** Brand story with a subtle scroll parallax (disabled under prefers-reduced-motion). */
export function BrandStory({ image }: { image: string | null }) {
  const t = useTranslations("home.story");
  const bg = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const el = bg.current;
        if (!el?.parentElement) return;
        const r = el.parentElement.getBoundingClientRect();
        el.style.transform = `translate3d(0, ${(r.top + r.height / 2 - window.innerHeight / 2) * -0.15}px, 0) scale(1.2)`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  const stats = ["s0", "s1", "s2"] as const;
  return (
    <section aria-labelledby="home-story" className="grain relative overflow-hidden bg-abyss-950 text-foam-50">
      {image && (
        <div ref={bg} className="absolute inset-0 scale-[1.2] will-change-transform" aria-hidden="true">
          <Image src={image} alt="" fill sizes="100vw" className="object-cover opacity-35" />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-abyss-950/70 via-abyss-950/40 to-abyss-950" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-[1100px] px-4 py-20 md:px-10 md:py-32">
        <p className="mb-3 font-mono text-xs tracking-[0.25em] text-aqua-400 uppercase">{t("eyebrow")}</p>
        <h2 id="home-story" className="text-display text-[clamp(2rem,5vw,4rem)] hyphens-auto">{t("title")}</h2>
        <blockquote className="mt-8 border-l-2 border-aqua-400 pl-6 text-xl leading-relaxed md:text-2xl">
          <p>“{t("quote")}”</p>
          <footer className="mt-3 text-sm text-pebble-400">— {t("author")}</footer>
        </blockquote>
        <dl className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s}>
              <dt className="text-sm text-pebble-400">{t(`stats.${s}.label`)}</dt>
              <dd className="font-display text-5xl text-aqua-400">{t(`stats.${s}.value`)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
