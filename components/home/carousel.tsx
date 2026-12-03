"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/** Lightweight scroll-snap carousel: swipe/trackpad native, buttons for pointer & keyboard users. */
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
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: reduce ? "auto" : "smooth" });
  };

  const btn = cn(
    "grid size-11 place-items-center rounded-full border transition-colors disabled:opacity-30",
    tone === "dark" ? "border-border hover:border-aqua-400 hover:text-aqua-400" : "border-abyss-950/20 hover:bg-abyss-950 hover:text-aqua-400",
  );

  return (
    <div className="relative" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="mb-4 flex justify-end gap-2">
        <button type="button" className={btn} onClick={() => scroll(-1)} disabled={edges.start} aria-label={prevLabel}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" className={btn} onClick={() => scroll(1)} disabled={edges.end} aria-label={nextLabel}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:gap-5 md:-mx-10 md:scroll-px-10 md:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {Children.map(children, (child) => (
          <li className={cn("flex shrink-0 snap-start *:w-full", itemClassName)}>{child}</li>
        ))}
      </ul>
    </div>
  );
}
