import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type SavedAddress = { id: string; name: string; street: string; city: string; postalCode: string; country: string; phone: string | null; isDefault: boolean };

/** Addresses of the logged-in user (RLS: own rows only). */
export async function getMyAddresses(): Promise<SavedAddress[]> {
  const sb = await createClient();
  const { data } = await sb.from("addresses").select("*").order("is_default", { ascending: false }).order("created_at");
  return (data ?? []).map((a) => ({ id: a.id, name: a.name, street: a.street, city: a.city, postalCode: a.postal_code, country: a.country, phone: a.phone, isDefault: a.is_default }));
}

/** Saves the checkout address for a user if it isn't stored yet (first one becomes default). */
export async function rememberAddress(userId: string, a: { name: string; street: string; city: string; postalCode: string; country: string; phone?: string }) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const sb = createAdminClient();
  const { data: existing } = await sb.from("addresses").select("id, street, postal_code").eq("user_id", userId);
  if (existing?.some((e) => e.street === a.street && e.postal_code === a.postalCode)) return;
  await sb.from("addresses").insert({
    user_id: userId, name: a.name, street: a.street, city: a.city, postal_code: a.postalCode, country: a.country, phone: a.phone || null, is_default: !existing?.length,
  });
}
