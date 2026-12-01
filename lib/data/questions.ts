import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { getSupabaseEnv } from "@/lib/supabase/env";

export type Question = { id: string; body: string; answer: string | null; locale: string; createdAt: string };

async function fetchQuestions(productId: string): Promise<Question[]> {
  const env = getSupabaseEnv();
  if (!env) return [];
  const sb = createClient<Database>(env.url, env.anonKey, { auth: { persistSession: false } });
  const { data, error } = await sb
    .from("questions")
    .select("id, body, answer, locale, created_at")
    .eq("product_id", productId)
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) return [];
  return (data ?? []).map((q) => ({ id: q.id, body: q.body, answer: q.answer, locale: q.locale, createdAt: q.created_at }));
}

export const getQuestions = unstable_cache(fetchQuestions, ["product-questions"], { tags: ["questions"], revalidate: 600 });
