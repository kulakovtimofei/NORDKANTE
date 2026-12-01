import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/auth-forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "auth.reset" });
  return { title: t("title"), robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/reset-password">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth.reset");
  return (
    <AuthShell title={t("title")} subtitle={t.has("subtitle") ? t("subtitle") : undefined}>
      <ResetForm />
    </AuthShell>
  );
}
