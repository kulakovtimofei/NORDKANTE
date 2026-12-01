"use client";

import { useState, useTransition } from "react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { ExternalLink, Printer } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/lib/i18n/navigation";
import { markOrderPaid, saveOrderNote, setOrderStatus } from "@/actions/admin/ops";
import { formatMoney } from "@/lib/format/money";
import type { OrderDetail } from "@/lib/admin/ops";
import { STATUS_TONE } from "./orders-view";

export function OrderAdmin({ order }: { order: OrderDetail }) {
  const t = useTranslations("admin.ord");
  const tc = useTranslations("admin.common");
  const ts = useTranslations("order.status");
  const tk = useTranslations("checkout");
  const tsum = useTranslations("cart.summary");
  const locale = useLocale();
  const fmt = useFormatter();
  const router = useRouter();
  const [to, setTo] = useState(order.allowed.filter((s) => s !== "cancelled")[0] ?? "");
  const [note, setNote] = useState("");
  const [adminNote, setAdminNote] = useState(order.adminNote ?? "");
  const [pending, start] = useTransition();
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const region = new Intl.DisplayNames([locale], { type: "region" });
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        toast.success(tc("saved"));
        setNote("");
        router.refresh();
      } else toast.error(t.has(`errors.${r.error}`) ? t(`errors.${r.error}` as "errors.CANNOT_CANCEL") : tc("error", { reason: r.error ?? "" }));
    });
  const card = "rounded-xl border border-border bg-card p-5";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/orders" className="text-sm text-muted-foreground hover:underline">← {tc("back")}</Link>
        <h1 className="mr-auto font-mono text-2xl font-semibold">{order.number}</h1>
        <span className={`rounded-full px-3 py-1 text-sm ${STATUS_TONE[order.status]}`}>{ts(order.status as "paid")}</span>
        <Button variant="outline" size="sm" asChild><Link href={`/admin/orders/${order.number}/packing-slip`} target="_blank"><Printer />{t("packingSlip")}</Link></Button>
        {order.stripeSessionId && <Button variant="outline" size="sm" asChild><a href={`https://dashboard.stripe.com/test/checkout/sessions/${order.stripeSessionId}`} target="_blank" rel="noreferrer"><ExternalLink />{t("stripe")}</a></Button>}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <section className={card} aria-labelledby="items-h">
            <h2 id="items-h" className="mb-3 font-semibold">{t("items")}</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {order.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="py-2 pr-3"><p className="font-medium">{l.name}</p><p className="font-mono text-xs text-muted-foreground">{l.sku}{l.label ? ` · ${l.label}` : ""}</p></td>
                    <td className="py-2 pr-3 text-right font-mono whitespace-nowrap">{l.quantity} × {m(l.unitPrice)}</td>
                    <td className="py-2 text-right font-mono">{m(l.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <dl className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{tsum("subtotal")}</dt><dd className="font-mono">{m(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-muted-foreground">{tsum("discount", { code: order.promoCode ?? "" })}</dt><dd className="font-mono">−{m(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-muted-foreground">{tsum("shipping")}</dt><dd className="font-mono">{m(order.shipping)}</dd></div>
              <div className="flex justify-between font-semibold"><dt>{tsum("total")}</dt><dd className="font-mono">{m(order.total)}</dd></div>
              <div className="flex justify-between text-xs text-muted-foreground"><dt>{tsum("vat", { rate: order.vatRate })}</dt><dd className="font-mono">{m(order.vatIncluded)}</dd></div>
            </dl>
          </section>
          <section className={card} aria-labelledby="tl-h">
            <h2 id="tl-h" className="mb-3 font-semibold">{t("timeline")}</h2>
            <ol className="relative space-y-4 border-l border-border pl-5">
              {order.history.map((h, i) => (
                <li key={i} className="text-sm">
                  <span className="absolute -left-1.5 mt-1 size-3 rounded-full border-2 border-card bg-primary" aria-hidden="true" />
                  <p className="font-medium">{h.from && h.from !== h.to ? `${ts(h.from as "paid")} → ` : ""}{ts(h.to as "paid")}</p>
                  <p className="text-xs text-muted-foreground">{fmt.dateTime(new Date(h.at), { dateStyle: "medium", timeStyle: "short" })}{h.note ? ` · ${h.note}` : ""}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <section className={card} aria-labelledby="st-h">
            <h2 id="st-h" className="mb-3 font-semibold">{t("changeStatus")}</h2>
            {order.allowed.filter((s) => s !== "cancelled").length === 0 ? <p className="text-sm text-muted-foreground">{t("noTransitions")}</p> : (
              <div className="space-y-2">
                <select aria-label={t("changeStatus")} className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm" value={to} onChange={(e) => setTo(e.target.value)}>
                  {order.allowed.filter((s) => s !== "cancelled").map((s) => <option key={s} value={s}>{ts(s as "paid")}</option>)}
                </select>
                <input aria-label={t("noteOptional")} placeholder={t("noteOptional")} className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm" value={note} onChange={(e) => setNote(e.target.value)} />
                <Button disabled={pending || !to} onClick={() => run(() => setOrderStatus({ number: order.number, to, note }))}>{tc("save")}</Button>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
              {order.paymentStatus !== "paid" && order.status !== "cancelled" && order.paymentMethod !== "stripe" && (
                <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => markOrderPaid({ number: order.number }))}>{t("markPaid")}</Button>
              )}
              {order.allowed.includes("cancelled") && (
                <Button size="sm" variant="destructive" disabled={pending} onClick={() => window.confirm(t("cancelConfirm")) && run(() => setOrderStatus({ number: order.number, to: "cancelled", note: note || undefined }))}>{t("cancel")}</Button>
              )}
            </div>
          </section>
          <section className={card} aria-labelledby="cu-h">
            <h2 id="cu-h" className="mb-3 font-semibold">{t("customer")}</h2>
            <p className="text-sm">{order.customer}<br /><a href={`mailto:${order.email}`} className="text-primary hover:underline">{order.email}</a></p>
            <p className="mt-3 text-xs text-muted-foreground">{t("shipTo")}</p>
            <p className="text-sm">{order.address.street}<br />{order.address.postal_code} {order.address.city}<br />{region.of(order.address.country)}{order.address.phone && <><br />{order.address.phone}</>}</p>
            <p className="mt-3 text-sm">{tk(`shippingMethod.${order.shippingMethod}` as "shippingMethod.standard")} · {tk(`payment.${order.paymentMethod}` as "payment.stripe")} · {t(`payStatus.${order.paymentStatus}` as "payStatus.paid")}</p>
            {order.customerNote && <p className="mt-3 rounded-lg bg-secondary p-2 text-sm"><span className="text-xs text-muted-foreground">{t("customerNote")}: </span>{order.customerNote}</p>}
          </section>
          <section className={card} aria-labelledby="note-h">
            <h2 id="note-h" className="mb-3 font-semibold">{t("adminNote")}</h2>
            <textarea aria-labelledby="note-h" rows={4} className="w-full rounded-lg border border-input bg-card p-2 text-sm" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} />
            <Button size="sm" className="mt-2" disabled={pending} onClick={() => run(() => saveOrderNote({ number: order.number, note: adminNote }))}>{tc("save")}</Button>
          </section>
        </div>
      </div>
    </div>
  );
}
