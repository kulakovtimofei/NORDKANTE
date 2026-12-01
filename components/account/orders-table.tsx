import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { formatMoney } from "@/lib/format/money";

export async function OrdersTable({ orders }: { orders: { orderNumber: string; status: string; createdAt: string; total: number; count: number }[] }) {
  const t = await getTranslations("account.orders");
  const ts = await getTranslations("order.status");
  const fmt = await getFormatter();
  const locale = await getLocale();
  if (!orders.length) {
    return (
      <p className="rounded-[16px] border border-dashed border-border p-8 text-center text-pebble-400">
        {t("empty")} <Link href="/catalog" className="text-aqua-400 underline underline-offset-4">→</Link>
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-[16px] border border-border">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="border-b border-border text-pebble-400">
          <tr>{[t("number"), t("date"), t("status"), t("total"), ""].map((h, i) => <th key={i} scope="col" className="px-4 py-3 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">
          {orders.map((o) => (
            <tr key={o.orderNumber}>
              <td className="px-4 py-3 font-mono">{o.orderNumber}</td>
              <td className="px-4 py-3">{fmt.dateTime(new Date(o.createdAt), { dateStyle: "medium" })}</td>
              <td className="px-4 py-3"><span className="rounded-full bg-aqua-400/10 px-2.5 py-1 text-xs text-aqua-400">{ts(o.status as "processing")}</span></td>
              <td className="px-4 py-3 font-mono">{formatMoney(o.total, { locale, currency: "EUR", usdRate: 1 })}</td>
              <td className="px-4 py-3 text-right"><Link href={`/account/orders/${o.orderNumber}`} className="text-aqua-400 underline-offset-4 hover:underline">{t("view")}</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
