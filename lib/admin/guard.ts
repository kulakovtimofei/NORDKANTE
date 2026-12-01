import "server-only";
import { notFound } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { getCartStore } from "@/lib/cart/store";

/**
 * Admin preview for local/e2e use WITHOUT a database: requires ADMIN_PREVIEW=1 AND the
 * in-memory store (no Supabase, or CART_DEV_MEMORY=1). Never active against Supabase.
 */
export function adminPreview() {
  return process.env.ADMIN_PREVIEW === "1" && getCartStore()?.kind === "memory";
}

export type AdminUser = { id: string | null; email: string; name: string; preview: boolean };

/** Call at the top of EVERY admin page and server action (defense in depth with proxy.ts). */
export async function requireAdmin(): Promise<AdminUser> {
  if (adminPreview()) return { id: null, email: "preview@localhost", name: "Preview admin", preview: true };
  const user = await getSessionUser();
  if (!user || user.role !== "admin") notFound();
  return { id: user.id, email: user.email, name: user.fullName ?? user.email, preview: false };
}
