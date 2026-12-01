import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { adminRepo } from "@/lib/admin/repo";
import { ProductsTable } from "@/components/admin/products-table";

export default async function ProductsPage({ params, searchParams }: PageProps<"/[locale]/admin/products">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  const repo = adminRepo();
  const [rows, opts] = await Promise.all([repo.listProducts(), repo.options()]);
  const q = (await searchParams).q;
  return (
    <ProductsTable
      rows={rows}
      categories={opts.categories.filter((c) => c.parentSlug).map((c) => ({ slug: c.slug, name: c.name }))}
      brands={opts.brands}
      initialQuery={typeof q === "string" ? q : ""}
    />
  );
}
