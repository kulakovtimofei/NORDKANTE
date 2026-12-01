import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/components/legal/legal-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/imprint">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("imprint.title") };
}

export default async function Page({ params }: PageProps<"/[locale]/imprint">) {
  setRequestLocale((await params).locale);
  return <LegalPage page="imprint" />;
}
