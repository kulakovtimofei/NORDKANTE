import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { BrandsView } from "@/components/admin/sections";

export default async function Pbrands({ params }: PageProps<"/[locale]/admin/brands">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <BrandsView rows={await ops().brands()} />;
}
