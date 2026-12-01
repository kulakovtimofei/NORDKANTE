export type OrderItemView = { name: string; sku: string; label: string | null; image: string | null; unitPrice: number; quantity: number; lineTotal: number };
export type OrderView = {
  orderNumber: string;
  status: string;
  paymentMethod: "cash_on_delivery" | "bank_transfer" | "stripe";
  paymentStatus: string;
  createdAt: string;
  email: string;
  locale: string;
  items: OrderItemView[];
  subtotal: number;
  discount: number;
  shipping: number;
  vatRate: number;
  vatIncluded: number;
  total: number;
  promoCode: string | null;
  shippingMethod: string;
  shippingAddress: { name: string; street: string; postal_code: string; city: string; country: string; phone?: string };
};
export type PlaceOrderError =
  | { code: "INSUFFICIENT_STOCK"; items: { name: string; available: number; requested: number }[] }
  | { code: "CART_EMPTY" | "CART_NOT_FOUND" | "UNSUPPORTED_COUNTRY" | "PAYMENT_METHOD_DISABLED" | "INVALID" | "UNAVAILABLE" | "RATE_LIMITED" }
  | { code: "PROMO"; reason: string };
