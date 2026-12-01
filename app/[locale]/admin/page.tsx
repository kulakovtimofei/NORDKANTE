import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { adminRepo } from "@/lib/admin/repo";
import { formatMoney } from "@/lib/format/money";
import { Link } from "@/lib/i18n/navigation";
import { LowStockList, RevenueChart } from "@/components/admin/dashboard-widgets";

export default async function Dashboard({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  const [d, t, ts, fmt] = await Promise.all([adminRepo().dashboard(), getTranslations("admin"), getTranslations("order.status"), getFormatter()]);
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const kpis = [
    [t("dash.revenueToday"), m(d.revenue.today)],
    [t("dash.revenue7"), m(d.revenue.d7)],
    [t("dash.revenue30"), m(d.revenue.d30)],
    [t("dash.orders30"), fmt.number(d.orders30)],
    [t("dash.aov"), m(d.aov)],
    [t("dash.newCustomers"), fmt.number(d.newCustomers30)],
  ];
  const card = "rounded-xl border border-border bg-card p-5";
  const maxStatus = Math.max(1, ...d.byStatus.map((s) => s.count));
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl uppercase">{t("nav.dashboard")}</h1>
      {d.missingTranslations > 0 && (
        <Link href="/admin/products" className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <AlertTriangle className="size-4 text-amber-600" aria-hidden="true" />
          {t("dash.missing", { count: d.missingTranslations })}
        </Link>
      )}
      <ul className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(([label, value]) => (
          <li key={label} className={card}>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="mt-2 font-mono text-xl font-semibold">{value}</p>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={card} aria-labelledby="chart-t">
          <h2 id="chart-t" className="mb-4 font-semibold">{t("dash.chart")}</h2>
          <RevenueChart data={d.daily} />
        </section>
        <section className={card} aria-labelledby="status-t">
          <h2 id="status-t" className="mb-4 font-semibold">{t("dash.byStatus")}</h2>
          {d.byStatus.length === 0 ? <p className="text-sm text-muted-foreground">{t("dash.none")}</p> : (
            <ul className="space-y-3">
              {d.byStatus.map((s) => (
                <li key={s.status} className="text-sm">
                  <div className="mb-1 flex justify-between"><span>{ts(s.status as "processing")}</span><span className="font-mono">{s.count}</span></div>
                  <div className="h-2 rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{ width: `${(s.count / maxStatus) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className={card} aria-labelledby="top-t">
          <h2 id="top-t" className="mb-4 font-semibold">{t("dash.top")}</h2>
          {d.topProducts.length === 0 ? <p className="text-sm text-muted-foreground">{t("dash.none")}</p> : (
            <ol className="space-y-2 text-sm">
              {d.topProducts.map((p, i) => (
                <li key={p.name} className="flex items-center gap-3">
                  <span className="grid size-6 place-items-center rounded-full bg-secondary font-mono text-xs">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <span className="text-xs text-muted-foreground">{t("dash.sold", { count: p.quantity })}</span>
                  <span className="font-mono">{m(p.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className={card} aria-labelledby="low-t">
          <h2 id="low-t" className="mb-2 font-semibold">{t("dash.lowStock")}</h2>
          <LowStockList items={d.lowStock} />
        </section>
        <section className={card} aria-labelledby="latest-t">
          <h2 id="latest-t" className="mb-2 font-semibold">{t("dash.latest")}</h2>
          {d.latestOrders.length === 0 ? <p className="text-sm text-muted-foreground">{t("dash.none")}</p> : (
            <ul className="divide-y divide-border text-sm">
              {d.latestOrders.map((o) => (
                <li key={o.orderNumber} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs">{o.orderNumber}</p>
                    <p className="truncate text-xs text-muted-foreground">{o.email} · {fmt.dateTime(new Date(o.createdAt), { dateStyle: "short", timeStyle: "short" })}</p>
                  </div>
                  <span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{ts(o.status as "processing")}</span>
                  <span className="font-mono">{m(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
