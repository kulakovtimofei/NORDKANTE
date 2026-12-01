import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { PrintButton } from "@/components/admin/print-button";

/** Printable packing slip (no prices — goes into the parcel). */
export default async function PackingSlip({ params }: PageProps<"/[locale]/admin/orders/[number]/packing-slip">) {
  const { locale, number } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  const order = await ops().order(number);
  if (!order) notFound();
  const t = await getTranslations("admin.ord");
  const region = new Intl.DisplayNames([locale], { type: "region" });
  return (
    <div className="mx-auto max-w-3xl bg-white p-8 text-black print:p-0">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <p className="font-display text-2xl font-bold tracking-[0.15em] uppercase">NORDKANTE</p>
          <p className="text-sm">{t("packingSlip")} · <span className="font-mono">{order.number}</span></p>
        </div>
        <PrintButton label={t("print")} />
      </div>
      <div className="mb-8">
        <p className="text-xs uppercase">{t("shipTo")}</p>
        <p className="text-lg">{order.address.name}<br />{order.address.street}<br />{order.address.postal_code} {order.address.city}<br />{region.of(order.address.country)}</p>
      </div>
      <table className="w-full border-collapse text-sm">
        <thead><tr className="border-b-2 border-black text-left"><th scope="col" className="py-2">SKU</th><th scope="col" className="py-2">{t("items")}</th><th scope="col" className="py-2 text-right">{t("qty")}</th><th scope="col" className="w-16 py-2 text-center">✓</th></tr></thead>
        <tbody>
          {order.lines.map((l, i) => (
            <tr key={i} className="border-b border-gray-300">
              <td className="py-2 font-mono text-xs">{l.sku}</td>
              <td className="py-2">{l.name}{l.label ? ` (${l.label})` : ""}</td>
              <td className="py-2 text-right font-mono">{l.quantity}</td>
              <td className="py-2 text-center"><span className="inline-block size-4 border border-black" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {order.customerNote && <p className="mt-6 text-sm"><strong>{t("customerNote")}:</strong> {order.customerNote}</p>}
    </div>
  );
}
