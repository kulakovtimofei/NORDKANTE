"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { createBrowserClient } from "@supabase/ssr";
import { toast } from "sonner";
import { useRouter } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/format/money";

/** Supabase Realtime: toast for every new order (RLS limits order rows to admins). */
export function NewOrderListener() {
  const t = useTranslations("admin.ord");
  const locale = useLocale();
  const router = useRouter();
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    const sb = createBrowserClient(url, key);
    const ch = sb
      .channel("admin-orders")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "orders" }, (p) => {
        const o = p.new as { order_number: string; grand_total: number };
        toast.success(t("newToast", { number: o.order_number, total: formatMoney(o.grand_total, { locale, currency: "EUR", usdRate: 1 }) }), {
          action: { label: "→", onClick: () => router.push(`/admin/orders/${o.order_number}`) },
        });
        router.refresh();
      })
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [t, locale, router]);
  return null;
}
