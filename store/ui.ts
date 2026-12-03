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
  /** Nord assistant: chat open, the hero is showing the big Nord, a quick question asked from the hero. */
  guideOpen: boolean;
  heroGuide: boolean;
  guideAsk: string | null;
  setGuideOpen: (v: boolean) => void;
  setHeroGuide: (v: boolean) => void;
  askGuide: (key: string | null) => void;
};

export const useUI = create<UIState>((set) => ({
  searchOpen: false,
  mobileNavOpen: false,
  quickViewSlug: null,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
  openQuickView: (quickViewSlug) => set({ quickViewSlug }),
  closeQuickView: () => set({ quickViewSlug: null }),
  guideOpen: false,
  heroGuide: false,
  guideAsk: null,
  setGuideOpen: (guideOpen) => set({ guideOpen }),
  setHeroGuide: (heroGuide) => set({ heroGuide }),
  askGuide: (guideAsk) => set(guideAsk ? { guideAsk, guideOpen: true } : { guideAsk: null }),
}));
