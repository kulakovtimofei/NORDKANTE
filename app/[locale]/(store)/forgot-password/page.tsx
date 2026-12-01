import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/auth-forms";

export async function generateMetadata({ params }: PageProps<"/[locale]/forgot-password">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "auth.forgot" });
  return { title: t("title"), robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/forgot-password">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("auth.forgot");
  return (
    <AuthShell title={t("title")} subtitle={t.has("subtitle") ? t("subtitle") : undefined}>
      <ForgotForm />
    </AuthShell>
  );
}
