import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@/lib/auth/require";
import { createClient } from "@/lib/supabase/server";
import { DeleteAccount, ProfileForm } from "@/components/account/account-client";

export default async function ProfilePage({ params }: PageProps<"/[locale]/account/profile">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations("account");
  const sb = await createClient();
  const { data: p } = await sb.from("profiles").select("full_name, phone, preferred_locale").eq("id", user.id).maybeSingle();
  return (
    <div className="space-y-10">
      <section className="max-w-lg space-y-4">
        <h2 className="font-display text-2xl uppercase">{t("nav.profile")}</h2>
        <p className="text-sm text-pebble-400">{user.email}</p>
        <ProfileForm initial={{ fullName: p?.full_name ?? user.fullName ?? "", phone: p?.phone ?? "", preferredLocale: p?.preferred_locale ?? "en" }} />
      </section>
      <section className="max-w-lg space-y-3 rounded-[16px] border border-buoy-500/30 p-5">
        <h2 className="font-display text-xl uppercase">{t("profile.delete.title")}</h2>
        <DeleteAccount />
      </section>
    </div>
  );
}
