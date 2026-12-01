"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth/session";

type R = { ok: true } | { ok: false; error: string };

export async function updateProfile(input: unknown): Promise<R> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "UNAUTHORIZED" };
  const p = z
    .object({
      fullName: z.string().trim().min(2).max(120),
      phone: z.string().trim().regex(/^\+?[0-9 ()/-]{6,20}$/).optional().or(z.literal("")),
      preferredLocale: z.enum(routing.locales),
    })
    .safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  const sb = await createClient(); // RLS: own row, role column not updatable
  const { error } = await sb.from("profiles").update({ full_name: p.data.fullName, phone: p.data.phone || null, preferred_locale: p.data.preferredLocale }).eq("id", user.id);
  if (error) return { ok: false, error: "GENERIC" };
  revalidatePath("/[locale]/account", "layout");
  return { ok: true };
}

export async function deleteAddress(input: unknown): Promise<R> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "UNAUTHORIZED" };
  const p = z.object({ id: z.string().uuid() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID" };
  const sb = await createClient();
  await sb.from("addresses").delete().eq("id", p.data.id); // RLS restricts to own rows
  revalidatePath("/[locale]/account/addresses", "page");
  return { ok: true };
}

/** GDPR: records a deletion request; processed by the store owner (orders kept for tax law). */
export async function requestAccountDeletion(): Promise<R> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "UNAUTHORIZED" };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { ok: false, error: "UNAVAILABLE" };
  const sb = createAdminClient();
  await sb.from("deletion_requests").insert({ user_id: user.id });
  await sb.from("profiles").update({ deletion_requested_at: new Date().toISOString() }).eq("id", user.id);
  return { ok: true };
}
