import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { newToken } from "./store";
import { readCartToken, writeCartToken } from "./service";

/**
 * After login: merge the guest cart into the user's cart (quantities summed, capped by stock —
 * see merge_carts()) and point the tl_cart cookie at the user's cart.
 */
export async function mergeGuestCart(userId: string) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  const sb = createAdminClient();
  const guest = (await readCartToken()) ?? "";
  const { data: cartId, error } = await sb.rpc("merge_carts", { p_session_token: guest, p_user_id: userId });
  if (error || !cartId) return;
  const { data: cart } = await sb.from("carts").select("session_token").eq("id", cartId).maybeSingle();
  let token = cart?.session_token ?? null;
  if (!token) {
    token = newToken();
    await sb.from("carts").update({ session_token: token }).eq("id", cartId);
  }
  await writeCartToken(token);
}
