import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { CustomersView } from "@/components/admin/sections";

export default async function PCustomers({ params }: PageProps<"/[locale]/admin/customers">) {
  setRequestLocale((await params).locale);
  const admin = await requireAdmin();
  return <CustomersView rows={await ops().customers()} preview={admin.preview} selfId={admin.id} />;
}
