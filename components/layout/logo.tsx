import { cn } from "@/lib/utils";

/** Faceted line-art predator fish (one closed outline + gill and jaw lines). Uses `currentColor`. */
const OUTLINE =
  "M25 21L8 12L14 24L8 36L25 27L48 33L54 41L61 35L84 38L104 31L118 24L104 15L84 9L72 9L65 1L59 11Z";
const DETAILS = "M88 10L82 24L88 37M116 24L106 25.5";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-2 -2 124 52"
      fill="none"
      stroke="currentColor"
      strokeWidth={5.5}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      aria-hidden="true"
      className={cn("h-8 w-auto shrink-0", className)}
    >
      <path d={OUTLINE} />
      <path d={DETAILS} />
      <path d="M97 19l7 2.5-7 2Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className="h-7 text-aqua-400" />
      <span className="font-[family-name:var(--font-slab)] text-[1.375rem] leading-none font-black tracking-[-0.01em] whitespace-nowrap">
        NORDKANTE
      </span>
    </span>
  );
}
