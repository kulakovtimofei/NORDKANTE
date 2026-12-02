"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { useLocale } from "next-intl";
import { CURRENCY_COOKIE, formatMoney, isCurrency, toDisplayAmount, type Currency } from "@/lib/format/money";
import { setClientCookie } from "@/lib/utils/cookies";

type StoreSettings = { usdRate: number; freeShippingThreshold: number };
type StoreCtx = StoreSettings & { currency: Currency; setCurrency: (c: Currency) => void };

const Ctx = createContext<StoreCtx | null>(null);

// Display currency lives in a first-party cookie read on the client, so the server HTML is the same
// for everyone (EUR) and store pages can be prerendered.
const EVENT = "nk:currency";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
const readCurrency = (): Currency => {
  const v = document.cookie.split("; ").find((c) => c.startsWith(`${CURRENCY_COOKIE}=`))?.split("=")[1];
  return isCurrency(v) ? v : "EUR";
};
const setCurrency = (c: Currency) => {
  setClientCookie(CURRENCY_COOKIE, c, 31536000);
  window.dispatchEvent(new Event(EVENT));
};

export function StoreProvider({ value, children }: { value: StoreSettings; children: React.ReactNode }) {
  const currency = useSyncExternalStore(subscribe, readCurrency, () => "EUR" as Currency);
  const ctx = useMemo(() => ({ ...value, currency, setCurrency }), [value, currency]);
  return <Ctx.Provider value={ctx}>{children}</Ctx.Provider>;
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

/** Formats an EUR-cent amount in the visitor's display currency (for use inside server components). */
export function Money({ cents, fractionDigits }: { cents: number; fractionDigits?: number }) {
  return <>{useMoney().format(cents, fractionDigits)}</>;
}
