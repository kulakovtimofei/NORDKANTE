"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { MessageCircle } from "lucide-react";
import { useUI } from "@/store/ui";
import { QUICK_INTENTS } from "@/lib/assistant/intents";
import dynamic from "next/dynamic";

const NordCanvas = dynamic(() => import("@/components/three/nord-model"), { ssr: false });

/**
 * Big Nord in the hero: greets, offers quick trips and opens the chat. While this block is on
 * screen the floating Nord hides; once scrolled away the figure "jumps" into the floating
 * window (shared layoutId "nord-guide" with MascotChat).
 */
export function HeroGuide() {
  const t = useTranslations("assistant");
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [here, setHere] = useState(true);
  const setHeroGuide = useUI((s) => s.setHeroGuide);
  const setGuideOpen = useUI((s) => s.setGuideOpen);
  const askGuide = useUI((s) => s.askGuide);
  const open = useUI((s) => s.guideOpen);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHere(e.isIntersecting && e.intersectionRatio > 0.45), { threshold: [0, 0.45, 1] });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // Only while the figure is actually rendered (≥768px, see the hero layout).
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)").matches;
    setHeroGuide(here && wide);
    return () => setHeroGuide(false);
  }, [here, setHeroGuide]);

  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 22 };
  return (
    <div ref={ref} className="relative flex size-full flex-col items-center justify-end">
      {/* speech bubble */}
      <motion.div
        initial={reduced ? false : { opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: here && !open ? 1 : 0, y: 0, scale: 1 }}
        style={{ pointerEvents: here && !open ? "auto" : "none" }}
        transition={{ duration: 0.4, delay: reduced ? 0 : 0.6 }}
        className="absolute top-[4%] left-0 z-10 w-[min(100%,340px)] rounded-2xl rounded-bl-sm border border-foam-50/15 bg-abyss-950/75 p-4 text-foam-50 shadow-2xl backdrop-blur-xl xl:left-[4%]"
      >
        <p className="text-sm leading-relaxed">{t("heroHello")}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={t("suggestions")}>
          {QUICK_INTENTS.map((k) => (
            <li key={k}>
              <button
                type="button"
                onClick={() => askGuide(k)}
                className="rounded-full border border-foam-50/20 px-3 py-1.5 text-xs transition-colors hover:border-aqua-400 hover:bg-aqua-400 hover:text-abyss-950"
              >
                {t(`quick.${k}`)}
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setGuideOpen(!open)}
          aria-expanded={open}
          className="mt-3 inline-flex items-center gap-2 rounded-full bg-aqua-400 px-4 py-2 text-sm font-semibold text-abyss-950 transition-colors hover:bg-aqua-200"
        >
          <MessageCircle className="size-4" aria-hidden="true" /> {t("heroCta")}
        </button>
      </motion.div>

      {/* the figure; leaves for the floating window when this block scrolls away */}
      {/* While the chat is open it docks bottom-right, so Nord steps aside to the left. */}
      <div className={`relative flex h-[88%] w-full ${open ? "justify-start" : "justify-end"}`}>
        {here && (
          <motion.div layout layoutId="nord-guide" transition={spring} className={`relative h-full ${open ? "w-[45%]" : "w-[70%]"}`}>
            <NordCanvas animate={!reduced} active={here} />
          </motion.div>
        )}
      </div>
    </div>
  );
}
