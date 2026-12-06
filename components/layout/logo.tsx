import { cn } from "@/lib/utils";

const TROUT_BODY =
  "M3 27C7 17 21 11 40 10C60 9 79 13 93 21L114 8C111 18 111 35 114 45L93 32C79 40 60 43 40 42C21 41 7 36 3 27ZM25 15Q31 26 25 38L28 38Q34 26 28 15ZM12.4 24a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0ZM45.8 20a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0ZM56 28a2 2 0 1 0 4 0a2 2 0 1 0-4 0ZM66.1 19a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0ZM75.3 27a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0ZM39.2 31a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0ZM84.5 22a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0ZM50.5 35a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0Z";
const TROUT_FINS = "M42 11L50 1L64 10ZM80 14a4 3 0 1 0 8 2a4 3 0 1 0-8-2ZM60 41L66 51L73 40ZM76 37L82 46L86 35ZM30 36L22 46L38 39Z";

/**
 * Solid trout silhouette: spotted body, gill line and eye cut out, adipose fin, square tail.
 * Single colour (`currentColor`), so it works on dark, light and translucent backgrounds.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 116 52" aria-hidden="true" className={cn("h-8 w-auto shrink-0", className)}>
      <path fill="currentColor" d={TROUT_FINS} />
      <path fill="currentColor" fillRule="evenodd" d={TROUT_BODY} />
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
