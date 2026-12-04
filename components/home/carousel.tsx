"use client";

import { Children, useCallback, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Lightweight scroll-snap carousel: swipe/trackpad native, buttons for pointer & keyboard users. */
/**
 * Infinite scroll-snap carousel: the slides are rendered three times and the track silently
 * re-centres on the middle copy, so swiping/scrolling never hits an end. Clones are inert
 * (hidden from assistive tech and keyboard).
 */
export function Carousel({
  children,
  prevLabel,
  nextLabel,
  label,
  itemClassName = "w-[72%] sm:w-[44%] md:w-[31%] xl:w-[23.5%]",
  tone = "dark",
}: {
  children: React.ReactNode;
  prevLabel: string;
  nextLabel: string;
  label: string;
  itemClassName?: string;
  tone?: "dark" | "light";
}) {
  const track = useRef<HTMLUListElement>(null);
  const items = Children.toArray(children);
  const loop = items.length > 2;

  // One copy's width = distance between the first slide of copy 1 and of copy 2.
  const setWidth = useCallback(() => {
    const el = track.current;
    if (!el || !loop) return 0;
    const lis = el.children;
    return (lis[items.length] as HTMLElement).offsetLeft - (lis[0] as HTMLElement).offsetLeft;
  }, [items.length, loop]);

  const recentre = useCallback(() => {
    const el = track.current;
    const w = setWidth();
    if (!el || !w) return;
    if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
    else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
  }, [setWidth]);

  useEffect(() => {
    const el = track.current;
    if (!el || !loop) return;
    el.scrollLeft = setWidth();
    let t = 0;
    // Re-centre once scrolling settles (jumping mid-scroll fights snap and momentum).
    const onScroll = () => {
      clearTimeout(t);
      t = window.setTimeout(recentre, 120);
    };
    const ro = new ResizeObserver(() => (el.scrollLeft = setWidth()));
    ro.observe(el);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      clearTimeout(t);
      ro.disconnect();
      el.removeEventListener("scroll", onScroll);
    };
  }, [loop, recentre, setWidth]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    recentre();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };

  const btn = cn(
    "grid size-11 place-items-center rounded-full border transition-colors disabled:opacity-30",
    tone === "dark" ? "border-border hover:border-aqua-400 hover:text-aqua-400" : "border-abyss-950/20 hover:bg-abyss-950 hover:text-aqua-400",
  );
  const copies = loop ? [0, 1, 2] : [1];

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="flex justify-end gap-2">
        <button type="button" className={btn} onClick={() => scroll(-1)} aria-label={prevLabel}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" className={btn} onClick={() => scroll(1)} aria-label={nextLabel}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-6 pb-6 [scrollbar-width:none] sm:gap-5 md:-mx-10 md:scroll-px-10 md:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {copies.map((c) =>
          items.map((child, i) => (
            <li key={`${c}-${i}`} className={cn("flex shrink-0 snap-start *:w-full", itemClassName)} aria-hidden={c !== 1 || undefined} inert={c !== 1 || undefined}>
              {child}
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
