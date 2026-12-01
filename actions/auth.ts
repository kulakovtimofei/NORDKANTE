"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { routing } from "@/lib/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { authAvailable } from "@/lib/auth/session";
import { getCartStore } from "@/lib/cart/store";
import { mergeGuestCart } from "@/lib/cart/merge";

export type AuthResult = { ok: true; redirectTo?: string } | { ok: false; error: string; field?: string };

const locale = z.enum(routing.locales);
const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(8).max(72);
/** Only same-site relative paths are allowed as post-login targets. */
const safeNext = (n: unknown) => (typeof n === "string" && /^\/[a-z0-9/_?=&.-]*$/i.test(n) && !n.startsWith("//") ? n : "/account");

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return process.env.NEXT_PUBLIC_SITE_URL ?? `${proto}://${host}`;
}

async function limited(kind: string, max = 10) {
  const store = getCartStore();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return store ? !(await store.rateLimit(`auth:${kind}:${ip}`, max, 600)) : false;
}

export async function signIn(input: unknown): Promise<AuthResult> {
  if (!authAvailable()) return { ok: false, error: "UNAVAILABLE" };
  const p = z.object({ email, password: z.string().min(1).max(72), locale, next: z.string().optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID_CREDENTIALS" };
  if (await limited("login")) return { ok: false, error: "RATE_LIMITED" };
  const sb = await createClient();
  const { data, error } = await sb.auth.signInWithPassword({ email: p.data.email, password: p.data.password });
  if (error || !data.user) return { ok: false, error: error?.code === "email_not_confirmed" ? "EMAIL_NOT_CONFIRMED" : "INVALID_CREDENTIALS" };
  await mergeGuestCart(data.user.id);
  return { ok: true, redirectTo: `/${p.data.locale}${safeNext(p.data.next)}` };
}

export async function signInWithMagicLink(input: unknown): Promise<AuthResult> {
  if (!authAvailable()) return { ok: false, error: "UNAVAILABLE" };
  const p = z.object({ email, locale, next: z.string().optional() }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID_EMAIL", field: "email" };
  if (await limited("magic", 5)) return { ok: false, error: "RATE_LIMITED" };
  const sb = await createClient();
  const { error } = await sb.auth.signInWithOtp({
    email: p.data.email,
    options: { emailRedirectTo: `${await origin()}/${p.data.locale}/auth/callback?next=${encodeURIComponent(safeNext(p.data.next))}`, shouldCreateUser: false },
  });
  // Do not reveal whether the email exists.
  if (error && error.status !== 400 && error.status !== 422) return { ok: false, error: "GENERIC" };
  return { ok: true };
}

export async function signUp(input: unknown): Promise<AuthResult> {
  if (!authAvailable()) return { ok: false, error: "UNAVAILABLE" };
  const p = z.object({ fullName: z.string().trim().min(2).max(120), email, password, locale, terms: z.literal(true) }).safeParse(input);
  if (!p.success) {
    const f = p.error.issues[0]?.path[0];
    return { ok: false, error: f === "password" ? "WEAK_PASSWORD" : f === "terms" ? "TERMS" : f === "email" ? "INVALID_EMAIL" : "INVALID_NAME", field: String(f) };
  }
  if (await limited("signup", 5)) return { ok: false, error: "RATE_LIMITED" };
  const sb = await createClient();
  const { data, error } = await sb.auth.signUp({
    email: p.data.email,
    password: p.data.password,
    options: {
      data: { full_name: p.data.fullName, locale: p.data.locale },
      emailRedirectTo: `${await origin()}/${p.data.locale}/auth/callback?next=/account`,
    },
  });
  if (error) return { ok: false, error: error.code === "weak_password" ? "WEAK_PASSWORD" : "GENERIC" };
  if (data.session && data.user) {
    await mergeGuestCart(data.user.id);
    return { ok: true, redirectTo: `/${p.data.locale}/account` };
  }
  return { ok: true }; // email confirmation required
}

export async function requestPasswordReset(input: unknown): Promise<AuthResult> {
  if (!authAvailable()) return { ok: false, error: "UNAVAILABLE" };
  const p = z.object({ email, locale }).safeParse(input);
  if (!p.success) return { ok: false, error: "INVALID_EMAIL", field: "email" };
  if (await limited("reset", 5)) return { ok: false, error: "RATE_LIMITED" };
  const sb = await createClient();
  await sb.auth.resetPasswordForEmail(p.data.email, {
    redirectTo: `${await origin()}/${p.data.locale}/auth/callback?next=/reset-password`,
  });
  return { ok: true }; // never reveal whether the address exists
}

export async function updatePassword(input: unknown): Promise<AuthResult> {
  if (!authAvailable()) return { ok: false, error: "UNAVAILABLE" };
  const p = z.object({ password, locale }).safeParse(input);
  if (!p.success) return { ok: false, error: "WEAK_PASSWORD", field: "password" };
  const sb = await createClient();
  const { error } = await sb.auth.updateUser({ password: p.data.password });
  if (error) return { ok: false, error: "SESSION_EXPIRED" };
  return { ok: true, redirectTo: `/${p.data.locale}/account` };
}

export async function signOut(input: unknown): Promise<AuthResult> {
  const l = locale.safeParse(input);
  if (authAvailable()) {
    const sb = await createClient();
    await sb.auth.signOut();
  }
  return { ok: true, redirectTo: `/${l.success ? l.data : "en"}` };
}
