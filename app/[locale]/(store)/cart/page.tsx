import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CartPage } from "@/components/cart/cart-page";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return { title: t("cart"), robots: { index: false } };
}

export default async function Page({ params }: PageProps<"/[locale]/cart">) {
  setRequestLocale((await params).locale);
  const t = await getTranslations("cart");
  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-8 pb-24 md:px-10">
      <h1 className="heading-xl mb-8">{t("title")}</h1>
      <CartPage />
    </main>
  );
}
