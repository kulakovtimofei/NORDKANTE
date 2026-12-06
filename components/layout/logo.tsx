import { cn } from "@/lib/utils";

/** Faceted line-art predator fish (one closed outline + gill, jaw and facet lines). Uses `currentColor`. */
const OUTLINE =
  "M27 20L4 6L13 24L4 42L27 28L46 34L52 45L60 36L90 33L116 24L90 14L64 10L57 2L51 12Z";
const DETAILS = "M90 14L82 24L90 33M116 24L98 26M51 12L64 24L46 34M64 24H82";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.2}
      strokeLinejoin="miter"
      strokeLinecap="square"
      aria-hidden="true"
      className={cn("h-8 w-auto shrink-0", className)}
    >
      <path d={OUTLINE} />
      <path d={DETAILS} />
      <path d="M101 18l5 2.5-5 1.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className="h-8 text-aqua-400" />
      <span className="font-[family-name:var(--font-slab)] text-[1.375rem] leading-none font-black tracking-[-0.01em] whitespace-nowrap">
        NORDKANTE
      </span>
    </span>
  );
}
