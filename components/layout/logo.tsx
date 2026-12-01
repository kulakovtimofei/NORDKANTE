import { cn } from "@/lib/utils";

/** Minimal line-art pike mark. Inherits color from `currentColor`. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={3.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("h-6 w-auto", className)}
    >
      <path d="M6 24 L14 20 Q40 12 70 16 Q86 18 96 22 L112 10 L106 24 L112 38 L96 26 Q86 32 70 32 Q40 36 14 28 Z" />
      <path d="M6 24 L22 25" />
      <path d="M64 15 L72 7 L80 17" />
      <path d="M74 32 L80 40 L86 30" />
      <circle cx="26" cy="21" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3", className)}>
      <LogoMark className="h-7" />
      <span className="font-display text-xl font-bold tracking-[0.12em] uppercase">
        NORDKANTE
      </span>
    </span>
  );
}
