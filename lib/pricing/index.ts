/**
 * Single source of pricing rules for cart, checkout preview and tests.
 * Mirrors public.place_order() in SQL — keep both in sync (see tests/unit/pricing.test.ts).
 * All amounts are integer EUR cents; catalog prices are gross at the home-country VAT rate.
 */

export type PromoType = "percent" | "fixed" | "free_shipping";
export type Promo = {
  code: string;
  type: PromoType;
  value: number;
  minOrderAmount: number;
  startsAt?: string | null;
  endsAt?: string | null;
  usageLimit?: number | null;
  usedCount?: number;
  isActive?: boolean;
};
export type PromoError = "INVALID" | "NOT_STARTED" | "EXPIRED" | "USAGE_LIMIT" | "MIN_NOT_REACHED";

export type ShippingSettings = {
  freeShippingThreshold: number;
  flatShippingRate: number;
  expressShippingRate: number;
};

export type PricingInput = {
  lines: { unitPrice: number; quantity: number }[];
  promo?: Promo | null;
  shipping: ShippingSettings;
  shippingMethod?: "standard" | "express";
  homeVatRate: number;
  /** destination VAT rate; defaults to home rate (cart view before the country is known) */
  destVatRate?: number;
  now?: Date;
};

export type Totals = {
  subtotal: number;
  discount: number;
  shipping: number;
  freeShipping: boolean;
  vatRate: number;
  vatIncluded: number;
  total: number;
  /** amount still needed for free standard shipping (0 when reached) */
  freeShippingRemaining: number;
  promoError: PromoError | null;
};

/** round(base * (100 + dest) / (100 + home)) — same as SQL price_for_country(). */
export function priceForCountry(base: number, homeRate: number, destRate?: number) {
  if (destRate === undefined || destRate === homeRate) return base;
  return Math.round((base * (100 + destRate)) / (100 + homeRate));
}

export function promoError(p: Promo | null | undefined, subtotal: number, now = new Date()): PromoError | null {
  if (!p || p.isActive === false) return "INVALID";
  if (p.startsAt && now < new Date(p.startsAt)) return "NOT_STARTED";
  if (p.endsAt && now > new Date(p.endsAt)) return "EXPIRED";
  if (p.usageLimit != null && (p.usedCount ?? 0) >= p.usageLimit) return "USAGE_LIMIT";
  if (subtotal < p.minOrderAmount) return "MIN_NOT_REACHED";
  return null;
}

export function promoDiscount(p: Promo, subtotal: number) {
  if (p.type === "percent") return Math.round((subtotal * p.value) / 100);
  if (p.type === "fixed") return Math.min(p.value, subtotal);
  return 0;
}

export function computeTotals(input: PricingInput): Totals {
  const { shipping, homeVatRate } = input;
  const vatRate = input.destVatRate ?? homeVatRate;
  const subtotal = input.lines.reduce((s, l) => s + priceForCountry(l.unitPrice, homeVatRate, vatRate) * l.quantity, 0);

  let discount = 0;
  let err: PromoError | null = null;
  const promo = input.promo ?? null;
  if (promo) {
    err = promoError(promo, subtotal, input.now);
    if (!err) discount = promoDiscount(promo, subtotal);
  }
  const promoFreeShip = !!promo && !err && promo.type === "free_shipping";
  const afterDiscount = subtotal - discount;
  const method = input.shippingMethod ?? "standard";

  let ship = 0;
  let freeShipping = false;
  if (subtotal === 0) {
    ship = 0;
  } else if (method === "express") {
    ship = shipping.expressShippingRate;
  } else if (promoFreeShip || afterDiscount >= shipping.freeShippingThreshold) {
    freeShipping = true;
  } else {
    ship = shipping.flatShippingRate;
  }

  const total = afterDiscount + ship;
  const vatIncluded = total - Math.round((total * 100) / (100 + vatRate));
  return {
    subtotal,
    discount,
    shipping: ship,
    freeShipping,
    vatRate,
    vatIncluded,
    total,
    freeShippingRemaining: promoFreeShip ? 0 : Math.max(0, shipping.freeShippingThreshold - afterDiscount),
    promoError: err,
  };
}
