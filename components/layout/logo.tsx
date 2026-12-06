import { cn } from "@/lib/utils";

/** Faceted line-art predator fish (one closed outline + gill and jaw lines). Uses `currentColor`. */
const OUTLINE =
  "M24 18L5 7L13 20L5 33L24 22L48 27L53 35L59 28L84 30L104 25L121 20L104 14L84 9L71 9L64 0L58 10Z";
const DETAILS = "M88 10L83 20L88 29";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-3 -4 127 43"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      aria-hidden="true"
      className={cn("h-8 w-auto shrink-0", className)}
    >
      <path d={OUTLINE} />
      <path d={DETAILS} />
      <path d="M97 16.5l7 2-7 1.8Z" fill="currentColor" stroke="none" />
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
