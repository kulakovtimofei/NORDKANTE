"use client";

import { createContext, useCallback, useContext, useMemo, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { flySource, flyToCart } from "@/lib/cart/fly";
import { addManyToCart, addToCart, applyPromoCode, removePromoCode, updateCartQuantity } from "@/actions/cart";
import { useMoney } from "@/components/providers/store-provider";
import { usePathname } from "@/lib/i18n/navigation";
import type { CartActionError, CartActionResult, CartView } from "@/lib/cart/types";

type CartCtx = {
  cart: CartView;
  pending: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (v: boolean) => void;
  add: (variantId: string, quantity: number, name: string) => Promise<boolean>;
  addMany: (variantIds: string[]) => Promise<boolean>;
  setQuantity: (variantId: string, quantity: number) => Promise<void>;
  remove: (variantId: string) => Promise<void>;
  applyPromo: (code: string) => Promise<string | null>;
  removePromo: () => Promise<void>;
  bump: number;
  /** false until the visitor's cart has been loaded after hydration */
  ready: boolean;
};

const Ctx = createContext<CartCtx | null>(null);

export function useCart() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCart must be used inside <CartProvider>");
  return v;
}

export function CartProvider({ initial, ready = true, children }: { initial: CartView; ready?: boolean; children: React.ReactNode }) {
  const locale = useLocale();
  const t = useTranslations("cart");
  const { format } = useMoney();
  const [cart, setCart] = useState(initial);
  const [seenInitial, setSeenInitial] = useState(initial);
  if (seenInitial !== initial) {
    setSeenInitial(initial);
    setCart(initial);
  }
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [pending, start] = useTransition();
  // Close the drawer on any navigation (links inside it, back/forward…)
  const pathname = usePathname();
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setDrawerOpen(false);
  }

  const errorText = useCallback(
    (e: CartActionError) => {
      switch (e.code) {
        case "OUT_OF_STOCK": return t("errors.OUT_OF_STOCK", { count: e.available });
        case "PROMO": return t(`promo.errors.${e.reason}`, { amount: format(e.minOrderAmount ?? 0) });
        default: return t(`errors.${e.code}`);
      }
    },
    [t, format],
  );

  const run = useCallback(
    (fn: () => Promise<CartActionResult>) =>
      new Promise<CartActionResult>((resolve) => {
        start(async () => {
          const r = await fn();
          setCart(r.cart);
          resolve(r);
        });
      }),
    [],
  );

  const value = useMemo<CartCtx>(
    () => ({
      cart,
      pending,
      drawerOpen,
      setDrawerOpen,
      bump,
      ready,
      add: async (variantId, quantity, name) => {
        const from = flySource();
        const r = await run(() => addToCart({ locale, variantId, quantity }));
        if (r.ok) {
          flyToCart(from);
          setBump((b) => b + 1);
          setDrawerOpen(true);
          toast.success(t("toast.added", { name }));
        } else toast.error(errorText(r.error));
        return r.ok;
      },
      addMany: async (variantIds) => {
        const from = flySource();
        const r = await run(() => addManyToCart({ locale, variantIds }));
        if (r.ok) {
          flyToCart(from);
          setBump((b) => b + 1);
          setDrawerOpen(true);
          toast.success(t("toast.addedMany"));
        } else toast.error(errorText(r.error));
        return r.ok;
      },
      setQuantity: async (variantId, quantity) => {
        const r = await run(() => updateCartQuantity({ locale, variantId, quantity }));
        if (!r.ok) toast.error(errorText(r.error));
      },
      remove: async (variantId) => {
        await run(() => updateCartQuantity({ locale, variantId, quantity: 0 }));
      },
      applyPromo: async (code) => {
        const r = await run(() => applyPromoCode({ locale, code }));
        if (r.ok) {
          toast.success(t("promo.applied", { code: r.cart.promoCode ?? code }));
          return null;
        }
        return errorText(r.error);
      },
      removePromo: async () => {
        await run(() => removePromoCode(locale));
      },
    }),
    [cart, pending, drawerOpen, bump, run, locale, t, errorText, ready],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
