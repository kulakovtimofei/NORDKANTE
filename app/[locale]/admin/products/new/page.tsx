import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { adminRepo } from "@/lib/admin/repo";
import { ProductEditor } from "@/components/admin/product-editor";
import { emptyProduct } from "@/lib/admin/defaults";

export default async function NewProduct({ params }: PageProps<"/[locale]/admin/products/new">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <ProductEditor initial={emptyProduct()} options={await adminRepo().options()} />;
}
