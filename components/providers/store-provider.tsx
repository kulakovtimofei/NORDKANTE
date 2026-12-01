"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import { useLocale } from "next-intl";
import { formatMoney, toDisplayAmount, type Currency } from "@/lib/format/money";

type StoreCtx = {
  currency: Currency;
  usdRate: number;
  freeShippingThreshold: number;
};

const Ctx = createContext<StoreCtx | null>(null);

export function StoreProvider({ value, children }: { value: StoreCtx; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used inside <StoreProvider>");
  return v;
}

/** Locale + currency aware price formatter for client components. */
export function useMoney() {
  const { currency, usdRate } = useStore();
  const locale = useLocale();
  const format = useCallback(
    (cents: number, fractionDigits?: number) => formatMoney(cents, { locale, currency, usdRate, fractionDigits }),
    [locale, currency, usdRate],
  );
  const toDisplay = useCallback((cents: number) => toDisplayAmount(cents, currency, usdRate), [currency, usdRate]);
  return useMemo(() => ({ format, toDisplay, currency }), [format, toDisplay, currency]);
}
