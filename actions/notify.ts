"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { routing } from "@/lib/i18n/routing";

const schema = z.object({
  variantId: z.string().uuid(),
  email: z.string().trim().toLowerCase().email().max(254),
  locale: z.enum(routing.locales),
});

export type NotifyResult = { ok: true } | { ok: false; error: "invalid" | "rate_limited" | "unavailable" };

/** "Notify me when back in stock". Writes via service role (table is not client-writable). */
export async function requestStockNotification(input: unknown): Promise<NotifyResult> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { ok: false, error: "unavailable" };

  const sb = createAdminClient();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const { data: allowed } = await sb.rpc("check_rate_limit", { p_key: `notify:${ip}`, p_max: 10, p_window_seconds: 3600 });
  if (allowed === false) return { ok: false, error: "rate_limited" };

  const { error } = await sb
    .from("stock_notifications")
    .upsert(
      { variant_id: parsed.data.variantId, email: parsed.data.email, locale: parsed.data.locale },
      { onConflict: "variant_id,email", ignoreDuplicates: true },
    );
  // A duplicate (same email + variant) is success from the user's point of view.
  if (error && error.code !== "23505") return { ok: false, error: "unavailable" };
  return { ok: true };
}
