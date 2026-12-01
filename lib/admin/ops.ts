import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { memorySold } from "@/lib/cart/store";
import { listMemoryOrders, memOrder, memSetStatus, ORDER_TRANSITIONS } from "@/lib/orders/service";
import { adminPreview } from "./guard";
import { memMovements, memProducts, newId } from "./memory-db";
import { memBrands, memCategories, memPromos, memReviews, memSettings, type L3, type MemPromo, type MemSettings } from "./memory-store";

/* ── Shared shapes ─────────────────────────────────────────────────────────── */
export type InvRow = { variantId: string; productId: string; product: string; sku: string; label: string; stock: number; threshold: number; active: boolean };
export type Movement = { at: string; delta: number; reason: string; note: string | null; order: string | null; admin: string | null };
export type OrderRow = { number: string; createdAt: string; email: string; customer: string; items: number; total: number; paymentMethod: string; paymentStatus: string; status: string };
export type OrderDetail = Omit<OrderRow, "items"> & {
  locale: string; shippingMethod: string; subtotal: number; discount: number; shipping: number; vatRate: number; vatIncluded: number; promoCode: string | null;
  address: { name: string; street: string; postal_code: string; city: string; country: string; phone?: string };
  lines: { name: string; sku: string; label: string | null; unitPrice: number; quantity: number; lineTotal: number }[];
  history: { from: string | null; to: string; note: string | null; at: string }[];
  adminNote: string | null; customerNote: string | null; allowed: string[]; stripeSessionId: string | null;
};
export type CategoryRow = { id: string; slug: string; parentSlug: string | null; sortOrder: number; name: L3; description: L3; imageUrl: string | null; isActive: boolean; products: number };
export type BrandRow = { id: string; slug: string; name: string; logoUrl: string | null; isActive: boolean; products: number };
export type CustomerRow = { id: string; email: string; name: string | null; role: "customer" | "admin"; orders: number; spent: number; createdAt: string };
export type PromoRow = MemPromo;
export type ReviewRow = { id: string; product: string; productSlug: string; author: string; rating: number; title: string | null; body: string; locale: string; isApproved: boolean; createdAt: string };
export type SettingsData = MemSettings;

const label = (c: string | null, s: string | null) => [c, s].filter(Boolean).join(" / ");

/* ══════════════ Memory ══════════════ */
const memStock = (vid: string, base: number) => Math.max(0, base - (memorySold.get(vid) ?? 0));
const mem = {
  async inventory(): Promise<InvRow[]> {
    return [...memProducts().values()].flatMap((p) =>
      p.variants.map((v) => ({ variantId: v.id!, productId: p.id, product: p.translations.en.name, sku: v.sku, label: label(v.colorKey, v.size), stock: memStock(v.id!, v.stock), threshold: v.lowStockThreshold, active: v.active })),
    );
  },
  async movements(variantId: string): Promise<Movement[]> {
    return memMovements().filter((m) => m.variantId === variantId).reverse().map((m) => ({ at: m.createdAt, delta: m.delta, reason: m.reason, note: m.note, order: m.orderNumber, admin: "preview" }));
  },
  async adjust(variantId: string, delta: number, reason: string, note: string | null) {
    for (const p of memProducts().values()) {
      const v = p.variants.find((x) => x.id === variantId);
      if (!v) continue;
      const cur = memStock(variantId, v.stock);
      if (cur + delta < 0) throw new Error("NEGATIVE_STOCK");
      memorySold.set(variantId, (memorySold.get(variantId) ?? 0) - delta);
      memMovements().push({ variantId, delta, reason, note, orderNumber: null, createdAt: new Date().toISOString() });
      return cur + delta;
    }
    throw new Error("VARIANT_NOT_FOUND");
  },
  async orders(): Promise<OrderRow[]> {
    return listMemoryOrders().map((o) => ({ number: o.orderNumber, createdAt: o.createdAt, email: o.email, customer: o.shippingAddress.name, items: o.items.reduce((s, i) => s + i.quantity, 0), total: o.total, paymentMethod: o.paymentMethod, paymentStatus: o.paymentStatus, status: o.status }));
  },
  async order(number: string): Promise<OrderDetail | null> {
    const o = memOrder(number);
    if (!o) return null;
    return {
      number: o.orderNumber, createdAt: o.createdAt, email: o.email, customer: o.shippingAddress.name, lines: o.items, total: o.total, paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus, status: o.status, locale: o.locale, shippingMethod: o.shippingMethod, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping,
      vatRate: o.vatRate, vatIncluded: o.vatIncluded, promoCode: o.promoCode, address: o.shippingAddress, history: o.history, adminNote: o.adminNote, customerNote: o.customerNote,
      allowed: ORDER_TRANSITIONS[o.status] ?? [], stripeSessionId: null,
    };
  },
  async setStatus(number: string, to: string, note: string | null) {
    memSetStatus(number, to, note);
  },
  async note(number: string, note: string) {
    const o = memOrder(number);
    if (o) o.adminNote = note;
  },
  async markPaid(number: string) {
    const o = memOrder(number);
    if (o) {
      o.paymentStatus = "paid";
      o.history.push({ from: o.status, to: o.status, note: "payment received", at: new Date().toISOString(), by: "admin" });
    }
  },
  async categories(): Promise<CategoryRow[]> {
    const prods = [...memProducts().values()];
    return [...memCategories().values()].sort((a, b) => a.sortOrder - b.sortOrder).map((c) => ({ ...c, products: prods.filter((p) => p.categorySlug === c.slug).length }));
  },
  async saveCategory(c: Omit<CategoryRow, "products" | "id"> & { id?: string }) {
    const map = memCategories();
    const prev = [...map.values()].find((x) => x.id === c.id);
    if (prev && prev.slug !== c.slug) map.delete(prev.slug);
    map.set(c.slug, { ...c, id: prev?.id ?? newId(), specSchema: prev?.specSchema ?? [] });
  },
  async deleteCategory(id: string) {
    const map = memCategories();
    const c = [...map.values()].find((x) => x.id === id);
    if (!c) return;
    if ([...map.values()].some((x) => x.parentSlug === c.slug)) throw new Error("HAS_CHILDREN");
    map.delete(c.slug);
  },
  async reorderCategories(ids: string[]) {
    for (const c of memCategories().values()) {
      const i = ids.indexOf(c.id);
      if (i >= 0) c.sortOrder = i + 1;
    }
  },
  async brands(): Promise<BrandRow[]> {
    const prods = [...memProducts().values()];
    return [...memBrands().values()].map((b) => ({ ...b, products: prods.filter((p) => p.brandSlug === b.slug).length }));
  },
  async saveBrand(b: Omit<BrandRow, "products" | "id"> & { id?: string }) {
    const map = memBrands();
    const prev = [...map.values()].find((x) => x.id === b.id);
    if (prev && prev.slug !== b.slug) map.delete(prev.slug);
    map.set(b.slug, { ...b, id: prev?.id ?? newId() });
  },
  async deleteBrand(id: string) {
    const map = memBrands();
    const b = [...map.values()].find((x) => x.id === id);
    if (b) map.delete(b.slug);
  },
  async customers(): Promise<CustomerRow[]> {
    // No auth users without the database; group guest orders by email for an overview.
    const by = new Map<string, CustomerRow>();
    for (const o of listMemoryOrders()) {
      const c = by.get(o.email) ?? { id: o.email, email: o.email, name: o.shippingAddress.name, role: "customer" as const, orders: 0, spent: 0, createdAt: o.createdAt };
      c.orders++;
      if (o.status !== "cancelled") c.spent += o.total;
      by.set(o.email, c);
    }
    return [...by.values()];
  },
  async setRole() {
    throw new Error("PREVIEW");
  },
  async promos(): Promise<PromoRow[]> {
    return [...memPromos().values()];
  },
  async savePromo(p: Omit<PromoRow, "id" | "usedCount"> & { id?: string }) {
    const map = memPromos();
    const prev = [...map.values()].find((x) => x.id === p.id);
    if (prev && prev.code !== p.code) map.delete(prev.code);
    map.set(p.code, { ...p, id: prev?.id ?? newId(), usedCount: prev?.usedCount ?? 0 });
  },
  async deletePromo(id: string) {
    const p = [...memPromos().values()].find((x) => x.id === id);
    if (p) memPromos().delete(p.code);
  },
  async reviews(): Promise<ReviewRow[]> {
    const name = (slug: string) => [...memProducts().values()].find((p) => p.slug === slug)?.translations.en.name ?? slug;
    return [...memReviews().values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((r) => ({ ...r, product: name(r.productSlug) }));
  },
  async moderate(id: string, action: "approve" | "reject" | "delete") {
    const r = memReviews().get(id);
    if (!r) return;
    if (action === "delete") memReviews().delete(id);
    else r.isApproved = action === "approve";
  },
  async settings(): Promise<SettingsData> {
    return structuredClone(memSettings());
  },
  async saveSettings(s: SettingsData) {
    Object.assign(memSettings(), s);
  },
};

/* ══════════════ Supabase (admin session; RLS "admin all") ══════════════ */
const sbc = () => createClient();
const db = {
  async inventory(): Promise<InvRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("product_variants").select("id, product_id, sku, color_key, size, stock_quantity, low_stock_threshold, is_active, products(product_translations(locale, name))").order("sku");
    return (data ?? []).map((v) => ({
      variantId: v.id, productId: v.product_id, product: v.products?.product_translations.find((t) => t.locale === "en")?.name ?? v.sku,
      sku: v.sku, label: label(v.color_key, v.size), stock: v.stock_quantity, threshold: v.low_stock_threshold, active: v.is_active,
    }));
  },
  async movements(variantId: string): Promise<Movement[]> {
    const sb = await sbc();
    const { data } = await sb.from("stock_movements").select("created_at, delta, reason, note, orders(order_number), profiles(full_name)").eq("variant_id", variantId).order("created_at", { ascending: false }).limit(200);
    return (data ?? []).map((m) => ({ at: m.created_at, delta: m.delta, reason: m.reason, note: m.note, order: m.orders?.order_number ?? null, admin: m.profiles?.full_name ?? null }));
  },
  async adjust(variantId: string, delta: number, reason: string, note: string | null) {
    const sb = await sbc();
    const { data, error } = await sb.rpc("restock_variant", { p_variant_id: variantId, p_delta: delta, p_reason: reason as "restock", p_note: note ?? undefined });
    if (error) throw new Error(error.message);
    return data as number;
  },
  async orders(): Promise<OrderRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("orders").select("order_number, created_at, email, shipping_address, grand_total, payment_method, payment_status, status, order_items(quantity)").order("created_at", { ascending: false }).limit(1000);
    return (data ?? []).map((o) => ({
      number: o.order_number, createdAt: o.created_at, email: o.email, customer: (o.shipping_address as { name?: string })?.name ?? "", items: o.order_items.reduce((s, i) => s + i.quantity, 0),
      total: o.grand_total, paymentMethod: o.payment_method, paymentStatus: o.payment_status, status: o.status,
    }));
  },
  async order(number: string): Promise<OrderDetail | null> {
    const sb = await sbc();
    const { data: o } = await sb.from("orders").select("*, order_items(*), order_status_history(*)").eq("order_number", number).maybeSingle();
    if (!o) return null;
    const allowed = Object.entries(ORDER_TRANSITIONS).find(([k]) => k === o.status)?.[1] ?? [];
    return {
      number: o.order_number, createdAt: o.created_at, email: o.email, customer: (o.shipping_address as { name?: string })?.name ?? "", lines: o.order_items.map((i) => ({ name: i.product_name_snapshot, sku: i.sku_snapshot, label: i.variant_label_snapshot, unitPrice: i.unit_price, quantity: i.quantity, lineTotal: i.line_total })),
      total: o.grand_total, paymentMethod: o.payment_method, paymentStatus: o.payment_status, status: o.status, locale: o.locale, shippingMethod: o.shipping_method,
      subtotal: o.subtotal, discount: o.discount_total, shipping: o.shipping_total, vatRate: Number(o.tax_rate), vatIncluded: o.tax_total, promoCode: o.promo_code,
      address: o.shipping_address as OrderDetail["address"], history: [...o.order_status_history].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((h) => ({ from: h.from_status, to: h.to_status, note: h.note, at: h.created_at })),
      adminNote: o.admin_note, customerNote: o.customer_note, allowed, stripeSessionId: o.stripe_session_id,
    };
  },
  async setStatus(number: string, to: string, note: string | null) {
    const sb = await sbc();
    const { data: o } = await sb.from("orders").select("id").eq("order_number", number).maybeSingle();
    if (!o) throw new Error("ORDER_NOT_FOUND");
    const { error } = to === "cancelled"
      ? await sb.rpc("cancel_order", { p_order_id: o.id, p_reason: note ?? undefined })
      : await sb.rpc("set_order_status", { p_order_id: o.id, p_to: to as "paid", p_note: note ?? undefined });
    if (error) throw new Error(error.message);
  },
  async note(number: string, note: string) {
    const sb = await sbc();
    await sb.from("orders").update({ admin_note: note }).eq("order_number", number);
  },
  async markPaid(number: string) {
    const sb = await sbc();
    const { data: o } = await sb.from("orders").select("id").eq("order_number", number).maybeSingle();
    if (o) await sb.rpc("mark_payment_received", { p_order_id: o.id });
  },
  async categories(): Promise<CategoryRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("categories").select("id, slug, parent_id, sort_order, image_url, is_active, category_translations(locale, name, description), products(count)").order("sort_order");
    const slugById = new Map((data ?? []).map((c) => [c.id, c.slug]));
    const l3 = (rows: { locale: string; name: string; description: string | null }[], k: "name" | "description") =>
      ({ en: rows.find((r) => r.locale === "en")?.[k] ?? "", de: rows.find((r) => r.locale === "de")?.[k] ?? "", ru: rows.find((r) => r.locale === "ru")?.[k] ?? "" }) as L3;
    return (data ?? []).map((c) => ({
      id: c.id, slug: c.slug, parentSlug: c.parent_id ? (slugById.get(c.parent_id) ?? null) : null, sortOrder: c.sort_order, imageUrl: c.image_url, isActive: c.is_active,
      name: l3(c.category_translations, "name"), description: l3(c.category_translations, "description"), products: (c.products as unknown as { count: number }[])[0]?.count ?? 0,
    }));
  },
  async saveCategory(c: Omit<CategoryRow, "products" | "id"> & { id?: string }) {
    const sb = await sbc();
    const parent = c.parentSlug ? (await sb.from("categories").select("id").eq("slug", c.parentSlug).maybeSingle()).data?.id ?? null : null;
    const row = { slug: c.slug, parent_id: parent, sort_order: c.sortOrder, image_url: c.imageUrl, is_active: c.isActive };
    const { data, error } = c.id ? await sb.from("categories").update(row).eq("id", c.id).select("id").single() : await sb.from("categories").insert(row).select("id").single();
    if (error || !data) throw new Error(error?.message ?? "SAVE_FAILED");
    for (const l of ["en", "de", "ru"] as const) {
      if (c.name[l]) await sb.from("category_translations").upsert({ category_id: data.id, locale: l, name: c.name[l], description: c.description[l] || null });
      else await sb.from("category_translations").delete().eq("category_id", data.id).eq("locale", l);
    }
  },
  async deleteCategory(id: string) {
    const sb = await sbc();
    const { count } = await sb.from("categories").select("id", { count: "exact", head: true }).eq("parent_id", id);
    if (count) throw new Error("HAS_CHILDREN");
    const { error } = await sb.from("categories").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
  async reorderCategories(ids: string[]) {
    const sb = await sbc();
    await Promise.all(ids.map((id, i) => sb.from("categories").update({ sort_order: i + 1 }).eq("id", id)));
  },
  async brands(): Promise<BrandRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("brands").select("id, slug, name, logo_url, is_active, products(count)").order("name");
    return (data ?? []).map((b) => ({ id: b.id, slug: b.slug, name: b.name, logoUrl: b.logo_url, isActive: b.is_active, products: (b.products as unknown as { count: number }[])[0]?.count ?? 0 }));
  },
  async saveBrand(b: Omit<BrandRow, "products" | "id"> & { id?: string }) {
    const sb = await sbc();
    const row = { slug: b.slug, name: b.name, logo_url: b.logoUrl, is_active: b.isActive };
    const { error } = b.id ? await sb.from("brands").update(row).eq("id", b.id) : await sb.from("brands").insert(row);
    if (error) throw new Error(error.message);
  },
  async deleteBrand(id: string) {
    const sb = await sbc();
    const { error } = await sb.from("brands").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },
  async customers(): Promise<CustomerRow[]> {
    const sb = await sbc();
    const [{ data: profiles }, { data: orders }] = await Promise.all([
      sb.from("profiles").select("id, full_name, role, created_at").order("created_at", { ascending: false }),
      sb.from("orders").select("user_id, grand_total, status").not("user_id", "is", null),
    ]);
    // Emails live in auth.users — readable only with the service role.
    const emails = new Map<string, string>();
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { data } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
      for (const u of data?.users ?? []) emails.set(u.id, u.email ?? "");
    }
    return (profiles ?? []).map((p) => {
      const mine = (orders ?? []).filter((o) => o.user_id === p.id);
      return { id: p.id, email: emails.get(p.id) ?? "—", name: p.full_name, role: p.role, orders: mine.length, spent: mine.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.grand_total, 0), createdAt: p.created_at };
    });
  },
  async setRole(userId: string, role: "customer" | "admin") {
    const sb = await sbc(); // guard_profile_role trigger forbids self-demotion and non-admin changes
    const { error } = await sb.from("profiles").update({ role }).eq("id", userId);
    if (error) throw new Error(error.message.includes("CANNOT_DEMOTE_SELF") ? "CANNOT_DEMOTE_SELF" : error.message);
  },
  async promos(): Promise<PromoRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("promo_codes").select("*").order("created_at", { ascending: false });
    return (data ?? []).map((p) => ({ id: p.id, code: p.code, type: p.type, value: p.value, minOrderAmount: p.min_order_amount, startsAt: p.starts_at, endsAt: p.ends_at, usageLimit: p.usage_limit, usedCount: p.used_count, isActive: p.is_active }));
  },
  async savePromo(p: Omit<PromoRow, "id" | "usedCount"> & { id?: string }) {
    const sb = await sbc();
    const row = { code: p.code, type: p.type, value: p.value, min_order_amount: p.minOrderAmount, starts_at: p.startsAt, ends_at: p.endsAt, usage_limit: p.usageLimit, is_active: p.isActive };
    const { error } = p.id ? await sb.from("promo_codes").update(row).eq("id", p.id) : await sb.from("promo_codes").insert(row);
    if (error) throw new Error(error.code === "23505" ? "CODE_TAKEN" : error.message);
  },
  async deletePromo(id: string) {
    const sb = await sbc();
    await sb.from("promo_codes").delete().eq("id", id);
  },
  async reviews(): Promise<ReviewRow[]> {
    const sb = await sbc();
    const { data } = await sb.from("reviews").select("*, products(slug, product_translations(locale, name))").order("created_at", { ascending: false }).limit(500);
    return (data ?? []).map((r) => ({
      id: r.id, productSlug: r.products?.slug ?? "", product: r.products?.product_translations.find((t) => t.locale === "en")?.name ?? "", author: r.author_name,
      rating: r.rating, title: r.title, body: r.body, locale: r.locale, isApproved: r.is_approved, createdAt: r.created_at,
    }));
  },
  async moderate(id: string, action: "approve" | "reject" | "delete") {
    const sb = await sbc();
    if (action === "delete") await sb.from("reviews").delete().eq("id", id);
    else await sb.from("reviews").update({ is_approved: action === "approve" }).eq("id", id);
  },
  async settings(): Promise<SettingsData> {
    const sb = await sbc();
    const [{ data: s }, { data: vat }] = await Promise.all([sb.from("store_settings").select("*").maybeSingle(), sb.from("vat_rates").select("country, rate")]);
    return {
      freeShippingThreshold: s?.free_shipping_threshold ?? 10000, flatShippingRate: s?.flat_shipping_rate ?? 590, expressShippingRate: s?.express_shipping_rate ?? 1290,
      homeCountry: s?.home_country ?? "DE", usdRate: Number(s?.usd_rate ?? 1.08), paymentMethods: s?.enabled_payment_methods ?? [], storeEmail: s?.store_email ?? "",
      lowStockAlerts: s?.low_stock_email_alerts ?? true, bankDetails: { account_holder: "", iban: "", bic: "", ...(s?.bank_details as object) },
      vatRates: Object.fromEntries((vat ?? []).map((v) => [v.country, Number(v.rate)])),
    };
  },
  async saveSettings(x: SettingsData) {
    const sb = await sbc();
    const { error } = await sb.from("store_settings").update({
      free_shipping_threshold: x.freeShippingThreshold, flat_shipping_rate: x.flatShippingRate, express_shipping_rate: x.expressShippingRate, home_country: x.homeCountry,
      usd_rate: x.usdRate, enabled_payment_methods: x.paymentMethods, store_email: x.storeEmail, low_stock_email_alerts: x.lowStockAlerts, bank_details: x.bankDetails,
    }).eq("id", true);
    if (error) throw new Error(error.message);
    await sb.from("vat_rates").upsert(Object.entries(x.vatRates).map(([country, rate]) => ({ country, rate })));
  },
};

export function ops() {
  return adminPreview() ? mem : db;
}
