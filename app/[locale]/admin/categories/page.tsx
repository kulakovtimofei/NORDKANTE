import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { CategoriesView } from "@/components/admin/sections";

export default async function Pcategories({ params }: PageProps<"/[locale]/admin/categories">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <CategoriesView rows={await ops().categories()} />;
}
