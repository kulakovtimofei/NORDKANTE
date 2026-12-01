import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { InventoryView } from "@/components/admin/inventory-view";

export default async function InventoryPage({ params }: PageProps<"/[locale]/admin/inventory">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <InventoryView rows={await ops().inventory()} />;
}
