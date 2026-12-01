import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@/lib/auth/require";
import { getOrderForViewer } from "@/lib/orders/service";
import { OrderDetails } from "@/components/order/order-details";

export default async function OrderPage({ params }: PageProps<"/[locale]/account/orders/[orderNumber]">) {
  const { locale, orderNumber } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const order = await getOrderForViewer(orderNumber, { userId: user.id });
  if (!order) notFound();
  const t = await getTranslations("order");
  return (
    <section className="space-y-6">
      <h2 className="font-display text-2xl uppercase">{order.orderNumber} · <span className="text-aqua-400">{t(`status.${order.status}` as "status.processing")}</span></h2>
      <OrderDetails order={order} />
    </section>
  );
}
