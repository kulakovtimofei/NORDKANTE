import "server-only";
/**
 * Mutable in-memory reference data (categories, brands, promo codes, reviews, settings)
 * for local preview / e2e. Initialised from supabase/seed-data.
 */
import { brands as seedBrands, categories as seedCategories, promoCodes as seedPromos, vatRates } from "@/supabase/seed-data/catalog";
import { reviews as seedReviews } from "@/supabase/seed-data/community";
import type { SpecField } from "@/lib/catalog/types";
import { seedUuid } from "./memory-db";

export type L3 = { en: string; de: string; ru: string };
export type MemCategory = { id: string; slug: string; parentSlug: string | null; sortOrder: number; name: L3; description: L3; imageUrl: string | null; isActive: boolean; specSchema: SpecField[] };
export type MemBrand = { id: string; slug: string; name: string; logoUrl: string | null; isActive: boolean };
export type MemPromo = { id: string; code: string; type: "percent" | "fixed" | "free_shipping"; value: number; minOrderAmount: number; startsAt: string | null; endsAt: string | null; usageLimit: number | null; usedCount: number; isActive: boolean };
export type MemReview = { id: string; productSlug: string; author: string; rating: number; title: string | null; body: string; locale: "en" | "de" | "ru"; isApproved: boolean; createdAt: string };
export type MemSettings = {
  freeShippingThreshold: number; flatShippingRate: number; expressShippingRate: number; homeCountry: string; usdRate: number;
  paymentMethods: ("stripe" | "cash_on_delivery" | "bank_transfer")[]; storeEmail: string; lowStockAlerts: boolean;
  bankDetails: { account_holder: string; iban: string; bic: string }; vatRates: Record<string, number>;
};

const DAY = 86_400_000;
const g = globalThis as unknown as {
  __nkCats?: Map<string, MemCategory>; __nkBrands?: Map<string, MemBrand>; __nkPromos?: Map<string, MemPromo>;
  __nkReviews?: Map<string, MemReview>; __nkSettings?: MemSettings;
};

export const memCategories = () =>
  (g.__nkCats ??= new Map(
    seedCategories.map((c) => [
      c.slug,
      {
        id: seedUuid(`category:${c.slug}`), slug: c.slug, parentSlug: c.parent ?? null, sortOrder: c.sort, name: { ...c.name },
        description: { en: c.description?.en ?? "", de: c.description?.de ?? "", ru: c.description?.ru ?? "" },
        imageUrl: `/images/categories/${c.slug}.svg`, isActive: true, specSchema: c.specSchema ?? [],
      },
    ]),
  ));

export const memBrands = () =>
  (g.__nkBrands ??= new Map(seedBrands.map((b) => [b.slug, { id: seedUuid(`brand:${b.slug}`), slug: b.slug, name: b.name, logoUrl: null, isActive: true }])));

export const memPromos = () =>
  (g.__nkPromos ??= new Map(
    seedPromos.map((p) => [
      p.code,
      { id: seedUuid(`promo:${p.code}`), code: p.code, type: p.type, value: p.value, minOrderAmount: p.min, startsAt: null, endsAt: null, usageLimit: null, usedCount: 0, isActive: true },
    ]),
  ));

export const memReviews = () =>
  (g.__nkReviews ??= new Map(
    seedReviews.map((r, i) => [
      `seed-${i}`,
      { id: `seed-${i}`, productSlug: r.product, author: r.author, rating: r.rating, title: r.title, body: r.body, locale: r.locale, isApproved: r.approved !== false, createdAt: new Date(Math.floor(Date.now() / DAY) * DAY - r.daysAgo * DAY).toISOString() },
    ]),
  ));

export const memSettings = () =>
  (g.__nkSettings ??= {
    freeShippingThreshold: 10000, flatShippingRate: 590, expressShippingRate: 1290, homeCountry: "DE", usdRate: 1.08,
    paymentMethods: ["cash_on_delivery", "bank_transfer"], storeEmail: "hello@nordkante.example", lowStockAlerts: true,
    bankDetails: { account_holder: "NORDKANTE Outdoor GmbH (placeholder)", iban: "DE00 0000 0000 0000 0000 00", bic: "XXXXDEXXXXX" },
    vatRates: { ...vatRates },
  });
