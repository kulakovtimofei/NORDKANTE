import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@/lib/auth/require";
import { listUserOrders } from "@/lib/orders/service";
import { OrdersTable } from "@/components/account/orders-table";

export default async function AccountOverview({ params }: PageProps<"/[locale]/account">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await requireUser(locale);
  const t = await getTranslations("account.nav");
  const orders = (await listUserOrders(user.id)).slice(0, 5);
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl uppercase">{t("orders")}</h2>
      <OrdersTable orders={orders} />
    </section>
  );
}
