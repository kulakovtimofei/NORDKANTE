import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { Link } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/format/money";

export default async function CustomerPage({ params }: PageProps<"/[locale]/admin/customers/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  const customer = (await ops().customers()).find((c) => c.id === decodeURIComponent(id));
  if (!customer) notFound();
  const orders = (await ops().orders()).filter((o) => o.email.toLowerCase() === customer.email.toLowerCase());
  const [t, ts, fmt] = await Promise.all([getTranslations("admin"), getTranslations("order.status"), getFormatter()]);
  const money = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const aov = orders.length ? Math.round(customer.spent / Math.max(1, orders.filter((o) => o.status !== "cancelled").length)) : 0;
  const stats = [
    [t("cust.orders"), String(customer.orders)],
    [t("cust.spent"), money(customer.spent)],
    [t("cust.aov"), money(aov)],
    [t("cust.since"), fmt.dateTime(new Date(customer.createdAt), { dateStyle: "medium" })],
  ];
  return (
    <div className="space-y-6">
      <Link href="/admin/customers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" /> {t("common.back")}
      </Link>
      <div>
        <h1 className="font-display text-3xl uppercase break-all">{customer.name ?? customer.email}</h1>
        <p className="text-sm text-muted-foreground">{customer.email} · {t(`cust.roles.${customer.role}`)}</p>
      </div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border bg-card p-4">
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd className="mt-1 font-mono text-xl">{v}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="cust-orders" className="space-y-3">
        <h2 id="cust-orders" className="font-semibold">{t("cust.ordersTitle")}</h2>
        {orders.length === 0 ? <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">{t("common.none")}</p> : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-border bg-secondary/50 text-muted-foreground"><tr>{[t("ord.number"), t("ord.date"), t("ord.items"), t("ord.total"), t("ord.status")].map((h) => <th key={h} scope="col" className="px-3 py-2.5 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.number}>
                    <td className="px-3 py-2 font-mono"><Link href={`/admin/orders/${o.number}`} className="text-primary hover:underline">{o.number}</Link></td>
                    <td className="px-3 py-2 text-xs">{fmt.dateTime(new Date(o.createdAt), { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td className="px-3 py-2 font-mono">{o.items}</td>
                    <td className="px-3 py-2 font-mono">{money(o.total)}</td>
                    <td className="px-3 py-2">{ts(o.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
