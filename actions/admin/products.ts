"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin/guard";
import { adminRepo, revalidateCatalog } from "@/lib/admin/repo";
import { productSchema } from "@/lib/admin/types";
import { createClient } from "@/lib/supabase/server";

type Fail = { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Images: same-site paths, https URLs, or (preview only) small data URLs. */
function imageUrlOk(url: string, preview: boolean) {
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  if (/^https:\/\/[^\s]+$/.test(url)) return true;
  return preview && /^data:image\/(png|jpeg|webp|avif);base64,/.test(url) && url.length < 2_800_000;
}

export async function saveProduct(input: unknown): Promise<{ ok: true; id: string } | Fail> {
  const admin = await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "INVALID", fieldErrors: Object.fromEntries(parsed.error.issues.map((i) => [i.path.join("."), i.message])) };
  }
  const p = parsed.data;
  const bad = p.images.findIndex((i) => !imageUrlOk(i.url, admin.preview));
  if (bad >= 0) return { ok: false, error: "INVALID", fieldErrors: { [`images.${bad}.url`]: "url" } };
  if (p.modelUrl && !/^(https:\/\/|\/)[^\s]+\.glb$/i.test(p.modelUrl)) return { ok: false, error: "INVALID", fieldErrors: { modelUrl: "url" } };
  const repo = adminRepo();
  if (await repo.slugTaken(p.slug, p.id)) return { ok: false, error: "INVALID", fieldErrors: { slug: "slugTaken" } };
  try {
    const id = await repo.saveProduct(p);
    revalidateCatalog();
    return { ok: true, id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "SAVE_FAILED" };
  }
}

export async function checkSlug(input: unknown): Promise<{ taken: boolean }> {
  await requireAdmin();
  const p = z.object({ slug: z.string().max(120), id: z.string().uuid().optional() }).safeParse(input);
  if (!p.success) return { taken: false };
  return { taken: await adminRepo().slugTaken(p.data.slug, p.data.id) };
}

export async function bulkProducts(input: unknown): Promise<{ ok: boolean }> {
  await requireAdmin();
  const p = z
    .object({ ids: z.array(z.string().uuid()).min(1).max(500), action: z.enum(["activate", "deactivate", "delete", "category"]), category: z.string().max(80).optional() })
    .safeParse(input);
  if (!p.success) return { ok: false };
  await adminRepo().bulk(p.data.ids, p.data.action, p.data.category);
  revalidateCatalog();
  return { ok: true };
}

export async function duplicateProduct(input: unknown): Promise<{ ok: true; id: string } | Fail> {
  await requireAdmin();
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  const repo = adminRepo();
  const src = await repo.getProduct(p.data.id);
  if (!src) return { ok: false, error: "NOT_FOUND" };
  let slug = `${src.slug}-copy`;
  for (let i = 2; await repo.slugTaken(slug); i++) slug = `${src.slug}-copy-${i}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const newId = await repo.saveProduct({
    ...src,
    id: undefined,
    slug,
    status: "draft",
    variants: src.variants.map((v) => ({ ...v, id: undefined, sku: `${v.sku}-${suffix}`.slice(0, 60), stock: 0 })),
  });
  revalidateCatalog();
  return { ok: true, id: newId };
}

export async function restockVariant(input: unknown): Promise<{ ok: true; stock: number } | { ok: false; error: string }> {
  await requireAdmin();
  const p = z.object({ variantId: z.string().uuid(), delta: z.number().int().min(-10_000).max(10_000).refine((n) => n !== 0), note: z.string().max(200).optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  try {
    const stock = await adminRepo().restock(p.data.variantId, p.data.delta, p.data.note ?? null);
    revalidateCatalog();
    return { ok: true, stock };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "FAILED" };
  }
}

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Uploads to Supabase Storage (admin-only storage policies). Preview mode: images become data URLs. */
export async function uploadMedia(form: FormData): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File) || (kind !== "image" && kind !== "model")) return { ok: false, error: "INVALID" };
  if (kind === "image" && (!IMAGE_TYPES.includes(file.type) || file.size > 5 * 1024 * 1024)) return { ok: false, error: "TYPE_OR_SIZE" };
  if (kind === "model" && (!file.name.toLowerCase().endsWith(".glb") || file.size > 20 * 1024 * 1024)) return { ok: false, error: "TYPE_OR_SIZE" };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (kind === "model" && bytes.subarray(0, 4).toString("ascii") !== "glTF") return { ok: false, error: "TYPE_OR_SIZE" };

  if (admin.preview) {
    if (kind === "model" || file.size > 2 * 1024 * 1024) return { ok: false, error: "PREVIEW" };
    return { ok: true, url: `data:${file.type};base64,${bytes.toString("base64")}` };
  }
  const bucket = kind === "image" ? "product-images" : "product-models";
  const ext = kind === "image" ? file.type.split("/")[1].replace("jpeg", "jpg") : "glb";
  const path = `${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;
  const sb = await createClient();
  const { error } = await sb.storage.from(bucket).upload(path, bytes, { contentType: kind === "image" ? file.type : "model/gltf-binary", upsert: false });
  if (error) return { ok: false, error: error.message };
  return { ok: true, url: sb.storage.from(bucket).getPublicUrl(path).data.publicUrl };
}
