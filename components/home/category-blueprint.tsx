"use client";

import dynamic from "next/dynamic";

const BlueprintIcon = dynamic(() => import("@/components/three/blueprint/blueprint-icons").then((m) => m.BlueprintIcon), { ssr: false });
const BlueprintCanvasImpl = dynamic(() => import("@/components/three/blueprint/blueprint-icons").then((m) => m.BlueprintCanvas), { ssr: false });

/** Blueprint grid backdrop + a static isometric line drawing for one category card. */
export function CategoryBlueprint({ slug, index }: { slug: string; index: number }) {
  return (
    <div className="blueprint-grid absolute inset-0">
      <span className="absolute bottom-2 left-3 font-mono text-[10px] tracking-[0.2em] text-aqua-400/60" aria-hidden="true">
        {String(index + 1).padStart(2, "0")}
      </span>
      <BlueprintIcon slug={slug} />
    </div>
  );
}

export function BlueprintCanvas({ className }: { className?: string }) {
  return <BlueprintCanvasImpl className={className} />;
}
