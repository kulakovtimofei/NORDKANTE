import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { mergeGuestCart } from "@/lib/cart/merge";

/** Email links (magic link, confirmation, password reset) land here with ?code=… */
export async function GET(req: NextRequest, ctx: RouteContext<"/[locale]/auth/callback">) {
  const { locale } = await ctx.params;
  const code = req.nextUrl.searchParams.get("code");
  const nextParam = req.nextUrl.searchParams.get("next") ?? "/account";
  const next = /^\/[a-z0-9/_-]*$/i.test(nextParam) ? nextParam : "/account";
  if (code) {
    const sb = await createClient();
    const { data, error } = await sb.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      await mergeGuestCart(data.user.id);
      return NextResponse.redirect(new URL(`/${locale}${next}`, req.url));
    }
  }
  return NextResponse.redirect(new URL(`/${locale}/login?error=link`, req.url));
}
