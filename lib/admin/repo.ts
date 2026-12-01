import "server-only";
import { updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { brands as seedBrands, categories as seedCategories } from "@/supabase/seed-data/catalog";
import { listMemoryOrders } from "@/lib/orders/service";
import { memorySold } from "@/lib/cart/store";
import type { SpecField } from "@/lib/catalog/types";
import { adminPreview } from "./guard";
import { memMovements, memProducts, newId } from "./memory-db";
import type { AdminProductRow, DashboardData, ProductRecord } from "./types";

export type AdminOptions = {
  brands: { slug: string; name: string }[];
  categories: { slug: string; name: string; parentSlug: string | null; specSchema: SpecField[] }[];
};

const DAY = 86_400_000;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);
const missing = (t: ProductRecord["translations"]) => (["de", "ru"] as const).filter((l) => !t[l].name.trim());

/* ════════════════ Memory implementation (preview / e2e) ════════════════ */

const mem = {
  async options(): Promise<AdminOptions> {
    return {
      brands: seedBrands.map((b) => ({ slug: b.slug, name: b.name })),
      categories: seedCategories.map((c) => ({ slug: c.slug, name: c.name.en, parentSlug: c.parent ?? null, specSchema: c.specSchema ?? [] })),
    };
  },
  stockOf(v: ProductRecord["variants"][number]) {
    return Math.max(0, v.stock - (memorySold.get(v.id!) ?? 0));
  },
  async listProducts(): Promise<AdminProductRow[]> {
    const cats = Object.fromEntries(seedCategories.map((c) => [c.slug, c.name.en]));
    const brands = Object.fromEntries(seedBrands.map((b) => [b.slug, b.name]));
    return [...memProducts().values()].map((p) => {
      const stocks = p.variants.map((v) => mem.stockOf(v));
      return {
        id: p.id, slug: p.slug, name: p.translations.en.name || p.slug, image: p.images[0]?.url ?? null,
        skus: p.variants.map((v) => v.sku), category: p.categorySlug ? cats[p.categorySlug] ?? p.categorySlug : null,
        brand: p.brandSlug ? brands[p.brandSlug] ?? p.brandSlug : null, price: p.basePrice,
        stock: stocks.reduce((a, b) => a + b, 0), lowStock: p.variants.some((v, i) => stocks[i] <= v.lowStockThreshold),
        status: p.status, updatedAt: p.updatedAt, missingTranslations: missing(p.translations),
      };
    });
  },
  async getProduct(id: string) {
    const p = memProducts().get(id);
    if (!p) return null;
    const copy = structuredClone(p);
    copy.variants = copy.variants.map((v) => ({ ...v, stock: mem.stockOf(v) }));
    return copy;
  },
  async slugTaken(slug: string, exceptId?: string) {
    return [...memProducts().values()].some((p) => p.slug === slug && p.id !== exceptId);
  },
  async saveProduct(input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
    const db = memProducts();
    const now = new Date().toISOString();
    const prev = input.id ? db.get(input.id) : undefined;
    const id = prev?.id ?? newId();
    const variants = input.variants.map((v) => {
      const vid = v.id ?? newId();
      const before = prev?.variants.find((x) => x.id === vid);
      const current = before ? mem.stockOf(before) : 0;
      if (v.stock !== current) memMovements().push({ variantId: vid, delta: v.stock - current, reason: "manual_adjustment", note: "product editor", orderNumber: null, createdAt: now });
      memorySold.delete(vid); // stock now stored absolutely on the record
      return { ...v, id: vid };
    });
    db.set(id, { ...input, id, variants, createdAt: prev?.createdAt ?? now, updatedAt: now });
    return id;
  },
  async bulk(ids: string[], action: "activate" | "deactivate" | "delete" | "category", category?: string) {
    const db = memProducts();
    for (const id of ids) {
      const p = db.get(id);
      if (!p) continue;
      if (action === "delete") db.delete(id);
      else if (action === "category") db.set(id, { ...p, categorySlug: category ?? p.categorySlug, updatedAt: new Date().toISOString() });
      else db.set(id, { ...p, status: action === "activate" ? "active" : "draft", updatedAt: new Date().toISOString() });
    }
  },
  async restock(variantId: string, delta: number, note: string | null) {
    for (const p of memProducts().values()) {
      const v = p.variants.find((x) => x.id === variantId);
      if (!v) continue;
      const cur = mem.stockOf(v);
      if (cur + delta < 0) throw new Error("NEGATIVE_STOCK");
      memorySold.set(variantId, (memorySold.get(variantId) ?? 0) - delta);
      memMovements().push({ variantId, delta, reason: delta > 0 ? "restock" : "manual_adjustment", note, orderNumber: null, createdAt: new Date().toISOString() });
      return cur + delta;
    }
    throw new Error("VARIANT_NOT_FOUND");
  },
  async dashboard(): Promise<DashboardData> {
    const orders = listMemoryOrders().filter((o) => o.status !== "cancelled");
    const products = [...memProducts().values()];
    return buildDashboard(
      orders.map((o) => ({ number: o.orderNumber, email: o.email, total: o.total, status: o.status, createdAt: o.createdAt, items: o.items.map((i) => ({ name: i.name, quantity: i.quantity, lineTotal: i.lineTotal })) })),
      products.flatMap((p) => p.variants.map((v) => ({ variantId: v.id!, productId: p.id, name: p.translations.en.name, sku: v.sku, stock: mem.stockOf(v), threshold: v.lowStockThreshold }))),
      0,
      products.filter((p) => missing(p.translations).length).length,
      listMemoryOrders().map((o) => ({ status: o.status })),
    );
  },
};

function buildDashboard(
  orders: { number: string; email: string; total: number; status: string; createdAt: string; items: { name: string; quantity: number; lineTotal: number }[] }[],
  variants: { variantId: string; productId: string; name: string; sku: string; stock: number; threshold: number }[],
  newCustomers30: number,
  missingTranslations: number,
  allStatuses: { status: string }[],
): DashboardData {
  const now = Date.now();
  const within = (iso: string, days: number) => now - new Date(iso).getTime() <= days * DAY;
  const today = dayKey(new Date());
  const sum = (xs: { total: number }[]) => xs.reduce((s, o) => s + o.total, 0);
  const last30 = orders.filter((o) => within(o.createdAt, 30));
  const daily = Array.from({ length: 30 }, (_, i) => {
    const d = dayKey(new Date(now - (29 - i) * DAY));
    const os = last30.filter((o) => o.createdAt.slice(0, 10) === d);
    return { date: d, revenue: sum(os), orders: os.length };
  });
  const top = new Map<string, { name: string; quantity: number; revenue: number }>();
  for (const o of last30) for (const i of o.items) {
    const t = top.get(i.name) ?? { name: i.name, quantity: 0, revenue: 0 };
    t.quantity += i.quantity;
    t.revenue += i.lineTotal;
    top.set(i.name, t);
  }
  const statusCount = new Map<string, number>();
  for (const o of allStatuses) statusCount.set(o.status, (statusCount.get(o.status) ?? 0) + 1);
  return {
    revenue: { today: sum(orders.filter((o) => o.createdAt.slice(0, 10) === today)), d7: sum(orders.filter((o) => within(o.createdAt, 7))), d30: sum(last30) },
    orders30: last30.length,
    aov: last30.length ? Math.round(sum(last30) / last30.length) : 0,
    newCustomers30,
    daily,
    byStatus: [...statusCount.entries()].map(([status, count]) => ({ status, count })),
    topProducts: [...top.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
    lowStock: variants.filter((v) => v.stock <= v.threshold).sort((a, b) => a.stock - b.stock).slice(0, 12),
    latestOrders: [...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10).map((o) => ({ orderNumber: o.number, email: o.email, total: o.total, status: o.status, createdAt: o.createdAt })),
    missingTranslations,
  };
}

/* ════════════════ Supabase implementation (admin session + RLS) ════════════════ */

const db = {
  async client() {
    return createClient(); // user session → RLS "admin all" + is_admin() in RPCs
  },
  async options(): Promise<AdminOptions> {
    const sb = await db.client();
    const [b, c] = await Promise.all([
      sb.from("brands").select("slug, name").order("name"),
      sb.from("categories").select("slug, parent_id, spec_schema, sort_order, id, category_translations(locale, name)").order("sort_order"),
    ]);
    const slugById = new Map((c.data ?? []).map((x) => [x.id, x.slug]));
    return {
      brands: b.data ?? [],
      categories: (c.data ?? []).map((x) => ({
        slug: x.slug,
        name: x.category_translations.find((t) => t.locale === "en")?.name ?? x.slug,
        parentSlug: x.parent_id ? (slugById.get(x.parent_id) ?? null) : null,
        specSchema: (x.spec_schema as SpecField[]) ?? [],
      })),
    };
  },
  async listProducts(): Promise<AdminProductRow[]> {
    const sb = await db.client();
    const { data } = await sb
      .from("products")
      .select("id, slug, base_price, is_active, updated_at, brands(name), categories(slug, category_translations(locale, name)), product_translations(locale, name), product_images(url, sort_order), product_variants(sku, stock_quantity, low_stock_threshold)")
      .order("updated_at", { ascending: false });
    return (data ?? []).map((p) => {
      const tr = p.product_translations;
      const v = p.product_variants;
      return {
        id: p.id, slug: p.slug, name: tr.find((t) => t.locale === "en")?.name ?? p.slug,
        image: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null,
        skus: v.map((x) => x.sku), category: p.categories?.category_translations.find((t) => t.locale === "en")?.name ?? p.categories?.slug ?? null,
        brand: p.brands?.name ?? null, price: p.base_price, stock: v.reduce((s, x) => s + x.stock_quantity, 0),
        lowStock: v.some((x) => x.stock_quantity <= x.low_stock_threshold), status: p.is_active ? "active" : "draft", updatedAt: p.updated_at,
        missingTranslations: (["de", "ru"] as const).filter((l) => !tr.some((t) => t.locale === l && t.name)),
      };
    });
  },
  async getProduct(id: string): Promise<ProductRecord | null> {
    const sb = await db.client();
    const { data: p } = await sb
      .from("products")
      .select("*, brands(slug), categories(slug), product_translations(*), product_images(*), product_variants(*)")
      .eq("id", id)
      .maybeSingle();
    if (!p) return null;
    const tr = (l: "en" | "de" | "ru") => {
      const t = p.product_translations.find((x) => x.locale === l);
      return { name: t?.name ?? "", description: t?.description ?? "", features: (t?.features as string[]) ?? [], seoTitle: t?.seo_title ?? "", seoDescription: t?.seo_description ?? "" };
    };
    return {
      id: p.id, slug: p.slug, brandSlug: p.brands?.slug ?? null, categorySlug: p.categories?.slug ?? null,
      status: p.is_active ? "active" : "draft", featured: p.is_featured, badges: p.badges as ProductRecord["badges"],
      basePrice: p.base_price, compareAt: p.compare_at_price, model3d: p.model_3d_type, modelUrl: p.model_url, weightG: p.weight_g,
      specs: p.specs as ProductRecord["specs"], translations: { en: tr("en"), de: tr("de"), ru: tr("ru") },
      images: [...p.product_images].sort((a, b) => a.sort_order - b.sort_order).map((i) => ({ url: i.url, alt: { en: "", de: "", ru: "", ...(i.alt as object) } })),
      variants: [...p.product_variants].sort((a, b) => a.sort_order - b.sort_order).map((v) => ({
        id: v.id, sku: v.sku, colorKey: v.color_key, colorHex: v.color_hex, size: v.size, priceOverride: v.price_override,
        stock: v.stock_quantity, lowStockThreshold: v.low_stock_threshold, active: v.is_active,
      })),
      createdAt: p.created_at, updatedAt: p.updated_at,
    };
  },
  async slugTaken(slug: string, exceptId?: string) {
    const sb = await db.client();
    const q = sb.from("products").select("id").eq("slug", slug);
    const { data } = exceptId ? await q.neq("id", exceptId) : await q;
    return !!data?.length;
  },
  async saveProduct(input: Omit<ProductRecord, "id" | "createdAt" | "updatedAt"> & { id?: string }) {
    const sb = await db.client();
    const idOf = async (table: "brands" | "categories", slug: string | null) =>
      slug ? ((await sb.from(table).select("id").eq("slug", slug).maybeSingle()).data?.id ?? null) : null;
    const row = {
      slug: input.slug, brand_id: await idOf("brands", input.brandSlug), category_id: await idOf("categories", input.categorySlug),
      base_price: input.basePrice, compare_at_price: input.compareAt, model_3d_type: input.model3d, model_url: input.modelUrl,
      specs: input.specs, badges: input.badges, weight_g: input.weightG, is_active: input.status === "active", is_featured: input.featured,
    };
    const { data: saved, error } = input.id
      ? await sb.from("products").update(row).eq("id", input.id).select("id").single()
      : await sb.from("products").insert(row).select("id").single();
    if (error || !saved) throw new Error(error?.message ?? "SAVE_FAILED");
    const id = saved.id;

    for (const l of ["en", "de", "ru"] as const) {
      const t = input.translations[l];
      if (t.name.trim()) {
        await sb.from("product_translations").upsert({ product_id: id, locale: l, name: t.name, description: t.description, features: t.features, seo_title: t.seoTitle || null, seo_description: t.seoDescription || null });
      } else await sb.from("product_translations").delete().eq("product_id", id).eq("locale", l);
    }

    await sb.from("product_images").delete().eq("product_id", id);
    if (input.images.length) await sb.from("product_images").insert(input.images.map((im, i) => ({ product_id: id, url: im.url, alt: im.alt, sort_order: i })));

    const { data: existing } = await sb.from("product_variants").select("id, stock_quantity").eq("product_id", id);
    const keep = new Set<string>();
    for (const [i, v] of input.variants.entries()) {
      const fields = { sku: v.sku, color_key: v.colorKey, color_hex: v.colorHex, size: v.size, price_override: v.priceOverride, low_stock_threshold: v.lowStockThreshold, is_active: v.active, sort_order: i };
      let vid = v.id && existing?.some((e) => e.id === v.id) ? v.id : null;
      if (vid) await sb.from("product_variants").update(fields).eq("id", vid);
      else {
        const { data: ins, error: e2 } = await sb.from("product_variants").insert({ ...fields, product_id: id, stock_quantity: 0 }).select("id").single();
        if (e2 || !ins) throw new Error(e2?.message ?? "VARIANT_FAILED");
        vid = ins.id;
      }
      keep.add(vid);
      const before = existing?.find((e) => e.id === vid)?.stock_quantity ?? 0;
      if (v.stock !== before) {
        const { error: e3 } = await sb.rpc("admin_set_stock", { p_variant_id: vid, p_quantity: v.stock, p_reason: before === 0 && !v.id ? "restock" : "manual_adjustment", p_note: "product editor" });
        if (e3) throw new Error(e3.message);
      }
    }
    const remove = (existing ?? []).filter((e) => !keep.has(e.id)).map((e) => e.id);
    if (remove.length) await sb.from("product_variants").delete().in("id", remove);
    return id;
  },
  async bulk(ids: string[], action: "activate" | "deactivate" | "delete" | "category", category?: string) {
    const sb = await db.client();
    if (action === "delete") await sb.from("products").delete().in("id", ids);
    else if (action === "category") {
      const { data: c } = await sb.from("categories").select("id").eq("slug", category ?? "").maybeSingle();
      if (c) await sb.from("products").update({ category_id: c.id }).in("id", ids);
    } else await sb.from("products").update({ is_active: action === "activate" }).in("id", ids);
  },
  async restock(variantId: string, delta: number, note: string | null) {
    const sb = await db.client();
    const { data, error } = await sb.rpc("restock_variant", { p_variant_id: variantId, p_delta: delta, p_reason: delta > 0 ? "restock" : "manual_adjustment", p_note: note ?? undefined });
    if (error) throw new Error(error.message);
    return data as number;
  },
  async dashboard(): Promise<DashboardData> {
    const sb = await db.client();
    const since = new Date(Date.now() - 30 * DAY).toISOString();
    const [orders, statuses, variants, customers, products] = await Promise.all([
      sb.from("orders").select("order_number, email, grand_total, status, created_at, order_items(product_name_snapshot, quantity, line_total)").gte("created_at", since).neq("status", "cancelled"),
      sb.from("orders").select("status"),
      sb.from("product_variants").select("id, product_id, sku, stock_quantity, low_stock_threshold, products(product_translations(locale, name))"),
      sb.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since),
      sb.from("products").select("id, product_translations(locale, name)"),
    ]);
    return buildDashboard(
      (orders.data ?? []).map((o) => ({ number: o.order_number, email: o.email, total: o.grand_total, status: o.status, createdAt: o.created_at, items: o.order_items.map((i) => ({ name: i.product_name_snapshot, quantity: i.quantity, lineTotal: i.line_total })) })),
      (variants.data ?? []).map((v) => ({ variantId: v.id, productId: v.product_id, sku: v.sku, stock: v.stock_quantity, threshold: v.low_stock_threshold, name: v.products?.product_translations.find((t) => t.locale === "en")?.name ?? v.sku })),
      customers.count ?? 0,
      (products.data ?? []).filter((p) => (["de", "ru"] as const).some((l) => !p.product_translations.some((t) => t.locale === l))).length,
      statuses.data ?? [],
    );
  },
};

export function adminRepo() {
  return adminPreview() ? mem : db;
}

/** Server-action only: expire the catalog cache with read-your-writes semantics. */
export function revalidateCatalog() {
  updateTag(CATALOG_TAG);
}
