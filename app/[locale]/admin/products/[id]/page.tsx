import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { adminRepo } from "@/lib/admin/repo";
import { ProductEditor } from "@/components/admin/product-editor";

export default async function EditProduct({ params }: PageProps<"/[locale]/admin/products/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  await requireAdmin();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const repo = adminRepo();
  const [product, options] = await Promise.all([repo.getProduct(id), repo.options()]);
  if (!product) notFound();
  const { createdAt: _c, updatedAt: _u, soldCount: _s, ...draft } = product;
  void _c; void _u; void _s;
  return <ProductEditor key={id} initial={draft} options={options} />;
}
