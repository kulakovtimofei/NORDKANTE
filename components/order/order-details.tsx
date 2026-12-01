import Image from "next/image";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { formatMoney } from "@/lib/format/money";
import type { OrderView } from "@/lib/orders/types";

export async function OrderDetails({ order }: { order: OrderView }) {
  const t = await getTranslations("order");
  const tc = await getTranslations("cart.summary");
  const tk = await getTranslations("checkout");
  const locale = await getLocale();
  const fmt = await getFormatter();
  const m = (c: number) => formatMoney(c, { locale, currency: "EUR", usdRate: 1 });
  const region = new Intl.DisplayNames([locale], { type: "region" });
  const a = order.shippingAddress;
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section aria-labelledby="order-items" className="min-w-0">
        <h2 id="order-items" className="mb-4 font-display text-2xl uppercase">{t("items")}</h2>
        <ul className="divide-y divide-border rounded-[16px] border border-border">
          {order.items.map((i, k) => (
            <li key={k} className="flex items-center gap-4 p-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-deep-800">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{i.name}</p>
                <p className="font-mono text-xs text-pebble-400">{i.sku}{i.label ? ` · ${i.label}` : ""}</p>
              </div>
              <p className="text-right font-mono text-sm">{i.quantity} × {m(i.unitPrice)}<br /><span className="text-base">{m(i.lineTotal)}</span></p>
            </li>
          ))}
        </ul>
      </section>
      <aside className="h-fit min-w-0 space-y-5 rounded-[16px] border border-border bg-card p-6">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between"><dt className="text-pebble-400">{tc("subtotal")}</dt><dd className="font-mono">{m(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-aqua-400"><dt>{tc("discount", { code: order.promoCode ?? "" })}</dt><dd className="font-mono">−{m(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-pebble-400">{tc("shipping")}</dt><dd className="font-mono">{order.shipping ? m(order.shipping) : tc("free")}</dd></div>
          <div className="flex justify-between border-t border-border pt-3 font-semibold"><dt>{tc("total")}</dt><dd className="font-mono text-xl">{m(order.total)}</dd></div>
          <div className="flex justify-between text-xs text-pebble-400"><dt>{tc("vat", { rate: order.vatRate })}</dt><dd className="font-mono">{m(order.vatIncluded)}</dd></div>
        </dl>
        <div className="space-y-1 border-t border-border pt-4 text-sm">
          <p className="text-pebble-400">{tk("review.shipTo")}</p>
          <p>{a.name}<br />{a.street}<br />{a.postal_code} {a.city}<br />{region.of(a.country)}</p>
        </div>
        <div className="space-y-1 border-t border-border pt-4 text-sm">
          <p className="text-pebble-400">{tk("review.method")}</p>
          <p>{tk(`shippingMethod.${order.shippingMethod}` as "shippingMethod.standard")}<br />{tk(`payment.${order.paymentMethod}`)}</p>
          <p className="text-xs text-pebble-400">{fmt.dateTime(new Date(order.createdAt), { dateStyle: "long", timeStyle: "short" })}</p>
        </div>
      </aside>
    </div>
  );
}
