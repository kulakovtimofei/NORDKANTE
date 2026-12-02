import type { Metadata } from "next";
import { getLocale, getTranslations, setRequestLocale } from "next-intl/server";
import { LegalPage } from "@/components/legal/legal-page";
import { getCatalog } from "@/lib/data/catalog";
import { formatMoney } from "@/lib/format/money";
import type { Locale } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/shipping-returns">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("shipping.title") };
}

export default async function Page({ params }: PageProps<"/[locale]/shipping-returns">) {
  setRequestLocale((await params).locale);
  const locale = (await getLocale()) as Locale;
  const snap = await getCatalog(locale);
  // Legal text: amounts in the contract currency (EUR).
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  return (
    <LegalPage
      page="shipping"
      values={{ flat: m(snap.settings.flatShippingRate), free: m(snap.settings.freeShippingThreshold), express: m(snap.settings.expressShippingRate) }}
    />
  );
}
