import type { Locale } from "@/lib/i18n/routing";

export type SpecValue = string | number;

export type CatalogVariant = {
  id: string;
  sku: string;
  colorKey: string | null;
  colorHex: string | null;
  size: string | null;
  /** gross EUR cents */
  price: number;
  stock: number;
  lowStockThreshold: number;
};

export type CatalogProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  features: string[];
  brand: { slug: string; name: string } | null;
  categorySlug: string | null;
  /** top-level ancestor slug (e.g. "fishing") */
  rootCategorySlug: string | null;
  /** gross EUR cents (lowest active variant price) */
  price: number;
  compareAt: number | null;
  images: { url: string; alt: string }[];
  rating: number;
  ratingCount: number;
  badges: string[];
  specs: Record<string, SpecValue>;
  model3d: string;
  weightG: number | null;
  featured: boolean;
  soldCount: number;
  createdAt: string;
  variants: CatalogVariant[];
};

export type SpecField = {
  key: string;
  type: "number" | "enum" | "text";
  unit?: string;
  filter?: "range" | "options";
  options?: string[];
};

export type CatalogCategory = {
  id: string;
  slug: string;
  parentSlug: string | null;
  sortOrder: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  specSchema: SpecField[];
};

export type StoreSettings = {
  freeShippingThreshold: number;
  flatShippingRate: number;
  expressShippingRate: number;
  usdRate: number;
  homeCountry: string;
  homeVatRate: number;
  vatRates: Record<string, number>;
  shippingCountries: string[];
  paymentMethods: ("stripe" | "cash_on_delivery" | "bank_transfer")[];
  bankDetails: { account_holder?: string; iban?: string; bic?: string };
  storeEmail: string | null;
};

export type CatalogSnapshot = {
  locale: Locale;
  products: CatalogProduct[];
  categories: CatalogCategory[];
  brands: { slug: string; name: string }[];
  settings: StoreSettings;
};

export type StockState = "in_stock" | "low_stock" | "out_of_stock";

export function variantStockState(v: Pick<CatalogVariant, "stock" | "lowStockThreshold">): StockState {
  if (v.stock <= 0) return "out_of_stock";
  if (v.stock <= v.lowStockThreshold) return "low_stock";
  return "in_stock";
}

export function productStock(p: CatalogProduct): { state: StockState; total: number } {
  const total = p.variants.reduce((s, v) => s + Math.max(0, v.stock), 0);
  if (total <= 0) return { state: "out_of_stock", total };
  const anyHealthy = p.variants.some((v) => variantStockState(v) === "in_stock");
  return { state: anyHealthy ? "in_stock" : "low_stock", total };
}

export function discountPercent(price: number, compareAt: number | null) {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
