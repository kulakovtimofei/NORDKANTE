import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function Stars({ rating, label, className }: { rating: number; label: string; className?: string }) {
  return (
    <span {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} className={cn("inline-flex items-center gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i + 1));
        return (
          <span key={i} className="relative inline-block size-3.5">
            <Star className="absolute inset-0 size-3.5 text-foreground/25" aria-hidden="true" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="size-3.5 fill-aqua-400 text-aqua-400" aria-hidden="true" />
            </span>
          </span>
        );
      })}
    </span>
  );
}
