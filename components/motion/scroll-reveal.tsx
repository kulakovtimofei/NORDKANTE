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

    for (const section of sections) {
      // Already on screen at mount → leave it alone (no flash).
      if (section.getBoundingClientRect().top < window.innerHeight * 0.9) continue;
      const items = [...(section.querySelector("ul")?.children ?? [])] as HTMLElement[];
      // Move the content, never the section itself: its background must stay put, or a gap flashes between blocks.
      const inner = ([...section.children].find((c) => !c.hasAttribute("aria-hidden")) as HTMLElement | undefined) ?? section;
      inner.style.opacity = "0";
      inner.style.transform = "translateY(56px)";
      items.forEach((el) => {
        el.style.opacity = "0";
        el.style.transform = "translateY(40px) scale(0.97)";
      });
      stops.push(
        inView(
          section,
          () => {
            animate(inner, { opacity: 1, transform: "translateY(0px)" }, { duration: 0.9, ease: [0.2, 0.7, 0.2, 1] });
            if (items.length)
              animate(items, { opacity: 1, transform: "translateY(0px) scale(1)" }, { duration: 0.7, delay: stagger(0.07, { startDelay: 0.15 }), ease: [0.2, 0.7, 0.2, 1] });
          },
          { amount: 0.15 },
        ),
      );
    }
    return () => {
      stops.forEach((s) => s());
      for (const section of sections) {
        for (const el of [section, ...section.children] as HTMLElement[]) {
          el.style.opacity = "";
          el.style.transform = "";
        }
        [...(section.querySelector("ul")?.children ?? [])].forEach((el) => {
          (el as HTMLElement).style.opacity = "";
          (el as HTMLElement).style.transform = "";
        });
      }
    };
  }, [enabled, skipFirst]);

  return null;
}
