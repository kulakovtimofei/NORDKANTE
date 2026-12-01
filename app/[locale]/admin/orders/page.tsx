import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { OrdersView } from "@/components/admin/orders-view";

export default async function OrdersPage({ params }: PageProps<"/[locale]/admin/orders">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <OrdersView rows={await ops().orders()} />;
}
