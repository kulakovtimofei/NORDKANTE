import "server-only";
/**
 * Mutable in-memory product records for local preview / e2e (no Supabase).
 * Initialised from supabase/seed-data; the storefront seed source reads from here,
 * so admin edits show up on the storefront immediately.
 */
import { createHash, randomUUID } from "node:crypto";
import { products as seedProducts } from "@/supabase/seed-data/products";
import { seedSku } from "@/supabase/seed-data/sku";
import { seedProductImageUrl } from "@/supabase/seed-data/images";
import type { ProductRecord } from "./types";

export const seedUuid = (key: string) => {
  const h = createHash("md5").update(key).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const DAY = 86_400_000;
const NOW = Math.floor(Date.now() / DAY) * DAY;
const rootOf: Record<string, string> = {
  rods: "fishing", reels: "fishing", lures: "fishing", tackle: "fishing",
  tents: "camping", "sleeping-bags": "camping", "camp-kitchen": "camping", lighting: "camping",
  backpacks: "hiking", "trail-gear": "hiking", jackets: "clothing", "base-layers": "clothing",
};

function fromSeed(): Map<string, ProductRecord> {
  const map = new Map<string, ProductRecord>();
  for (const p of seedProducts) {
    const id = seedUuid(`product:${p.slug}`);
    const tr = (l: "en" | "de" | "ru") => ({
      name: p.copy[l][0], description: p.copy[l][1], features: [...p.copy[l][2]], seoTitle: p.copy[l][0], seoDescription: p.copy[l][1].slice(0, 155),
    });
    const created = new Date(NOW - p.daysAgo * DAY).toISOString();
    map.set(id, {
      id,
      slug: p.slug,
      brandSlug: p.brand,
      categorySlug: p.category,
      status: "active",
      featured: !!p.featured,
      badges: (p.badges ?? []) as ProductRecord["badges"],
      basePrice: p.price,
      compareAt: p.compareAt ?? null,
      model3d: p.model,
      modelUrl: null,
      weightG: p.weightG,
      specs: { ...p.specs },
      translations: { en: tr("en"), de: tr("de"), ru: tr("ru") },
      images: [{ url: seedProductImageUrl(p.slug, p.model, rootOf[p.category] ?? "fishing"), alt: { en: p.copy.en[0], de: p.copy.de[0], ru: p.copy.ru[0] } }],
      variants: p.variants.map(([colorKey, colorHex, size, stock, override], i) => ({
        id: seedUuid(`variant:${p.slug}:${colorKey ?? ""}|${size ?? ""}`),
        sku: seedSku(p.slug, colorKey, size, i),
        colorKey, colorHex, size, priceOverride: override ?? null, stock, lowStockThreshold: 3, active: true,
      })),
      createdAt: created,
      updatedAt: created,
    });
  }
  return map;
}

const g = globalThis as unknown as { __nkProducts?: Map<string, ProductRecord>; __nkMovements?: MemMovement[] };
export type MemMovement = { variantId: string; delta: number; reason: string; note: string | null; orderNumber: string | null; createdAt: string };

export const memProducts = () => (g.__nkProducts ??= fromSeed());
export const memMovements = () => (g.__nkMovements ??= []);
export const newId = () => randomUUID();
