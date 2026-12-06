import { cn } from "@/lib/utils";

const TROUT = "M3 20C14 6 48 3 84 17L84 23C48 37 14 34 3 20ZM13.8 17.5a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0ZM28 25.5C44 21 60 20 78 19.2L78 21.2C60 22.4 44 23.6 28 25.5ZM89 20L115 6Q108 20 115 34Z";

/**
 * Streamlined trout: one sweep of body, detached forked tail, lateral-line stripe and eye in negative space.
 * Single colour (`currentColor`), so it works on dark, light and translucent backgrounds.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 4 118 32" aria-hidden="true" className={cn("h-8 w-auto shrink-0", className)}>
      <path fill="currentColor" fillRule="evenodd" d={TROUT} />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className="h-6 text-aqua-400" />
      <span className="font-[family-name:var(--font-slab)] text-[1.375rem] leading-none font-black tracking-[-0.01em] whitespace-nowrap">
        NORDKANTE
      </span>
    </span>
  );
}
