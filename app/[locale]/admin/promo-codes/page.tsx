import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { PromosView } from "@/components/admin/sections";

export default async function Ppromocodes({ params }: PageProps<"/[locale]/admin/promo-codes">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <PromosView rows={await ops().promos()} />;
}
