"use client";

import { useMemo, useState } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Link } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/format/money";
import type { OrderRow } from "@/lib/admin/ops";

export const STATUS_TONE: Record<string, string> = {
  pending_payment: "bg-amber-500/15 text-amber-700 dark:text-amber-400", paid: "bg-primary/15 text-primary", processing: "bg-sky-500/15 text-sky-700 dark:text-sky-400",
  shipped: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300", delivered: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400", cancelled: "bg-secondary text-muted-foreground", refunded: "bg-destructive/15 text-destructive",
};
const STATUSES = ["pending_payment", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"];

export function OrdersView({ rows }: { rows: OrderRow[] }) {
  const t = useTranslations("admin.ord");
  const tn = useTranslations("admin.nav");
  const ts = useTranslations("order.status");
  const tk = useTranslations("checkout.payment");
  const tc = useTranslations("admin.common");
  const locale = useLocale();
  const fmt = useFormatter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [method, setMethod] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((r) => (!s || r.number.toLowerCase().includes(s) || r.email.toLowerCase().includes(s)) && (!status || r.status === status) && (!method || r.paymentMethod === method) && (!from || r.createdAt.slice(0, 10) >= from) && (!to || r.createdAt.slice(0, 10) <= to));
  }, [rows, q, status, method, from, to]);
  const field = "h-9 rounded-lg border border-input bg-card px-2 text-sm";
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">{tn("orders")}</h1>
      <div className="flex flex-wrap gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("searchPh")} aria-label={t("searchPh")} className={`${field} min-w-56 flex-1 px-3`} />
        <select className={field} value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t("status")}>
          <option value="">{t("status")}: {tc("all")}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{ts(s as "paid")}</option>)}
        </select>
        <select className={field} value={method} onChange={(e) => setMethod(e.target.value)} aria-label={t("method")}>
          <option value="">{t("method")}: {tc("all")}</option>
          {["bank_transfer", "cash_on_delivery", "stripe"].map((m) => <option key={m} value={m}>{tk(m as "stripe")}</option>)}
        </select>
        <label className="flex items-center gap-1 text-sm">{t("from")} <input type="date" className={field} value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="flex items-center gap-1 text-sm">{t("to")} <input type="date" className={field} value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      {shown.length === 0 ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">{tc("none")}</p> : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground">
              <tr>{[t("number"), t("date"), t("customer"), t("items"), t("total"), t("payment"), t("status")].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {shown.map((r) => (
                <tr key={r.number} className="hover:bg-secondary/40">
                  <td className="px-3 py-2"><Link href={`/admin/orders/${r.number}`} className="font-mono text-xs font-medium hover:underline">{r.number}</Link></td>
                  <td className="px-3 py-2 text-xs whitespace-nowrap">{fmt.dateTime(new Date(r.createdAt), { dateStyle: "short", timeStyle: "short" })}</td>
                  <td className="px-3 py-2"><p>{r.customer}</p><p className="text-xs text-muted-foreground">{r.email}</p></td>
                  <td className="px-3 py-2 font-mono">{r.items}</td>
                  <td className="px-3 py-2 font-mono">{formatMoney(r.total, { locale, currency: "EUR", usdRate: 1 })}</td>
                  <td className="px-3 py-2 text-xs">{tk(r.paymentMethod as "stripe")}<br /><span className="text-muted-foreground">{t(`payStatus.${r.paymentStatus}` as "payStatus.paid")}</span></td>
                  <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_TONE[r.status]}`}>{ts(r.status as "paid")}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
