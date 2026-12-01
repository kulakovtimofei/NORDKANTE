export const CURRENCIES = ["EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const CURRENCY_COOKIE = "tl_currency";

export function isCurrency(v: unknown): v is Currency {
  return v === "EUR" || v === "USD";
}

/** EUR cents → display-currency major units (number, not rounded to cents for USD math). */
export function toDisplayAmount(cents: number, currency: Currency, usdRate: number) {
  const eur = cents / 100;
  return currency === "USD" ? Math.round(eur * usdRate * 100) / 100 : eur;
}

/** Display-currency major units → EUR cents. */
export function fromDisplayAmount(amount: number, currency: Currency, usdRate: number) {
  return Math.round((currency === "USD" ? amount / usdRate : amount) * 100);
}

const intlLocale: Record<string, string> = { en: "en-IE", de: "de-DE", ru: "ru-RU" };

export function formatMoney(
  cents: number,
  opts: { locale: string; currency: Currency; usdRate: number; fractionDigits?: number },
) {
  const value = toDisplayAmount(cents, opts.currency, opts.usdRate);
  return new Intl.NumberFormat(intlLocale[opts.locale] ?? opts.locale, {
    style: "currency",
    currency: opts.currency,
    minimumFractionDigits: opts.fractionDigits ?? 2,
    maximumFractionDigits: opts.fractionDigits ?? 2,
  }).format(value);
}

export function formatNumber(value: number, locale: string, maximumFractionDigits = 2) {
  return new Intl.NumberFormat(intlLocale[locale] ?? locale, { maximumFractionDigits }).format(value);
}
