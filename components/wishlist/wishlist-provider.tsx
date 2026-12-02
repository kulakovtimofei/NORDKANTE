"use client";

import { createContext, useCallback, useContext, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";
import { toggleWishlist } from "@/actions/wishlist";
import { cn } from "@/lib/utils";

type Ctx = { ids: Set<string>; toggle: (id: string) => void; pending: boolean };
const C = createContext<Ctx | null>(null);

export function WishlistProvider({ initial, children }: { initial: string[]; children: React.ReactNode }) {
  const [ids, setIds] = useState(() => new Set(initial));
  // Server state arrives after hydration: adopt it when the prop changes.
  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setIds(new Set(initial));
  }
  const [pending, start] = useTransition();
  const toggle = useCallback((id: string) => {
    setIds((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
    start(async () => {
      const r = await toggleWishlist({ productId: id });
      if (r.ok) setIds(new Set(r.ids));
    });
  }, []);
  return <C.Provider value={{ ids, toggle, pending }}>{children}</C.Provider>;
}

export function useWishlist() {
  const v = useContext(C);
  if (!v) throw new Error("useWishlist must be used inside <WishlistProvider>");
  return v;
}

export function WishlistButton({ productId, name, className, iconClassName }: { productId: string; name: string; className?: string; iconClassName?: string }) {
  const t = useTranslations("product");
  const { ids, toggle } = useWishlist();
  const on = ids.has(productId);
  return (
    <button type="button" aria-pressed={on} aria-label={`${t("addToWishlist")}: ${name}`} onClick={() => toggle(productId)} className={className}>
      <Heart className={cn("size-4", on && "fill-buoy-500 text-buoy-500", iconClassName)} />
    </button>
  );
}
