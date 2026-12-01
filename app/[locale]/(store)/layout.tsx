import { getLocale, getTranslations } from "next-intl/server";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ConsentManager } from "@/components/cookies/consent-manager";
import { ConsentScripts } from "@/components/cookies/consent-scripts";
import { StoreProvider } from "@/components/providers/store-provider";
import { QuickViewHost } from "@/components/catalog/quick-view";
import { getCatalog } from "@/lib/data/catalog";
import { getCurrency } from "@/lib/data/currency";
import type { Locale } from "@/lib/i18n/routing";

export default async function StoreLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = (await getLocale()) as Locale;
  const [snap, currency, t] = await Promise.all([getCatalog(locale), getCurrency(), getTranslations("common")]);

  return (
    <StoreProvider
      value={{ currency, usdRate: snap.settings.usdRate, freeShippingThreshold: snap.settings.freeShippingThreshold }}
    >
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-aqua-400 px-4 py-2 text-abyss-950 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t("skipToContent")}
      </a>
      <AnnouncementBar />
      <Header />
      <div id="main" className="min-h-[60svh]">
        {children}
      </div>
      <Footer />
      <ConsentManager />
      <ConsentScripts />
      <QuickViewHost />
    </StoreProvider>
  );
}
