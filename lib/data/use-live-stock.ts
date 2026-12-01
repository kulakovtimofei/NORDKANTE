"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import type { CatalogVariant } from "@/lib/catalog/types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Subscribes to Supabase Realtime for the product's variants and returns live stock.
 * Falls back to the server-rendered values when Supabase isn't configured.
 */
export function useLiveStock(productId: string, initial: CatalogVariant[]) {
  const [overrides, setOverrides] = useState<Record<string, { stock: number; active: boolean }>>({});
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!url || !key) return;
    const sb = createBrowserClient(url, key);
    const channel = sb
      .channel(`stock:${productId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "product_variants", filter: `product_id=eq.${productId}` },
        (payload) => {
          const row = payload.new as { id: string; stock_quantity: number; is_active: boolean };
          setOverrides((o) => ({ ...o, [row.id]: { stock: row.stock_quantity, active: row.is_active } }));
        },
      )
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      sb.removeChannel(channel);
    };
  }, [productId]);

  const variants = initial.map((v) => (overrides[v.id] ? { ...v, stock: overrides[v.id].stock } : v));
  return { variants, live };
}
