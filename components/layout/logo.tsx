import { cn } from "@/lib/utils";

/**
 * "N" monogram: a rounded tile with the letter cut out and a waterline crossing it.
 * Single colour (`currentColor`), so it works on dark, light and translucent backgrounds.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("h-8 w-auto shrink-0", className)}>
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 0h40a12 12 0 0 1 12 12v40a12 12 0 0 1-12 12H12A12 12 0 0 1 0 52V12A12 12 0 0 1 12 0ZM14 12v40h10V26l16 26h10V12H40v26L24 12Z"
      />
      <rect x="8" y="41" width="48" height="4" fill="currentColor" />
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
