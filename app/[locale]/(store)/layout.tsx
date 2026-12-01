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
import { buildCartView } from "@/lib/cart/service";
import { getWishlistIds } from "@/lib/wishlist/service";
import { getSessionUser } from "@/lib/auth/session";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { SessionProvider } from "@/components/providers/session-provider";
import { CartProvider } from "@/components/cart/cart-provider";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { Toaster } from "sonner";
import type { Locale } from "@/lib/i18n/routing";

export default async function StoreLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = (await getLocale()) as Locale;
  const [snap, currency, t, cart, wish, user] = await Promise.all([getCatalog(locale), getCurrency(), getTranslations("common"), buildCartView(locale), getWishlistIds(), getSessionUser()]);

  return (
    <StoreProvider
      value={{ currency, usdRate: snap.settings.usdRate, freeShippingThreshold: snap.settings.freeShippingThreshold }}
    >
      <SessionProvider user={user ? { email: user.email, name: user.fullName, isAdmin: user.role === "admin" } : null}>
      <WishlistProvider initial={wish}>
      <CartProvider initial={cart}>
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
      </CartProvider>
      </WishlistProvider>
      </SessionProvider>
    </StoreProvider>
  );
}
