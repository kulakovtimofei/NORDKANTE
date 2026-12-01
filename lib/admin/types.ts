import { z } from "zod";

export const LOCALES = ["en", "de", "ru"] as const;
export const MODEL_TYPES = ["none", "rod", "reel", "tent", "lantern", "backpack", "lure", "sleepingbag", "stove"] as const;
export const BADGES = ["new", "bestseller", "sale"] as const;

const slug = z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "slug");
const cents = z.number().int().min(0).max(10_000_000);

export const translationSchema = z.object({
  name: z.string().trim().max(160),
  description: z.string().trim().max(5000),
  features: z.array(z.string().trim().min(1).max(200)).max(12),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(170),
});

export const variantSchema = z.object({
  id: z.string().uuid().optional(),
  sku: z.string().trim().min(3).max(60).regex(/^[A-Z0-9-]+$/, "sku"),
  colorKey: z.string().trim().max(30).nullable(),
  colorHex: z.string().regex(/^#[0-9A-Fa-f]{6}$/).nullable(),
  size: z.string().trim().max(30).nullable(),
  priceOverride: cents.nullable(),
  stock: z.number().int().min(0).max(100_000),
  lowStockThreshold: z.number().int().min(0).max(1000),
  active: z.boolean(),
});

export const productSchema = z
  .object({
    id: z.string().uuid().optional(),
    slug,
    brandSlug: z.string().nullable(),
    categorySlug: z.string().nullable(),
    status: z.enum(["active", "draft"]),
    featured: z.boolean(),
    badges: z.array(z.enum(BADGES)),
    basePrice: cents,
    compareAt: cents.nullable(),
    model3d: z.enum(MODEL_TYPES),
    modelUrl: z.string().max(500).nullable(),
    weightG: z.number().int().min(0).max(1_000_000).nullable(),
    specs: z.record(z.string().regex(/^[a-z0-9_]+$/), z.union([z.string().max(120), z.number()])),
    translations: z.object({ en: translationSchema, de: translationSchema, ru: translationSchema }),
    images: z.array(z.object({ url: z.string().min(1).max(3_000_000), alt: z.object({ en: z.string().max(200), de: z.string().max(200), ru: z.string().max(200) }) })).max(12),
    variants: z.array(variantSchema).min(1, "variants").max(60),
  })
  .superRefine((p, ctx) => {
    if (p.status === "active" && !p.translations.en.name) ctx.addIssue({ code: "custom", path: ["translations", "en", "name"], message: "enRequired" });
    if (p.compareAt !== null && p.compareAt <= p.basePrice) ctx.addIssue({ code: "custom", path: ["compareAt"], message: "compareAt" });
    const skus = p.variants.map((v) => v.sku);
    if (new Set(skus).size !== skus.length) ctx.addIssue({ code: "custom", path: ["variants"], message: "duplicateSku" });
  });

export type ProductRecord = z.infer<typeof productSchema> & { id: string; createdAt: string; updatedAt: string; soldCount?: number };
export type Translation = z.infer<typeof translationSchema>;
export type VariantInput = z.infer<typeof variantSchema>;

export type AdminProductRow = {
  id: string;
  slug: string;
  name: string;
  image: string | null;
  skus: string[];
  category: string | null;
  brand: string | null;
  price: number;
  stock: number;
  lowStock: boolean;
  status: "active" | "draft";
  updatedAt: string;
  missingTranslations: ("de" | "ru")[];
};

export type DashboardData = {
  revenue: { today: number; d7: number; d30: number };
  orders30: number;
  aov: number;
  newCustomers30: number;
  daily: { date: string; revenue: number; orders: number }[];
  byStatus: { status: string; count: number }[];
  topProducts: { name: string; quantity: number; revenue: number }[];
  lowStock: { variantId: string; productId: string; name: string; sku: string; stock: number; threshold: number }[];
  latestOrders: { orderNumber: string; email: string; total: number; status: string; createdAt: string }[];
  missingTranslations: number;
};
