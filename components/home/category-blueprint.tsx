"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const BlueprintIcon = dynamic(() => import("@/components/three/blueprint/blueprint-icons").then((m) => m.BlueprintIcon), { ssr: false });
const BlueprintCanvasImpl = dynamic(() => import("@/components/three/blueprint/blueprint-icons").then((m) => m.BlueprintCanvas), { ssr: false });

function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(prefers-reduced-motion: reduce)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
}

/** Blueprint grid backdrop + the 3D line drawing for one category card. Hovering the card spins the model. */
export function CategoryBlueprint({ slug, index }: { slug: string; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const reduced = useReducedMotion();
  useEffect(() => {
    const card = ref.current?.closest("a");
    if (!card) return;
    const on = () => setHovered(true);
    const off = () => setHovered(false);
    card.addEventListener("pointerenter", on);
    card.addEventListener("pointerleave", off);
    card.addEventListener("focus", on);
    card.addEventListener("blur", off);
    return () => {
      card.removeEventListener("pointerenter", on);
      card.removeEventListener("pointerleave", off);
      card.removeEventListener("focus", on);
      card.removeEventListener("blur", off);
    };
  }, []);

  return (
    <div ref={ref} className="blueprint-grid absolute inset-0">
      <span className="absolute bottom-2 left-3 font-mono text-[10px] tracking-[0.2em] text-aqua-400/60" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <BlueprintIcon slug={slug} hovered={hovered} animate={!reduced} />
    </div>
  );
}

export function BlueprintCanvas({ className }: { className?: string }) {
  return <BlueprintCanvasImpl className={className} />;
}
