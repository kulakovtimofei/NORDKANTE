import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { OrderAdmin } from "@/components/admin/order-admin";

export default async function OrderPage({ params }: PageProps<"/[locale]/admin/orders/[number]">) {
  const { locale, number } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  if (!/^NK-\d{4}-\d{6}$/.test(number)) notFound();
  const order = await ops().order(number);
  if (!order) notFound();
  return <OrderAdmin order={order} />;
}
