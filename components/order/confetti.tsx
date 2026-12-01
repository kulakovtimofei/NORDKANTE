"use client";

import { useEffect } from "react";

export function Confetti() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    import("canvas-confetti").then(({ default: confetti }) => {
      const colors = ["#6fd3c8", "#b9ece6", "#eef6f4", "#ff6b4a"];
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.3 }, colors, disableForReducedMotion: true });
      setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0 }, colors }), 300);
      setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1 }, colors }), 500);
    });
  }, []);
  return null;
}
