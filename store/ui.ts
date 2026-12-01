"use client";

import { create } from "zustand";

/** UI-only state. Cart, wishlist and orders live in the database. */
type UIState = {
  searchOpen: boolean;
  mobileNavOpen: boolean;
  quickViewSlug: string | null;
  setSearchOpen: (v: boolean) => void;
  setMobileNavOpen: (v: boolean) => void;
  openQuickView: (slug: string) => void;
  closeQuickView: () => void;
};

export const useUI = create<UIState>((set) => ({
  searchOpen: false,
  mobileNavOpen: false,
  quickViewSlug: null,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  openQuickView: (quickViewSlug) => set({ quickViewSlug }),
  closeQuickView: () => set({ quickViewSlug: null }),
}));
