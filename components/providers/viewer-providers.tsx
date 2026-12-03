"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { getViewerState, type ViewerState } from "@/actions/viewer";
import { usePathname } from "@/lib/i18n/navigation";
import { SessionProvider } from "./session-provider";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { CartProvider } from "@/components/cart/cart-provider";
import type { CartView } from "@/lib/cart/types";

/**
 * Starts from an anonymous state (same HTML for everyone, so pages can be static) and loads the
 * visitor's cart / wishlist / session right after hydration and again after each navigation
 * (login, logout and checkout all navigate).
 */
export function ViewerProviders({ emptyCart, children }: { emptyCart: CartView; children: React.ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const [state, setState] = useState<ViewerState | null>(null);
  useEffect(() => {
    let alive = true;
    getViewerState(locale).then((s) => alive && setState(s)).catch(() => {});
    return () => { alive = false; };
  }, [locale, pathname]);
  return (
    <SessionProvider user={state?.user ?? null}>
      <WishlistProvider initial={state?.wishlist ?? EMPTY}>
        <CartProvider initial={state?.cart ?? emptyCart} ready={!!state}>{children}</CartProvider>
      </WishlistProvider>
    </SessionProvider>
  );
}
const EMPTY: string[] = [];
