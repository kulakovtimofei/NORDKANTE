import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@/lib/auth/require";
import { listUserOrders } from "@/lib/orders/service";
import { OrdersTable } from "@/components/account/orders-table";

export default async function OrdersPage({ params }: PageProps<"/[locale]/account/orders">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations("account.nav");
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl uppercase">{t("orders")}</h2>
      <OrdersTable orders={await listUserOrders(user.id)} />
    </section>
  );
}
