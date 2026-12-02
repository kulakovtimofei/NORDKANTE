"use client";

import { useSyncExternalStore } from "react";

/** Rich motion (parallax, tilt, scroll reveals) only on large screens with a mouse and no reduced-motion preference. */
const QUERY = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function useDesktopFx() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(QUERY);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
