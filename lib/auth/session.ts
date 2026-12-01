import "server-only";
import { cache } from "react";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type SessionUser = { id: string; email: string; fullName: string | null; role: "customer" | "admin"; preferredLocale: string };

export const authAvailable = () => !!getSupabaseEnv();

/** Current user (verified with the Auth server) + profile, or null. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!authAvailable()) return null;
  const sb = await createClient();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await sb.from("profiles").select("full_name, role, preferred_locale").eq("id", data.user.id).maybeSingle();
  return {
    id: data.user.id,
    email: data.user.email ?? "",
    fullName: profile?.full_name ?? (data.user.user_metadata?.full_name as string | undefined) ?? null,
    role: profile?.role ?? "customer",
    preferredLocale: profile?.preferred_locale ?? "en",
  };
});
