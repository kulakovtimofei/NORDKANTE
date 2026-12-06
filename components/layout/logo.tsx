import { cn } from "@/lib/utils";

const TROUT = "M3 27C7 17 21 11 40 10C60 9 79 13 93 21L114 8C111 18 111 35 114 45L93 32C79 40 60 43 40 42C21 41 7 36 3 27ZM12.4 24a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0Z";

/**
 * Simple solid trout silhouette with the eye cut out.
 * Single colour (`currentColor`), so it works on dark, light and translucent backgrounds.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 6 116 41" aria-hidden="true" className={cn("h-8 w-auto shrink-0", className)}>
      <path fill="currentColor" fillRule="evenodd" d={TROUT} />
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
