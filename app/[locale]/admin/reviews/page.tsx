import { setRequestLocale } from "next-intl/server";
import { requireAdmin } from "@/lib/admin/guard";
import { ops } from "@/lib/admin/ops";
import { ReviewsView } from "@/components/admin/sections";

export default async function Previews({ params }: PageProps<"/[locale]/admin/reviews">) {
  setRequestLocale((await params).locale);
  await requireAdmin();
  return <ReviewsView rows={await ops().reviews()} />;
}
