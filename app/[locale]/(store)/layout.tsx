import { getTranslations, setRequestLocale } from "next-intl/server";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { ConsentManager } from "@/components/cookies/consent-manager";
import { ConsentScripts } from "@/components/cookies/consent-scripts";
import { StoreProvider } from "@/components/providers/store-provider";
import { QuickViewHost } from "@/components/catalog/quick-view";
import { getCatalog } from "@/lib/data/catalog";
import { buildCartView } from "@/lib/cart/service";
import { ViewerProviders } from "@/components/providers/viewer-providers";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Toaster } from "sonner";
import type { Locale } from "@/lib/i18n/routing";

/** No cookies are read here: per-visitor state is loaded client-side (ViewerProviders) so pages can be static. */
export default async function StoreLayout({ children, params }: LayoutProps<"/[locale]">) {
  const locale = (await params).locale as Locale;
  setRequestLocale(locale);
  const [snap, t, emptyCart] = await Promise.all([getCatalog(locale), getTranslations("common"), buildCartView(locale, { token: null })]);

  return (
    <StoreProvider
      value={{ usdRate: snap.settings.usdRate, freeShippingThreshold: snap.settings.freeShippingThreshold }}
    >
      <ViewerProviders emptyCart={emptyCart}>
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
      <CartDrawer />
      <Toaster theme="dark" position="top-center" toastOptions={{ style: { background: "#0c2a30", border: "1px solid rgb(238 246 244 / 0.12)", color: "#eef6f4" } }} />
      </ViewerProviders>
    </StoreProvider>
  );
}
