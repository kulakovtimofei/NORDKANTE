"use client";

import { useTranslations } from "next-intl";
import type { StockState } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

export function StockIndicator({ state, count, className }: { state: StockState; count: number; className?: string }) {
  const t = useTranslations("common.stock");
  const dot = { in_stock: "bg-aqua-400", low_stock: "bg-buoy-500 animate-pulse", out_of_stock: "bg-pebble-400" }[state];
  return (
    <p className={cn("inline-flex items-center gap-2 text-sm", className)} aria-live="polite">
      <span className={cn("size-2 rounded-full", dot)} aria-hidden="true" />
      {state === "low_stock" ? t("low_stock", { count }) : t(state)}
    </p>
  );
}
