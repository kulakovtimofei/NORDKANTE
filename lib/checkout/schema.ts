import { z } from "zod";

/** Shared client/server validation. Messages are i18n keys under checkout.errors.* */
export const contactSchema = z.object({
  email: z.string().trim().toLowerCase().email("email").max(254, "email"),
});

export const addressSchema = z.object({
  name: z.string().trim().min(2, "name").max(120, "name"),
  street: z.string().trim().min(3, "street").max(160, "street"),
  postalCode: z.string().trim().regex(/^[A-Za-z0-9 -]{3,10}$/, "postalCode"),
  city: z.string().trim().min(2, "city").max(80, "city"),
  country: z.string().length(2, "country").toUpperCase(),
  phone: z.string().trim().regex(/^\+?[0-9 ()/-]{6,20}$/, "phone").optional().or(z.literal("")),
});

export const shippingSchema = addressSchema.extend({
  shippingMethod: z.enum(["standard", "express"]),
});

export const paymentSchema = z.object({
  paymentMethod: z.enum(["cash_on_delivery", "bank_transfer", "stripe"], { message: "payment" }),
});

export const reviewSchema = z.object({
  terms: z.literal(true, { message: "terms" }),
  customerNote: z.string().trim().max(500, "note").optional(),
});

export const checkoutSchema = contactSchema.merge(shippingSchema).merge(paymentSchema).merge(reviewSchema);
export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** Postal code formats for the most common destinations (others fall back to the generic rule). */
export const POSTAL_PATTERNS: Record<string, RegExp> = {
  DE: /^\d{5}$/, AT: /^\d{4}$/, NL: /^\d{4}\s?[A-Za-z]{2}$/, FR: /^\d{5}$/, IT: /^\d{5}$/, ES: /^\d{5}$/,
  PL: /^\d{2}-\d{3}$/, BE: /^\d{4}$/, DK: /^\d{4}$/, SE: /^\d{3}\s?\d{2}$/, FI: /^\d{5}$/, CZ: /^\d{3}\s?\d{2}$/,
};
export function postalOk(country: string, code: string) {
  const re = POSTAL_PATTERNS[country.toUpperCase()];
  return re ? re.test(code.trim()) : true;
}
