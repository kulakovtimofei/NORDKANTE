"use client";

import { useEffect } from "react";
import { animate, inView, stagger } from "motion";
import { useDesktopFx } from "@/lib/motion/use-desktop-fx";

/**
 * Desktop-only scroll choreography for the sections of the nearest <main>:
 * each section rises in, and the items of its first list follow in a stagger.
 * Runs only in JS on large pointer screens without reduced motion, so content is never hidden otherwise.
 */
export function ScrollReveal({ skipFirst = true }: { skipFirst?: boolean }) {
  const enabled = useDesktopFx();

  useEffect(() => {
    if (!enabled) return;
    const main = document.querySelector("main");
    if (!main) return;
    const sections = [...main.querySelectorAll<HTMLElement>(":scope > section")].slice(skipFirst ? 1 : 0);
    const stops: (() => void)[] = [];
    // Only elements this effect styled get reset on cleanup (never e.g. Radix's hidden native checkbox, which is opacity 0 by design).
    const touched = new Set<HTMLElement>();

    for (const section of sections) {
      // Already on screen at mount → leave it alone (no flash).
      if (section.getBoundingClientRect().top < window.innerHeight * 0.9) continue;
      const items = [...(section.querySelector("ul")?.children ?? [])] as HTMLElement[];
      // Heading group: eyebrow → title (curtain reveal) → subtitle, in sequence.
      const title = section.querySelector<HTMLElement>("h2");
      const heads = [section.querySelector<HTMLElement>(".eyebrow"), title, title?.nextElementSibling as HTMLElement | null].filter(
        (el): el is HTMLElement => !!el && !items.some((i) => i.contains(el)),
      );
      // Background photo (aria-hidden layer with an <img>): slow settle-in zoom.
      const bg = section.querySelector<HTMLElement>(":scope > [aria-hidden='true'] img");
      // Move the content, never the section itself: its background must stay put, or a gap flashes between blocks.
      heads.forEach((el) => {
        el.style.opacity = "0";
        el.style.transform = "translateY(24px)";
      });
      if (title) title.style.clipPath = "inset(0 0 100% 0)";
      items.forEach((el) => {
        el.style.opacity = "0";
        el.style.transform = "translateY(28px)";
      });
      if (bg) bg.style.transform = "scale(1.08)";
      [...heads, ...items].forEach((el) => touched.add(el));
      if (bg) touched.add(bg);
      stops.push(
        inView(
          section,
          () => {
            const ease = [0.2, 0.7, 0.2, 1] as const;
            if (heads.length) animate(heads, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.7, delay: stagger(0.12), ease });
            if (title) animate(title, { clipPath: "inset(0 0 0% 0)" }, { duration: 0.9, delay: 0.1, ease });
            if (items.length) animate(items, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.7, delay: stagger(0.07, { startDelay: 0.3 }), ease });
            if (bg) animate(bg, { transform: "scale(1)" }, { duration: 1.8, ease });
          },
          { amount: 0.15 },
        ),
      );
    }
    return () => {
      stops.forEach((s) => s());
      touched.forEach((el) => {
        el.style.opacity = "";
        el.style.transform = "";
        el.style.clipPath = "";
      });
    };
  }, [enabled, skipFirst]);

  return null;
}
