"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { REVIEWS_TAG } from "@/lib/data/reviews";

type R = { ok: true } | { ok: false; error: string };
const fail = (e: unknown): R => ({ ok: false, error: e instanceof Error ? e.message : "FAILED" });
const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const l3 = z.object({ en: z.string().trim().max(160), de: z.string().trim().max(160), ru: z.string().trim().max(160) });
const l3long = z.object({ en: z.string().trim().max(2000), de: z.string().trim().max(2000), ru: z.string().trim().max(2000) });
const REASONS = ["restock", "manual_adjustment", "return"] as const;

/* ── Inventory ── */
export async function adjustStock(input: unknown): Promise<R & { stock?: number }> {
  await requireAdmin();
  const p = z.object({ variantId: z.string().uuid(), mode: z.enum(["delta", "set"]), value: z.number().int().min(-100_000).max(100_000), reason: z.enum(REASONS), note: z.string().trim().min(2).max(200) }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    const rows = await ops().inventory();
    const cur = rows.find((r) => r.variantId === p.data.variantId)?.stock ?? 0;
    const delta = p.data.mode === "set" ? p.data.value - cur : p.data.value;
    if (delta === 0) return { ok: true, stock: cur };
    const stock = await ops().adjust(p.data.variantId, delta, p.data.reason, p.data.note);
    updateTag(CATALOG_TAG);
    return { ok: true, stock };
  } catch (e) {
    return fail(e);
  }
}

export async function getMovements(input: unknown) {
  await requireAdmin();
  const p = z.object({ variantId: z.string().uuid() }).safeParse(input);
  return p.success ? ops().movements(p.data.variantId) : [];
}

export type ImportLine = { line: number; sku: string; delta: number; current: number | null; next: number | null; error: string | null };

/** CSV bulk restock: `sku,delta` per line. apply=false → validation preview only. */
export async function importStock(input: unknown): Promise<{ ok: boolean; lines: ImportLine[]; applied: number }> {
  await requireAdmin();
  const p = z.object({ csv: z.string().max(200_000), apply: z.boolean() }).safeParse(input);
  if (!p.success) return { ok: false, lines: [], applied: 0 };
  const inv = await ops().inventory();
  const bySku = new Map(inv.map((r) => [r.sku.toUpperCase(), r]));
  const lines: ImportLine[] = [];
  p.data.csv.split(/\r?\n/).forEach((raw, i) => {
    const row = raw.trim();
    if (!row || (i === 0 && /sku/i.test(row))) return;
    const [skuRaw, deltaRaw] = row.split(/[;,\t]/).map((x) => x.trim().replace(/^"|"$/g, ""));
    const sku = (skuRaw ?? "").toUpperCase();
    const delta = Number(deltaRaw);
    const v = bySku.get(sku);
    const error = !v ? "UNKNOWN_SKU" : !Number.isInteger(delta) || delta === 0 ? "INVALID_DELTA" : v.stock + delta < 0 ? "NEGATIVE_STOCK" : null;
    lines.push({ line: i + 1, sku, delta: Number.isFinite(delta) ? delta : 0, current: v?.stock ?? null, next: v && !error ? v.stock + delta : null, error });
  });
  const valid = lines.length > 0 && lines.every((l) => !l.error);
  if (!p.data.apply || !valid) return { ok: valid, lines, applied: 0 };
  for (const l of lines) await ops().adjust(bySku.get(l.sku)!.variantId, l.delta, l.delta > 0 ? "restock" : "manual_adjustment", "CSV import");
  updateTag(CATALOG_TAG);
  return { ok: true, lines, applied: lines.length };
}

/* ── Orders ── */
const orderNumber = z.string().regex(/^NK-\d{4}-\d{6}$/);
export async function setOrderStatus(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ number: orderNumber, to: z.enum(["paid", "processing", "shipped", "delivered", "cancelled", "refunded"]), note: z.string().trim().max(500).optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    await ops().setStatus(p.data.number, p.data.to, p.data.note || null);
    if (p.data.to === "cancelled") updateTag(CATALOG_TAG); // stock returned
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
export async function saveOrderNote(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ number: orderNumber, note: z.string().max(2000) }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  await ops().note(p.data.number, p.data.note);
  return { ok: true };
}
export async function markOrderPaid(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ number: orderNumber }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  await ops().markPaid(p.data.number);
  return { ok: true };
}

/* ── Categories & brands ── */
export async function saveCategory(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid().optional(), slug, parentSlug: z.string().nullable(), sortOrder: z.number().int().min(0).max(10_000), name: l3, description: l3long, imageUrl: z.string().max(500).nullable(), isActive: z.boolean() })
    .refine((c) => !!c.name.en, { path: ["name"], message: "enRequired" })
    .safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message === "enRequired" ? "EN_REQUIRED" : "INVALID" };
  if (p.data.parentSlug === p.data.slug) return { ok: false, error: "INVALID" };
  try {
    await ops().saveCategory(p.data);
    updateTag(CATALOG_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
export async function deleteCategory(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    await ops().deleteCategory(p.data.id);
    updateTag(CATALOG_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
export async function reorderCategories(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ ids: z.array(z.string().uuid()).max(500) }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  await ops().reorderCategories(p.data.ids);
  updateTag(CATALOG_TAG);
  return { ok: true };
}
export async function saveBrand(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid().optional(), slug, name: z.string().trim().min(1).max(80), logoUrl: z.string().max(500).nullable(), isActive: z.boolean() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    await ops().saveBrand(p.data);
    updateTag(CATALOG_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
export async function deleteBrand(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    await ops().deleteBrand(p.data.id);
    updateTag(CATALOG_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ── Customers ── */
export async function setCustomerRole(input: unknown): Promise<R> {
  const admin = await requireAdmin();
  const p = z.object({ userId: z.string().uuid(), role: z.enum(["customer", "admin"]) }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  if (p.data.userId === admin.id && p.data.role !== "admin") return { ok: false, error: "CANNOT_DEMOTE_SELF" };
  try {
    await ops().setRole(p.data.userId, p.data.role);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/* ── Promo codes ── */
export async function savePromo(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z
    .object({
      id: z.string().uuid().optional(),
      code: z.string().trim().toUpperCase().min(3).max(30).regex(/^[A-Z0-9_-]+$/),
      type: z.enum(["percent", "fixed", "free_shipping"]),
      value: z.number().int().min(0).max(10_000_000),
      minOrderAmount: z.number().int().min(0).max(10_000_000),
      startsAt: z.string().datetime({ offset: true }).nullable(),
      endsAt: z.string().datetime({ offset: true }).nullable(),
      usageLimit: z.number().int().min(1).max(1_000_000).nullable(),
      isActive: z.boolean(),
    })
    .refine((x) => x.type !== "percent" || (x.value >= 1 && x.value <= 100), { message: "PERCENT_RANGE" })
    .refine((x) => !x.startsAt || !x.endsAt || x.startsAt < x.endsAt, { message: "DATES" })
    .safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message?.match(/^[A-Z_]+$/) ? p.error.issues[0].message : "INVALID" };
  const existing = await ops().promos();
  if (existing.some((x) => x.code.toUpperCase() === p.data.code && x.id !== p.data.id)) return { ok: false, error: "CODE_TAKEN" };
  try {
    await ops().savePromo(p.data);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
export async function deletePromo(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  await ops().deletePromo(p.data.id);
  return { ok: true };
}

/* ── Reviews ── */
export async function moderateReview(input: unknown): Promise<R> {
  await requireAdmin();
  const p = z.object({ id: z.string().min(1).max(64), action: z.enum(["approve", "reject", "delete"]) }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  await ops().moderate(p.data.id, p.data.action);
  updateTag(REVIEWS_TAG);
  updateTag(CATALOG_TAG); // ratings
  return { ok: true };
}

/* ── Settings ── */
export async function saveSettings(input: unknown): Promise<R> {
  await requireAdmin();
  const cents = z.number().int().min(0).max(10_000_000);
  const p = z
    .object({
      freeShippingThreshold: cents, flatShippingRate: cents, expressShippingRate: cents,
      homeCountry: z.string().length(2).toUpperCase(), usdRate: z.number().min(0.01).max(100),
      paymentMethods: z.array(z.enum(["stripe", "cash_on_delivery", "bank_transfer"])).min(1),
      storeEmail: z.string().email().max(254), lowStockAlerts: z.boolean(),
      bankDetails: z.object({ account_holder: z.string().max(120), iban: z.string().max(42), bic: z.string().max(11) }),
      vatRates: z.record(z.string().length(2), z.number().min(0).max(50)),
    })
    .refine((s) => s.vatRates[s.homeCountry] !== undefined, { message: "HOME_VAT" })
    .safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues[0]?.message === "HOME_VAT" ? "HOME_VAT" : "INVALID" };
  try {
    await ops().saveSettings(p.data);
    updateTag(CATALOG_TAG);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
