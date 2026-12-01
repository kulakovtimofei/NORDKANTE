import createIntlMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/lib/i18n/routing";
import { updateSession } from "@/lib/supabase/proxy";

const intl = createIntlMiddleware(routing);
const ADMIN_PATH = new RegExp(`^/(${routing.locales.join("|")})/admin(/|$)`);

export async function proxy(request: NextRequest) {
  // 1. Locale detection / redirect (cookie → Accept-Language → default).
  const response = intl(request);
  if (response.headers.get("location")) return response;

  // 2. Supabase session refresh (writes refreshed auth cookies onto the response).
  const { userId, supabase } = await updateSession(request, response);

  // 3. Admin guard (optimistic; every admin server action re-checks with requireAdmin()).
  if (ADMIN_PATH.test(request.nextUrl.pathname)) {
    let isAdmin = false;
    if (userId && supabase) {
      const { data } = await supabase.rpc("is_admin");
      isAdmin = data === true;
    }
    if (!isAdmin) {
      // Non-admins must not learn that /admin exists: render the regular localized 404.
      const locale = request.nextUrl.pathname.split("/")[1];
      return NextResponse.rewrite(new URL(`/${locale}/__404`, request.url), { status: 404 });
    }
  }

  return response;
}

export const config = {
  // Skip API routes, Next internals and files with an extension.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
