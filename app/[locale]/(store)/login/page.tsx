import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/auth-forms";
import { getSessionUser } from "@/lib/auth/session";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "meta" });
  return { title: t("login"), robots: { index: false } };
}

export default async function Page({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  if (await getSessionUser()) redirect(`/${locale}${next && next.startsWith("/") && !next.startsWith("//") ? next : "/account"}`);
  const t = await getTranslations("auth.login");
  return (
    <AuthShell title={t("title")} subtitle={t("subtitle")}>
      <LoginForm next={next} linkError={sp.error === "link"} />
    </AuthShell>
  );
}
