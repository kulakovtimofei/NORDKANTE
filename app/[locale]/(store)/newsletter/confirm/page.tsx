import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/lib/i18n/navigation";
import { getCartStore } from "@/lib/cart/store";
import { createAdminClient } from "@/lib/supabase/admin";
import { memNewsletter } from "@/actions/newsletter";

export const metadata = { robots: { index: false } };

async function confirm(token: string) {
  if (!/^[a-f0-9]{48}$/.test(token)) return false;
  if (getCartStore()?.kind === "memory") {
    for (const s of (await memNewsletter()).values()) if (s.token === token) { s.confirmedAt = new Date().toISOString(); return true; }
    return false;
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const { data } = await createAdminClient().from("newsletter_subscribers").update({ confirmed_at: new Date().toISOString(), confirm_token: null }).eq("confirm_token", token).select("id");
  return !!data?.length;
}

export default async function ConfirmPage({ params, searchParams }: PageProps<"/[locale]/newsletter/confirm">) {
  setRequestLocale((await params).locale);
  const token = (await searchParams).token;
  const ok = typeof token === "string" && (await confirm(token));
  const t = await getTranslations("home.newsletter");
  return (
    <main className="grain flex min-h-[60svh] flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      {ok ? <CheckCircle2 className="relative z-10 size-12 text-aqua-400" aria-hidden="true" /> : <XCircle className="relative z-10 size-12 text-buoy-500" aria-hidden="true" />}
      <h1 className="text-display relative z-10 text-[clamp(2rem,6vw,3.5rem)]">{ok ? t("confirmedTitle") : t("invalidTitle")}</h1>
      <p className="relative z-10 max-w-md text-pebble-400">{ok ? t("confirmedBody") : t("invalidBody")}</p>
      <Button asChild className="relative z-10"><Link href="/catalog">{t("cta")}</Link></Button>
    </main>
  );
}
