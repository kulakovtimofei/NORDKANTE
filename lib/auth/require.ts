import "server-only";
import { redirect } from "next/navigation";
import { getSessionUser } from "./session";

/** Use in EVERY protected page (layouts and pages render in parallel — a layout check alone is not enough). */
export async function requireUser(locale: string, next = "/account") {
  const user = await getSessionUser();
  if (!user) redirect(`/${locale}/login?next=${encodeURIComponent(next)}`);
  return user;
}
