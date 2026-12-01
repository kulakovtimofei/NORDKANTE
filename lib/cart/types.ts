import type { Totals } from "@/lib/pricing";
import type { StockState } from "@/lib/catalog/types";

export type CartItem = {
  variantId: string;
  slug: string;
  name: string;
  brand: string | null;
  image: string | null;
  colorKey: string | null;
  size: string | null;
  sku: string;
  unitPrice: number;
  compareAt: number | null;
  quantity: number;
  maxQuantity: number;
  lineTotal: number;
  stockState: StockState;
};

export type CartWarning =
  | { type: "reduced"; name: string; available: number }
  | { type: "removed"; name: string }
  | { type: "priceChanged"; name: string; from: number; to: number };

export type CartView = {
  available: boolean;
  items: CartItem[];
  count: number;
  totals: Totals;
  promoCode: string | null;
  warnings: CartWarning[];
  upsell: { slug: string; name: string; price: number; image: string | null; variantId: string }[];
};

export type CartActionError =
  | { code: "OUT_OF_STOCK"; available: number }
  | { code: "UNAVAILABLE" }
  | { code: "RATE_LIMITED" }
  | { code: "INVALID" }
  | { code: "CART_UNAVAILABLE" }
  | { code: "PROMO"; reason: "INVALID" | "NOT_STARTED" | "EXPIRED" | "USAGE_LIMIT" | "MIN_NOT_REACHED"; minOrderAmount?: number };

export type CartActionResult = { ok: true; cart: CartView } | { ok: false; cart: CartView; error: CartActionError };
