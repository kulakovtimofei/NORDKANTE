"use client";

import { useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { restockVariant } from "@/actions/admin/products";
import { formatMoney } from "@/lib/format/money";
import { Link } from "@/lib/i18n/navigation";

export function RevenueChart({ data }: { data: { date: string; revenue: number; orders: number }[] }) {
  const t = useTranslations("admin.dash");
  const locale = useLocale();
  const money = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1, fractionDigits: 0 });
  const day = (d: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(new Date(d));
  return (
    <figure className="h-72 w-full" aria-label={t("chart")}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="date" tickFormatter={day} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tickFormatter={(v) => money(v)} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} width={72} />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12 }}
            labelFormatter={(d) => day(String(d))}
            formatter={(v, name) => (name === "revenue" ? [money(Number(v)), t("revenue")] : [v, t("ordersLabel")])}
          />
          <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </figure>
  );
}

export function LowStockList({ items }: { items: { variantId: string; productId: string; name: string; sku: string; stock: number; threshold: number }[] }) {
  const t = useTranslations("admin.dash");
  const [rows, setRows] = useState(items);
  const [pending, start] = useTransition();
  if (!rows.length) return <p className="text-sm text-muted-foreground">{t("none")}</p>;
  return (
    <ul className="divide-y divide-border">
      {rows.map((r) => (
        <li key={r.variantId} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
          <div className="min-w-0 flex-1">
            <Link href={`/admin/products/${r.productId}`} className="block truncate font-medium hover:underline">{r.name}</Link>
            <p className="font-mono text-xs text-muted-foreground">{r.sku}</p>
          </div>
          <span className={`rounded-full px-2 py-0.5 font-mono text-xs ${r.stock === 0 ? "bg-destructive/15 text-destructive" : "bg-amber-500/15 text-amber-700 dark:text-amber-400"}`}>{r.stock}</span>
          <div className="flex gap-1">
            {[5, 10].map((n) => (
              <button
                key={n}
                type="button"
                disabled={pending}
                aria-label={t("restockLabel", { n, sku: r.sku })}
                onClick={() =>
                  start(async () => {
                    const res = await restockVariant({ variantId: r.variantId, delta: n, note: "dashboard quick restock" });
                    if (res.ok) {
                      setRows((rs) => rs.map((x) => (x.variantId === r.variantId ? { ...x, stock: res.stock } : x)).filter((x) => x.stock <= x.threshold));
                      toast.success(`${r.sku}: ${res.stock}`);
                    } else toast.error(res.error);
                  })
                }
                className="rounded-md border border-border px-2 py-1 font-mono text-xs hover:bg-secondary disabled:opacity-50"
              >
                {t("restock", { n })}
              </button>
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}
