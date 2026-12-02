"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { getCartStore } from "@/lib/cart/store";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendMail } from "@/lib/email";

const g = globalThis as unknown as { __nkNewsletter?: Map<string, { email: string; locale: string; token: string; confirmedAt: string | null }> };
export const memNewsletter = async () => (g.__nkNewsletter ??= new Map());

/**
 * Double opt-in signup. Always answers the same way (no address enumeration); the address only
 * counts once the emailed link is confirmed. Consent is mandatory (unticked checkbox in the UI).
 */
export async function subscribeNewsletter(input: unknown): Promise<{ ok: boolean; error?: "INVALID" | "CONSENT" | "RATE_LIMITED" | "UNAVAILABLE" }> {
  const p = z.object({ email: z.string().trim().toLowerCase().email().max(254), locale: z.enum(routing.locales), consent: z.literal(true), source: z.string().max(40).optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: p.error.issues.some((i) => i.path[0] === "consent") ? "CONSENT" : "INVALID" };
  const store = getCartStore();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (store && !(await store.rateLimit(`newsletter:${ip}`, 5, 3600))) return { ok: false, error: "RATE_LIMITED" };

  const token = randomBytes(24).toString("hex");
  const { email, locale, source } = p.data;
  if (store?.kind === "memory") {
    const m = await memNewsletter();
    if (!m.get(email)?.confirmedAt) m.set(email, { email, locale, token, confirmedAt: null });
  } else if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const sb = createAdminClient();
    const { data: existing } = await sb.from("newsletter_subscribers").select("id, confirmed_at").ilike("email", email).maybeSingle();
    if (existing?.confirmed_at) return { ok: true };
    if (existing) await sb.from("newsletter_subscribers").update({ confirm_token: token, locale, consent_at: new Date().toISOString() }).eq("id", existing.id);
    else await sb.from("newsletter_subscribers").insert({ email, locale, source: source ?? "home", confirm_token: token });
  } else return { ok: false, error: "UNAVAILABLE" };

  const t = await getTranslations({ locale, namespace: "email.newsletter" });
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  await sendMail({ to: email, subject: t("subject"), text: `${t("body")}\n\n${base}/${locale}/newsletter/confirm?token=${token}\n\n${t("ignore")}` });
  return { ok: true };
}
