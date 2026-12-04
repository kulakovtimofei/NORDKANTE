"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const HeroCanvas = dynamic(() => import("./hero-canvas"), { ssr: false });

function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/**
 * Lazy, client-only wrapper: loads three.js only on ≥768px screens, after the page is idle,
 * pauses rendering when off-screen and freezes motion for prefers-reduced-motion.
 */
export function HeroScene({ slide = 0 }: { slide?: number }) {
  const wide = useMedia("(min-width: 768px)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!wide) return;
    // Idle callbacks can starve while other animations run every frame — cap the wait.
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => setReady(true), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(() => setReady(true), 200);
    return () => clearTimeout(id);
  }, [wide]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="relative size-full" aria-hidden="true">
      {wide && ready && <HeroCanvas slide={slide} animate={!reduced} active={visible} />}
    </div>
  );
}
