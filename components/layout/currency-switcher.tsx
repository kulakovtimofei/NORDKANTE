"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { CURRENCIES, CURRENCY_COOKIE } from "@/lib/format/money";
import { useStore } from "@/components/providers/store-provider";
import { cn } from "@/lib/utils";
import { setClientCookie } from "@/lib/utils/cookies";

export function CurrencySwitcher({ className }: { className?: string }) {
  const t = useTranslations("common.currency");
  const { currency } = useStore();
  const router = useRouter();
  const [pending, start] = useTransition();

  const choose = (c: string) => {
    setClientCookie(CURRENCY_COOKIE, c, 31536000);
    start(() => router.refresh());
  };

  return (
    <div
      role="radiogroup"
      aria-label={t("label")}
      className={cn("flex items-center gap-1 rounded-full border border-border p-1", pending && "opacity-60", className)}
    >
      {CURRENCIES.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === currency}
          aria-label={t(c)}
          onClick={() => c !== currency && choose(c)}
          className={cn(
            "rounded-full px-3 py-1 font-mono text-xs transition-colors",
            c === currency ? "bg-aqua-400 text-abyss-950" : "text-pebble-400 hover:text-foam-50",
          )}
        >
          {c === "EUR" ? "€ EUR" : "$ USD"}
        </button>
      ))}
    </div>
  );
}
