import type { ProductRecord } from "./types";

/** Shared (server + client) editor defaults. */
export type Draft = Omit<ProductRecord, "id" | "createdAt" | "updatedAt"> & { id?: string };

const emptyTr = { name: "", description: "", features: [], seoTitle: "", seoDescription: "" };

export const emptyProduct = (): Draft => ({
  slug: "", brandSlug: null, categorySlug: null, status: "draft", featured: false, badges: [], basePrice: 0, compareAt: null,
  model3d: "none", modelUrl: null, weightG: null, specs: {},
  translations: { en: { ...emptyTr }, de: { ...emptyTr }, ru: { ...emptyTr } },
  images: [],
  variants: [{ sku: "", colorKey: null, colorHex: null, size: null, priceOverride: null, stock: 0, lowStockThreshold: 3, active: true }],
});

export function slugify(s: string) {
  const map: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };
  return s.toLowerCase().replace(/[äöüß]/g, (c) => map[c]).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}

