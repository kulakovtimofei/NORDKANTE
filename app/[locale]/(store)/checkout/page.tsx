import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/checkout-form";
import { getCatalog } from "@/lib/data/catalog";
import { getSessionUser } from "@/lib/auth/session";
import { getMyAddresses } from "@/lib/account/addresses";
import type { Locale } from "@/lib/i18n/routing";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("checkout"), robots: { index: false } };
}

export default async function CheckoutPage({ params }: PageProps<"/[locale]/checkout">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, snap, user] = await Promise.all([getTranslations("checkout"), getCatalog(locale as Locale), getSessionUser()]);
  const saved = user ? await getMyAddresses().catch(() => []) : [];
  return (
    <main className="mx-auto max-w-[1280px] px-4 pt-8 pb-24 md:px-10">
      <h1 className="text-display mb-8 text-[clamp(2.5rem,6vw,4.5rem)]">{t("title")}</h1>
      <CheckoutForm
        userEmail={user?.email ?? null}
        countries={snap.settings.shippingCountries}
        homeCountry={snap.settings.homeCountry}
        paymentMethods={snap.settings.paymentMethods}
        rates={{ standard: snap.settings.flatShippingRate, express: snap.settings.expressShippingRate }}
        saved={saved}
      />
    </main>
  );
}
